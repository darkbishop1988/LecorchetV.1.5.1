// ==========================================
// DISPARO INICIAL + CAJA X2 + BOTÓN TÁCTIL — NIVEL 2 (js/level2-combat-extra.js)
// ==========================================
(function () {
    if (window._l2CombatExtraLoaded) return;
    window._l2CombatExtraLoaded = true;

    const EXTRA_CFG = {
        bulletSpeed: 720,
        bulletWidth: 8,
        bulletHeight: 22,
        cooldown: 0.24,
        doubleDuration: 12,
        boxSpawnInterval: 8.5,
        enemyHitScore: 100,
        bossHitDamage: 15
    };

    const extra = {
        rafId: null,
        lastTime: 0,
        bullets: [],
        boxes: [],
        fireCooldown: 0,
        boxTimer: 4.5,
        doubleTimer: 0,
        shootPressed: false,
        btn: null
    };

    function getCanvas() {
        return document.getElementById('gameCanvas') ||
               document.getElementById('game-canvas') ||
               document.querySelector('canvas');
    }

    function getTrackBounds(width, height) {
        const cfg = (window.LEVEL2_CONFIG && window.LEVEL2_CONFIG.road) || {};
        const isPortrait = height > width;
        const sidebarWidth = width >= 640 ? 196 : (isPortrait ? 106 : 138);
        const playableWidth = Math.max(190, width - sidebarWidth - 10);
        const defaultRatio = isPortrait ? 0.80 : 0.60;
        const roadWidth = Math.min(playableWidth * (cfg.roadWidthRatio || defaultRatio), cfg.maxRoadWidth || 440);
        const roadLeft = Math.max(8, (playableWidth - roadWidth) * 0.5 + 5);
        const lanes = cfg.lanes || 4;
        return { roadLeft, roadWidth, laneWidth: roadWidth / lanes, lanes };
    }

    function removeShootButton() {
        if (extra.btn && extra.btn.parentNode) {
            extra.btn.parentNode.removeChild(extra.btn);
        }
        extra.btn = null;
        extra.shootPressed = false;
    }

    function updateShootButtonLabel() {
        if (!extra.btn) return;
        if (extra.doubleTimer > 0) {
            extra.btn.innerHTML = `DISPARO x2<br><span style="font-size:10px">${Math.ceil(extra.doubleTimer)}s</span>`;
            extra.btn.style.background = 'radial-gradient(circle at 30% 30%, #facc15, #ca8a04)';
            extra.btn.style.borderColor = '#fef08a';
        } else {
            extra.btn.textContent = 'DISPARAR';
            extra.btn.style.background = 'radial-gradient(circle at 30% 30%, #38bdf8, #0284c7)';
            extra.btn.style.borderColor = 'rgba(255,255,255,0.85)';
        }
    }

    function createShootButton() {
        removeShootButton();
        const container = document.querySelector('.game-wrapper') || document.body;
        const btn = document.createElement('button');
        btn.id = 'l2-touch-fire-btn';
        btn.type = 'button';
        btn.textContent = 'DISPARAR';
        btn.style.cssText = [
            'position:fixed',
            'right:18px',
            'bottom:22px',
            'z-index:6350',
            'width:84px',
            'height:84px',
            'border-radius:50%',
            'border:3px solid rgba(255,255,255,0.85)',
            'background:radial-gradient(circle at 30% 30%, #38bdf8, #0284c7)',
            'color:#ffffff',
            'font-family:system-ui,-apple-system,sans-serif',
            'font-size:12px',
            'font-weight:900',
            'line-height:1.15',
            'letter-spacing:0.03em',
            'box-shadow:0 5px 0 #0369a1, 0 10px 18px rgba(0,0,0,0.45)',
            'cursor:pointer',
            'user-select:none',
            '-webkit-user-select:none',
            'touch-action:none'
        ].join(';');

        const down = (e) => {
            e.preventDefault();
            e.stopPropagation();
            extra.shootPressed = true;
            btn.style.transform = 'translateY(3px)';
        };
        const up = (e) => {
            if (e) e.stopPropagation();
            extra.shootPressed = false;
            btn.style.transform = 'none';
        };

        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointerleave', up);
        btn.addEventListener('pointercancel', up);

        container.appendChild(btn);
        extra.btn = btn;
    }

    function spawnPlayerBullets(player) {
        const cx = player.x + player.width * 0.5;
        const offsets = extra.doubleTimer > 0 ? [-11, 11] : [0];
        offsets.forEach((off) => {
            extra.bullets.push({
                x: cx + off,
                y: player.y - 8,
                width: EXTRA_CFG.bulletWidth,
                height: EXTRA_CFG.bulletHeight
            });
        });
    }

    function spawnX2Box(bounds) {
        const lane = Math.floor(Math.random() * bounds.lanes);
        const size = 28;
        extra.boxes.push({
            x: bounds.roadLeft + lane * bounds.laneWidth + (bounds.laneWidth - size) * 0.5,
            y: -36,
            width: size,
            height: size
        });
    }

    function stopExtraLoop() {
        if (extra.rafId) {
            cancelAnimationFrame(extra.rafId);
            extra.rafId = null;
        }
        extra.bullets = [];
        extra.boxes = [];
        extra.doubleTimer = 0;
        removeShootButton();
    }

    function extraTick(now) {
        if (!window.isLevel2Active) {
            stopExtraLoop();
            return;
        }

        const overlay = document.getElementById('level2-overlay');
        if (overlay) {
            if (extra.btn) extra.btn.style.display = 'none';
            extra.lastTime = now;
            extra.rafId = requestAnimationFrame(extraTick);
            return;
        } else if (extra.btn && extra.btn.style.display === 'none') {
            extra.btn.style.display = 'block';
        }

        const dt = Math.min(0.05, Math.max(0.004, (now - extra.lastTime) / 1000 || 0.016));
        extra.lastTime = now;

        const canvas = getCanvas();
        const l2 = window._l2DebugState || window.level2State;
        if (!canvas) {
            extra.rafId = requestAnimationFrame(extraTick);
            return;
        }

        const rect = canvas.getBoundingClientRect();
        const width = Math.max(320, Math.round(rect.width || 800));
        const height = Math.max(280, Math.round(rect.height || 480));
        const bounds = getTrackBounds(width, height);
        const ctx = canvas.getContext('2d');

        // Ocultar botón viejo del jefe si aparece para no duplicar botones
        const oldBossBtn = document.getElementById('l2-boss-shoot-btn');
        if (oldBossBtn) oldBossBtn.style.display = 'none';

        if (extra.doubleTimer > 0) {
            extra.doubleTimer = Math.max(0, extra.doubleTimer - dt);
        }
        updateShootButtonLabel();

        if (extra.fireCooldown > 0) extra.fireCooldown -= dt;

        // Obtener jugador desde el estado expuesto o posición estimada
        const player = (l2 && l2.player) || {
            x: bounds.roadLeft + bounds.roadWidth * 0.5 - 18,
            y: height - 82,
            width: 36,
            height: 56
        };

        if (extra.shootPressed && extra.fireCooldown <= 0) {
            spawnPlayerBullets(player);
            extra.fireCooldown = EXTRA_CFG.cooldown;
        }

        // Generar caja x2 periódicamente
        extra.boxTimer -= dt;
        if (extra.boxTimer <= 0) {
            spawnX2Box(bounds);
            extra.boxTimer = EXTRA_CFG.boxSpawnInterval;
        }

        // Actualizar y dibujar cajas x2
        const roadSpeed = (l2 && l2.speed) || 420;
        for (let i = extra.boxes.length - 1; i >= 0; i--) {
            const box = extra.boxes[i];
            box.y += roadSpeed * 0.78 * dt;

            const grabbed =
                player.x < box.x + box.width &&
                player.x + player.width > box.x &&
                player.y < box.y + box.height &&
                player.y + player.height > box.y;

            if (grabbed) {
                extra.doubleTimer = EXTRA_CFG.doubleDuration;
                if (l2) l2.score = (l2.score || 0) + 150;
                extra.boxes.splice(i, 1);
                continue;
            }

            if (box.y > height + 40) {
                extra.boxes.splice(i, 1);
                continue;
            }

            if (ctx) {
                ctx.save();
                ctx.fillStyle = '#eab308';
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(box.x, box.y, box.width, box.height, 6);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#0f172a';
                ctx.font = '900 12px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('x2', box.x + box.width * 0.5, box.y + box.height * 0.5 + 1);
                ctx.restore();
            }
        }

        // Actualizar y dibujar balas del jugador
        for (let i = extra.bullets.length - 1; i >= 0; i--) {
            const b = extra.bullets[i];
            b.y -= EXTRA_CFG.bulletSpeed * dt;

            let hit = false;

            // Impacto contra enemigos de la pista
            if (l2 && Array.isArray(l2.enemies)) {
                for (let j = l2.enemies.length - 1; j >= 0; j--) {
                    const en = l2.enemies[j];
                    if (
                        b.x + b.width * 0.5 > en.x &&
                        b.x - b.width * 0.5 < en.x + en.width &&
                        b.y - b.height * 0.5 < en.y + en.height &&
                        b.y + b.height * 0.5 > en.y
                    ) {
                        l2.enemies.splice(j, 1);
                        l2.score = (l2.score || 0) + EXTRA_CFG.enemyHitScore;
                        hit = true;
                        break;
                    }
                }
            }

            if (hit || b.y < -30) {
                extra.bullets.splice(i, 1);
                continue;
            }

            if (ctx) {
                ctx.save();
                ctx.fillStyle = extra.doubleTimer > 0 ? '#facc15' : '#38bdf8';
                ctx.shadowColor = extra.doubleTimer > 0 ? '#eab308' : '#0284c7';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.roundRect(b.x - b.width * 0.5, b.y - b.height * 0.5, b.width, b.height, 4);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(b.x - 1.5, b.y - b.height * 0.35, 3, b.height * 0.7);
                ctx.restore();
            }
        }

        extra.rafId = requestAnimationFrame(extraTick);
    }

    function startExtraCombat() {
        stopExtraLoop();
        extra.fireCooldown = 0;
        extra.boxTimer = 4.0;
        extra.doubleTimer = 0;
        createShootButton();
        extra.lastTime = performance.now();
        extra.rafId = requestAnimationFrame(extraTick);
    }

    // Enganchar inicio del Nivel 2
    function hookStartLevel2() {
        ['startLevel2', 'startRoadFighterLevel2'].forEach((fnName) => {
            if (typeof window[fnName] === 'function' && !window[fnName]._extraCombatHooked) {
                const orig = window[fnName];
                window[fnName] = function (...args) {
                    const res = orig.apply(this, args);
                    startExtraCombat();
                    return res;
                };
                window[fnName]._extraCombatHooked = true;
            }
        });
    }

    window.addEventListener('keydown', (e) => {
        if (!window.isLevel2Active) return;
        if (e.code === 'KeyF' || e.code === 'KeyZ' || e.code === 'ControlLeft') {
            extra.shootPressed = true;
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'KeyF' || e.code === 'KeyZ' || e.code === 'ControlLeft') {
            extra.shootPressed = false;
        }
    });

    window.addEventListener('blur', () => {
        extra.shootPressed = false;
    });

    hookStartLevel2();
    const hookTimer = setInterval(hookStartLevel2, 200);
    setTimeout(() => clearInterval(hookTimer), 6000);
})();
