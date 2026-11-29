// ================= PARTE 1 DE 4 =================
if (!window._unifiedEnemiesSingleton) {
    window._unifiedEnemiesSingleton = true;

    const ENEMIES_CONFIG = {
        enabled: true,
        frameGravity: 0.6,
        maxFallSpeed: 14,
        defaultGroundY: 400,
        types: {
            walker: {
                spriteSrc: 'assets/laucha.png',
                width: 48,
                height: 48,
                walkSpeed: 1.5,
                alertSpeedMultiplier: 1.4,
                detectionRangeX: 220,
                avoidLedges: true,
                points: 100,
                fallbackColor: '#f97316'
            },
            jumper: {
                spriteSrc: 'assets/tortuga.png',
                width: 48,
                height: 48,
                walkSpeed: 1.2,
                jumpImpulse: -10.5,
                jumpCooldownFrames: 75,
                detectionRangeX: 240,
                avoidLedges: true,
                points: 200,
                fallbackColor: '#a855f7'
            },
            hover: {
                spriteSrc: 'assets/mosquito.png',
                width: 50,
                height: 48,
                hoverSpeedX: 1.35,
                hoverAmplitudeY: 22,
                hoverFrequency: 0.05,
                detectionRangeX: 260,
                points: 250,
                fallbackColor: '#38bdf8'
            }
        }
    };

    const spritesCache = {};

    function isLevel2Active() {
        return Boolean(window.isLevel2Active || window.currentGameLevel === 2);
    }

    function getOrLoadSprite(src, key) {
        const cacheKey = src || key;
        if (!cacheKey) return null;
        if (spritesCache[cacheKey]) return spritesCache[cacheKey];

        const slot = { img: null, loaded: false, src };
        spritesCache[cacheKey] = slot;

        if (src) {
            const img = new Image();
            img.onload = () => {
                slot.img = img;
                slot.loaded = img.naturalWidth > 0;
            };
            img.onerror = () => {
                slot.img = null;
                slot.loaded = false;
            };
            img.src = src;
        }
        return slot;
    }

    function loadDefaultSprites() {
        Object.entries(ENEMIES_CONFIG.types).forEach(([key, cfg]) => {
            getOrLoadSprite(cfg.spriteSrc, key);
        });
    }
// ================= PARTE 2 DE 4 =================
    function getGroundY(platforms) {
        let groundY = ENEMIES_CONFIG.defaultGroundY;
        if (Array.isArray(platforms)) {
            for (const p of platforms) {
                if (p && p.type === 'ground' && typeof p.y === 'number') {
                    groundY = Math.max(groundY, p.y);
                }
            }
        }
        return groundY;
    }

    function findFloorBelow(enemy, platforms, groundY) {
        let floorY = groundY;
        if (!Array.isArray(platforms)) return floorY;

        const left = enemy.x + 4;
        const right = enemy.x + enemy.width - 4;
        const bottom = enemy.y + enemy.height;

        for (const p of platforms) {
            if (!p || typeof p.y !== 'number' || typeof p.width !== 'number') continue;
            if (right > p.x && left < p.x + p.width && p.y >= bottom - 10 && p.y < floorY) {
                floorY = p.y;
            }
        }
        return floorY;
    }

    function hasGroundAhead(enemy, dir, platforms, groundY) {
        const probeX = dir > 0 ? enemy.x + enemy.width + 8 : enemy.x - 8;
        const bottom = enemy.y + enemy.height;
        const floorAhead = findFloorBelow({ x: probeX, y: enemy.y, width: 8, height: enemy.height }, platforms, groundY);
        return (floorAhead - bottom) <= 36;
    }

    // Evita que los enemigos atraviesen tuberías, escalones o bloques sólidos
    function resolveHorizontalObstacles(enemy, platforms) {
        if (!Array.isArray(platforms)) return;

        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p || p.type === 'ground') continue;

            const overlapX = enemy.x < p.x + p.width && enemy.x + enemy.width > p.x;
            const overlapY = enemy.y + enemy.height > p.y + 5 && enemy.y < p.y + p.height - 5;

            if (overlapX && overlapY) {
                if (enemy.vx > 0 || enemy.dir > 0) {
                    enemy.x = p.x - enemy.width;
                    enemy.dir = -1;
                } else {
                    enemy.x = p.x + p.width;
                    enemy.dir = 1;
                }
                enemy.vx = enemy.dir * Math.abs(enemy.vx || 1.5);
            }
        }
    }

    function applyEnemyPhysics(enemy, dt, platforms, groundY) {
        const g = typeof window.GRAVITY === 'number' ? window.GRAVITY : ENEMIES_CONFIG.frameGravity;
        enemy.vy = Math.min(ENEMIES_CONFIG.maxFallSpeed, (enemy.vy || 0) + g * dt);

        enemy.x += (enemy.vx || 0) * dt;
        resolveHorizontalObstacles(enemy, platforms);

        if (enemy.minX !== undefined && enemy.x < enemy.minX) {
            enemy.x = enemy.minX;
            enemy.dir = 1;
        }
        if (enemy.maxX !== undefined && enemy.x + enemy.width > enemy.maxX) {
            enemy.x = enemy.maxX - enemy.width;
            enemy.dir = -1;
        }

        enemy.y += enemy.vy * dt;
        const prevBottom = (enemy.y - enemy.vy * dt) + enemy.height;
        const currBottom = enemy.y + enemy.height;
        const floorY = findFloorBelow(enemy, platforms, groundY);

        if (enemy.vy >= 0 && currBottom >= floorY && prevBottom <= floorY + 14) {
            enemy.y = floorY - enemy.height;
            enemy.vy = 0;
            enemy.grounded = true;
        } else if (enemy.y + enemy.height >= groundY && enemy.vy >= 0) {
            enemy.y = groundY - enemy.height;
            enemy.vy = 0;
            enemy.grounded = true;
        } else {
            enemy.grounded = false;
        }
    }

    function configureEnemies(enemies, groundY) {
        if (!Array.isArray(enemies)) return;
        const defaultModes = ['walker', 'jumper', 'hover'];

        enemies.forEach((en, i) => {
            if (!en || en._unifiedReady) return;

            const mode = ENEMIES_CONFIG.types[en.type] ? en.type : defaultModes[i % defaultModes.length];
            const baseCfg = ENEMIES_CONFIG.types[mode];

            en.cfg = { ...baseCfg, ...(en.customStats || {}) };
            en._mode = mode;
            en.alive = en.alive !== false;
            en.width = en.width || en.cfg.width;
            en.height = en.height || en.cfg.height;
            en.dir = en.vx >= 0 ? 1 : -1;
            en.vy = 0;
            en.grounded = false;
            en.timer = i * 25;
            en.jumpCooldown = 0;

            if (mode !== 'hover' && en.y + en.height > groundY) {
                en.y = groundY - en.height;
            }
            en.baseY = mode === 'hover' ? Math.min(en.y, groundY - 95) : en.y;

            if (en.minX === undefined) en.minX = 20;
            if (en.maxX === undefined && typeof window.levelWidth === 'number') {
                en.maxX = window.levelWidth - 40;
            }

            if (en.cfg.spriteSrc) {
                getOrLoadSprite(en.cfg.spriteSrc, mode);
            }

            en._unifiedReady = true;
        });
    }
// ================= PARTE 3 DE 4 =================
    function updateWalker(enemy, dt, player, platforms, groundY) {
        const cfg = enemy.cfg;
        let speed = cfg.walkSpeed;

        if (player) {
            const dx = (player.x + player.width * 0.5) - (enemy.x + enemy.width * 0.5);
            const dy = Math.abs((player.y + player.height * 0.5) - (enemy.y + enemy.height * 0.5));
            if (Math.sign(dx) === enemy.dir && Math.abs(dx) <= cfg.detectionRangeX && dy <= 70) {
                speed *= cfg.alertSpeedMultiplier;
            }
        }

        if (cfg.avoidLedges && enemy.grounded && !hasGroundAhead(enemy, enemy.dir, platforms, groundY)) {
            enemy.dir *= -1;
        }

        enemy.vx = enemy.dir * speed;
        applyEnemyPhysics(enemy, dt, platforms, groundY);
    }

    function updateJumper(enemy, dt, player, platforms, groundY) {
        const cfg = enemy.cfg;
        enemy.timer += dt;
        enemy.jumpCooldown = Math.max(0, (enemy.jumpCooldown || 0) - dt);

        if (cfg.avoidLedges && enemy.grounded && !hasGroundAhead(enemy, enemy.dir, platforms, groundY)) {
            enemy.dir *= -1;
        }

        enemy.vx = enemy.dir * cfg.walkSpeed;

        if (enemy.grounded && enemy.jumpCooldown <= 0) {
            let wantJump = Math.floor(enemy.timer) % 110 === 0;
            if (player) {
                const dx = Math.abs((player.x + player.width * 0.5) - (enemy.x + enemy.width * 0.5));
                const dy = (player.y + player.height * 0.5) - (enemy.y + enemy.height * 0.5);
                if (dx <= cfg.detectionRangeX && dy < -20) {
                    wantJump = true;
                }
            }
            if (wantJump) {
                enemy.vy = cfg.jumpImpulse;
                enemy.grounded = false;
                enemy.jumpCooldown = cfg.jumpCooldownFrames;
            }
        }

        applyEnemyPhysics(enemy, dt, platforms, groundY);
    }

    function updateHover(enemy, dt, player, platforms, groundY) {
        const cfg = enemy.cfg;
        enemy.timer += dt;

        let dir = enemy.dir;
        const targetY = enemy.baseY + Math.sin(enemy.timer * cfg.hoverFrequency) * cfg.hoverAmplitudeY;

        if (player) {
            const dx = (player.x + player.width * 0.5) - (enemy.x + enemy.width * 0.5);
            const dy = Math.abs((player.y + player.height * 0.5) - (enemy.y + enemy.height * 0.5));
            if (Math.abs(dx) <= cfg.detectionRangeX && dy <= 140 && Math.abs(dx) > 16) {
                dir = Math.sign(dx);
            }
        }

        enemy.dir = dir;
        enemy.vx = dir * cfg.hoverSpeedX;
        enemy.vy = (targetY - enemy.y) * 0.14;
        enemy.x += enemy.vx * dt;
        resolveHorizontalObstacles(enemy, platforms);
        enemy.y += enemy.vy * dt;

        if (enemy.minX !== undefined && enemy.x < enemy.minX) {
            enemy.x = enemy.minX;
            enemy.dir = 1;
        }
        if (enemy.maxX !== undefined && enemy.x + enemy.width > enemy.maxX) {
            enemy.x = enemy.maxX - enemy.width;
            enemy.dir = -1;
        }

        enemy.y = Math.max(36, Math.min(groundY - enemy.height - 8, enemy.y));
    }

    function handleCombatWithPlayer(enemy, player) {
        if (!player || !enemy.alive) return;

        const overlap =
            player.x < enemy.x + enemy.width - 4 &&
            player.x + player.width > enemy.x + 4 &&
            player.y < enemy.y + enemy.height - 4 &&
            player.y + player.height > enemy.y + 4;

        if (!overlap) return;

        const isStomping = player.vy > 0 && (player.y + player.height - player.vy) <= enemy.y + 16;

        if (isStomping) {
            enemy.alive = false;
            player.vy = -8.5;
            if (typeof window.addScore === 'function') {
                window.addScore(enemy.cfg.points || 100);
            }
            return;
        }

        if ((player.invulnerable || 0) === 0 && typeof window.loseLife === 'function') {
            window.loseLife();
        }
    }
// ================= PARTE 4 DE 4 =================
    function drawFallbackEnemy(context, en, drawX) {
        const w = en.width;
        const h = en.height;
        const y = en.y;
        const step = Math.sin(Date.now() * 0.015) * 3;

        // Sombra en el piso
        context.fillStyle = 'rgba(0, 0, 0, 0.28)';
        context.beginPath();
        context.ellipse(drawX + w * 0.5, y + h - 2, w * 0.36, 4, 0, 0, Math.PI * 2);
        context.fill();

        // Orejas / antenas
        context.fillStyle = '#4c1d95';
        context.beginPath();
        context.arc(drawX + 13, y + 10, 6, 0, Math.PI * 2);
        context.arc(drawX + w - 13, y + 10, 6, 0, Math.PI * 2);
        context.fill();

        // Cuerpo principal redondeado
        context.fillStyle = en.cfg.fallbackColor || '#a855f7';
        context.beginPath();
        context.roundRect(drawX + 5, y + 9, w - 10, h - 14, 12);
        context.fill();

        context.strokeStyle = '#1e1b4b';
        context.lineWidth = 2;
        context.stroke();

        // Ojos mirando hacia la dirección del movimiento
        const eyeBaseX = en.dir >= 0 ? drawX + w - 22 : drawX + 9;
        context.fillStyle = '#ffffff';
        context.fillRect(eyeBaseX, y + 17, 11, 10);
        context.fillStyle = '#0f172a';
        context.fillRect(eyeBaseX + (en.dir >= 0 ? 5 : 1), y + 20, 4, 5);

        // Ceja agresiva
        context.fillStyle = '#1e1b4b';
        context.fillRect(eyeBaseX - 1, y + 15, 13, 3);

        // Patas animadas
        context.fillStyle = '#1e1b4b';
        context.fillRect(drawX + 10, y + h - 6 + step * 0.4, 9, 5);
        context.fillRect(drawX + w - 19, y + h - 6 - step * 0.4, 9, 5);
    }

    function runUnifiedEnemiesStep() {
        if (!ENEMIES_CONFIG.enabled || isLevel2Active()) return;
        const enemies = Array.isArray(window.enemies) ? window.enemies : null;
        if (!enemies || enemies.length === 0) return;

        const platforms = Array.isArray(window.platforms) ? window.platforms : [];
        const groundY = getGroundY(platforms);
        const player = window.player || null;
        const dt = 1;

        configureEnemies(enemies, groundY);

        for (const en of enemies) {
            if (!en || !en.alive) continue;

            if (en._mode === 'jumper') {
                updateJumper(en, dt, player, platforms, groundY);
            } else if (en._mode === 'hover') {
                updateHover(en, dt, player, platforms, groundY);
            } else {
                updateWalker(en, dt, player, platforms, groundY);
            }

            handleCombatWithPlayer(en, player);
        }
    }

    function drawUnifiedEnemies(ctx, cameraAlreadyApplied) {
        if (isLevel2Active()) return;
        const canvasEl = document.getElementById('game-canvas');
        const context = (ctx && typeof ctx.save === 'function')
            ? ctx
            : (canvasEl && canvasEl.getContext('2d'));

        const enemies = Array.isArray(window.enemies) ? window.enemies : null;
        if (!context || !enemies) return;

        const camX = cameraAlreadyApplied ? 0 : (window.cameraX || 0);

        for (const en of enemies) {
            if (!en || !en.alive || !en.cfg) continue;

            const drawX = en.x - camX;
            const slot = getOrLoadSprite(en.cfg.spriteSrc, en._mode);

            context.save();
            if (slot && slot.loaded && slot.img) {
                if (en.dir < 0) {
                    context.translate(drawX + en.width, en.y);
                    context.scale(-1, 1);
                    context.drawImage(slot.img, 0, 0, en.width, en.height);
                } else {
                    context.drawImage(slot.img, drawX, en.y, en.width, en.height);
                }
            } else {
                drawFallbackEnemy(context, en, drawX);
            }
            context.restore();
        }
    }

    window.ENEMIES_CONFIG = ENEMIES_CONFIG;
    window.runUnifiedEnemiesStep = runUnifiedEnemiesStep;
    window.drawUnifiedEnemies = drawUnifiedEnemies;

    loadDefaultSprites();
}
