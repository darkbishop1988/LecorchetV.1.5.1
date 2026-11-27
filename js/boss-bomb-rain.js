// ==========================================
// LLUVIA DE BOMBAS CON SPRITE PNG EN LA ZONA DEL JEFE (js/boss-bomb-rain.js)
// ==========================================
if (!window._bossBombRainSingleton) {
    window._bossBombRainSingleton = true;

    const bossBombConfig = {
        enabled: true,
        triggerDistanceX: 950,        // A qué distancia en X del jefe/final empieza la lluvia
        spawnIntervalMs: 1350,        // Cada cuánto cae una bomba
        warningMs: 550,               // Aviso previo antes de caer
        bombWidth: 20,
        bombHeight: 26,
        fallSpeed: 4.8,
        explosionRadius: 30,
        explosionDurationMs: 280,
        maxActiveBombs: 6,
        fallbackGroundY: 400,
        // Ruta a tu PNG de la bomba (ej: './assets/bomba.png')
        bombSpriteSrc: 'assets/informe.png',
        // Escala visual del PNG (1.0 = exacto a bombWidth/bombHeight)
        bombSpriteScale: 1.2,
        // Rotación leve mientras cae (en radianes; 0 = sin rotar)
        wobbleAngle: 0.12,
        // Opcional: PNG de explosión (ej: './assets/explosion.png'). Dejá '' para usar el efecto por código
        explosionSpriteSrc: ''
    };

    const bossBombRuntime = {
        bombs: [],
        explosions: [],
        lastSpawnAt: 0,
        lastUpdateTime: 0,
        lastDrawTime: 0,
        bombSprite: { img: new Image(), loaded: false },
        explosionSprite: { img: new Image(), loaded: false }
    };

    function loadBombSprites() {
        bossBombRuntime.bombSprite.loaded = false;
        if (bossBombConfig.bombSpriteSrc) {
            const img = new Image();
            img.onload = () => {
                bossBombRuntime.bombSprite.img = img;
                bossBombRuntime.bombSprite.loaded = true;
            };
            img.onerror = () => {
                bossBombRuntime.bombSprite.loaded = false;
            };
            img.src = bossBombConfig.bombSpriteSrc;
        }

        bossBombRuntime.explosionSprite.loaded = false;
        if (bossBombConfig.explosionSpriteSrc) {
            const expImg = new Image();
            expImg.onload = () => {
                bossBombRuntime.explosionSprite.img = expImg;
                bossBombRuntime.explosionSprite.loaded = true;
            };
            expImg.onerror = () => {
                bossBombRuntime.explosionSprite.loaded = false;
            };
            expImg.src = bossBombConfig.explosionSpriteSrc;
        }
    }

    function resetBossBombRain() {
        bossBombRuntime.bombs = [];
        bossBombRuntime.explosions = [];
        bossBombRuntime.lastSpawnAt = 0;
    }

    function getBossAnchorX() {
        if (typeof boss !== 'undefined' && boss && typeof boss.x === 'number') {
            return boss.x;
        }
        if (typeof goalFlag !== 'undefined' && goalFlag && typeof goalFlag.x === 'number') {
            return goalFlag.x - 320;
        }
        const lw = typeof levelWidth === 'number' ? levelWidth : 4800;
        return lw - 520;
    }

    function isInBossBombZone() {
        if (!bossBombConfig.enabled) return false;
        if (typeof gameRunning === 'undefined' || !gameRunning) return false;
        if (typeof player === 'undefined' || !player || typeof player.x !== 'number') return false;

        if (typeof isBossDefeated === 'function') {
            try {
                if (isBossDefeated()) return false;
            } catch (e) {}
        }

        const bossX = getBossAnchorX();
        return player.x >= bossX - bossBombConfig.triggerDistanceX;
    }

    function findFloorYAtX(x) {
        if (typeof platforms === 'undefined' || !Array.isArray(platforms)) {
            return bossBombConfig.fallbackGroundY;
        }
        const hits = platforms.filter(p =>
            p &&
            typeof p.x === 'number' &&
            typeof p.y === 'number' &&
            typeof p.width === 'number' &&
            x >= p.x &&
            x <= p.x + p.width
        );
        if (hits.length === 0) return bossBombConfig.fallbackGroundY;
        hits.sort((a, b) => a.y - b.y);
        return hits[0].y;
    }

    function spawnBossBomb(now) {
        if (bossBombRuntime.bombs.length >= bossBombConfig.maxActiveBombs) return;

        const viewLeft = typeof cameraX === 'number' ? cameraX : Math.max(0, (player?.x || 0) - 240);
        const viewW = (typeof canvas !== 'undefined' && canvas && canvas.width) ? canvas.width : 800;
        const maxWorldX = (typeof levelWidth === 'number' ? levelWidth : 4800) - 40;

        const minX = Math.max(80, viewLeft + 40);
        const maxX = Math.min(maxWorldX, viewLeft + viewW - 40);
        const targetX = maxX > minX
            ? minX + Math.random() * (maxX - minX)
            : Math.max(80, (player?.x || 300) + (Math.random() * 260 - 130));

        const targetFloorY = findFloorYAtX(targetX + bossBombConfig.bombWidth / 2);

        bossBombRuntime.bombs.push({
            x: targetX,
            y: -bossBombConfig.bombHeight,
            width: bossBombConfig.bombWidth,
            height: bossBombConfig.bombHeight,
            targetFloorY: targetFloorY,
            spawnedAt: now,
            warningUntil: now + bossBombConfig.warningMs
        });
    }

    function addExplosion(x, y, now) {
        bossBombRuntime.explosions.push({
            x: x,
            y: y,
            radius: bossBombConfig.explosionRadius,
            expiresAt: now + bossBombConfig.explosionDurationMs
        });
    }

    function updateBossBombRain() {
        if (typeof gameRunning === 'undefined' || !gameRunning) {
            bossBombRuntime.bombs = [];
            bossBombRuntime.explosions = [];
            return;
        }

        const now = performance.now();
        if (now - bossBombRuntime.lastUpdateTime < 2) return;
        bossBombRuntime.lastUpdateTime = now;

        bossBombRuntime.explosions = bossBombRuntime.explosions.filter(ex => now < ex.expiresAt);

        if (isInBossBombZone()) {
            if (now - bossBombRuntime.lastSpawnAt >= bossBombConfig.spawnIntervalMs) {
                bossBombRuntime.lastSpawnAt = now;
                spawnBossBomb(now);
            }
        }

        for (let i = bossBombRuntime.bombs.length - 1; i >= 0; i--) {
            const b = bossBombRuntime.bombs[i];
            if (now < b.warningUntil) continue;

            b.y += bossBombConfig.fallSpeed;

            if (typeof player !== 'undefined' && player && typeof checkCollision === 'function') {
                if (checkCollision(player, b)) {
                    addExplosion(b.x + b.width / 2, b.y + b.height / 2, now);
                    bossBombRuntime.bombs.splice(i, 1);
                    if (player.invulnerable === 0 && typeof loseLife === 'function') {
                        loseLife();
                    }
                    continue;
                }
            }

            if (b.y + b.height >= b.targetFloorY) {
                addExplosion(b.x + b.width / 2, b.targetFloorY, now);
                bossBombRuntime.bombs.splice(i, 1);
            }
        }
    }

    function drawFallbackBomb(c, b, now) {
        const cx = b.x + b.width / 2;
        const bodyRadius = b.width * 0.52;
        const bodyCy = b.y + b.height * 0.65;

        c.save();
        c.translate(cx, bodyCy);
        c.fillStyle = '#1e293b';
        c.beginPath();
        c.arc(0, 0, bodyRadius, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#f8fafc';
        c.lineWidth = 1.4;
        c.stroke();

        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, -bodyRadius);
        c.lineTo(4, -bodyRadius - 5);
        c.stroke();

        c.fillStyle = Math.sin(now * 0.04) > 0 ? '#fb7185' : '#fef08a';
        c.beginPath();
        c.arc(5, -bodyRadius - 6, 2.8, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }

    function drawBombSpriteOrFallback(c, b, now) {
        const sp = bossBombRuntime.bombSprite;
        const hasPng = sp.loaded && sp.img && sp.img.complete && sp.img.naturalWidth > 0;

        if (!hasPng) {
            drawFallbackBomb(c, b, now);
            return;
        }

        const scale = bossBombConfig.bombSpriteScale || 1;
        const dw = b.width * scale;
        const dh = b.height * scale;
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const wobble = bossBombConfig.wobbleAngle
            ? Math.sin(now * 0.025 + b.x) * bossBombConfig.wobbleAngle
            : 0;

        c.save();
        c.translate(cx, cy);
        if (wobble !== 0) c.rotate(wobble);
        c.drawImage(sp.img, -dw / 2, -dh / 2, dw, dh);
        c.restore();
    }

    function drawBossBombRain(targetCtx) {
        if (!targetCtx) return;
        if (typeof gameRunning === 'undefined' || !gameRunning) return;

        const now = performance.now();
        if (now - bossBombRuntime.lastDrawTime < 2) return;
        bossBombRuntime.lastDrawTime = now;

        for (const b of bossBombRuntime.bombs) {
            targetCtx.save();

            const isWarning = now < b.warningUntil;
            const warnProgress = isWarning
                ? Math.max(0, Math.min(1, 1 - (b.warningUntil - now) / bossBombConfig.warningMs))
                : 1;

            // Indicador en el piso donde caerá la bomba
            const markerHalfW = 14 + warnProgress * 6;
            targetCtx.strokeStyle = isWarning
                ? `rgba(251, 113, 133, ${0.45 + warnProgress * 0.45})`
                : 'rgba(248, 113, 113, 0.72)';
            targetCtx.lineWidth = 2;
            targetCtx.setLineDash([5, 4]);
            targetCtx.beginPath();
            targetCtx.moveTo(b.x + b.width / 2 - markerHalfW, b.targetFloorY);
            targetCtx.lineTo(b.x + b.width / 2 + markerHalfW, b.targetFloorY);
            targetCtx.stroke();
            targetCtx.setLineDash([]);

            targetCtx.fillStyle = isWarning ? '#fb7185' : '#ef4444';
            targetCtx.beginPath();
            targetCtx.moveTo(b.x + b.width / 2, b.targetFloorY - 2);
            targetCtx.lineTo(b.x + b.width / 2 - 5, b.targetFloorY - 9);
            targetCtx.lineTo(b.x + b.width / 2 + 5, b.targetFloorY - 9);
            targetCtx.closePath();
            targetCtx.fill();

            if (isWarning) {
                const topY = 16;
                const cx = b.x + b.width / 2;
                targetCtx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
                targetCtx.lineWidth = 1.8;
                targetCtx.beginPath();
                targetCtx.arc(cx, topY, 6 + warnProgress * 4, 0, Math.PI * 2);
                targetCtx.stroke();

                targetCtx.fillStyle = '#f43f5e';
                targetCtx.beginPath();
                targetCtx.arc(cx, topY, 4.5, 0, Math.PI * 2);
                targetCtx.fill();
            } else {
                drawBombSpriteOrFallback(targetCtx, b, now);
            }

            targetCtx.restore();
        }

        const expSp = bossBombRuntime.explosionSprite;
        const hasExpPng = expSp.loaded && expSp.img && expSp.img.complete && expSp.img.naturalWidth > 0;

        for (const ex of bossBombRuntime.explosions) {
            const left = Math.max(0, (ex.expiresAt - now) / bossBombConfig.explosionDurationMs);
            const scale = 1.3 - left * 0.35;
            targetCtx.save();

            if (hasExpPng) {
                const size = ex.radius * 2 * scale;
                targetCtx.globalAlpha = Math.max(0, Math.min(1, left));
                targetCtx.drawImage(expSp.img, ex.x - size / 2, ex.y - 6 - size / 2, size, size);
            } else {
                targetCtx.fillStyle = `rgba(251, 146, 60, ${0.65 * left})`;
                targetCtx.beginPath();
                targetCtx.arc(ex.x, ex.y - 6, ex.radius * scale, 0, Math.PI * 2);
                targetCtx.fill();

                targetCtx.fillStyle = `rgba(254, 240, 138, ${0.9 * left})`;
                targetCtx.beginPath();
                targetCtx.arc(ex.x, ex.y - 6, ex.radius * 0.55 * scale, 0, Math.PI * 2);
                targetCtx.fill();
            }

            targetCtx.restore();
        }
    }

    window.setBossBombSprite = function (src, scale = 1.2) {
        bossBombConfig.bombSpriteSrc = src || '';
        if (typeof scale === 'number') bossBombConfig.bombSpriteScale = scale;
        loadBombSprites();
    };

    loadBombSprites();

    (function hookBossBombRain() {
        function tryHook() {
            if (typeof initLevel === 'function' && !initLevel._bossBombHooked) {
                const origInit = initLevel;
                window.initLevel = function () {
                    const res = origInit.apply(this, arguments);
                    resetBossBombRain();
                    return res;
                };
                window.initLevel._bossBombHooked = true;
            }

            if (typeof update === 'function' && !update._bossBombHooked) {
                const origUpdate = update;
                window.update = function () {
                    const res = origUpdate.apply(this, arguments);
                    updateBossBombRain();
                    return res;
                };
                window.update._bossBombHooked = true;
            }

            if (typeof draw === 'function' && !draw._bossBombHooked) {
                const origDraw = draw;
                window.draw = function () {
                    const res = origDraw.apply(this, arguments);
                    if (typeof ctx !== 'undefined' && ctx && typeof cameraX !== 'undefined') {
                        ctx.save();
                        ctx.translate(-cameraX, 0);
                        drawBossBombRain(ctx);
                        ctx.restore();
                    }
                    return res;
                };
                window.draw._bossBombHooked = true;
            }
        }

        tryHook();
        const id = setInterval(() => {
            tryHook();
            if (
                typeof initLevel === 'function' && initLevel._bossBombHooked &&
                typeof update === 'function' && update._bossBombHooked &&
                typeof draw === 'function' && draw._bossBombHooked
            ) {
                clearInterval(id);
            }
        }, 100);
        setTimeout(() => clearInterval(id), 5000);
    })();
}
