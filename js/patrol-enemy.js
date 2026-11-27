// ==========================================
// ENEMIGOS PATRULLEROS DE 1 HP FLOTANDO A 10 PX DEL SUELO (js/patrol-enemy.js)
// ==========================================
if (!window._patrolEnemySingleton) {
    window._patrolEnemySingleton = true;

    const patrolEnemyConfig = {
        enabled: true,
        hp: 1,                        // 1 punto de vida
        width: 36,
        height: 36,
        hoverHeight: 10,              // Píxeles flotando por encima del suelo
        bobAmplitude: 3,              // Vaivén vertical suave (0 = altura fija de 10 px)
        bobSpeed: 0.004,              // Velocidad del vaivén
        spawnCount: 6,                // Cuántos genera por nivel
        firstSpawnAheadX: 260,        // Distancia del primero delante del jugador
        spacingX: 620,                // Separación aproximada en X entre cada uno
        patrolRangeLeft: 140,
        patrolRangeRight: 110,
        speed: 1.9,                   // Velocidad de derecha a izquierda
        stompBounceVy: -8.5,
        respawnEnabled: true,         // Reaparecen tras respawnDelayMs
        respawnDelayMs: 4500,
        hitCooldownMs: 250,
        spriteSrc: 'assets/mosquito.png', // Opcional
        spriteScale: 1.0
    };

    const patrolEnemyRuntime = {
        entries: [],
        lastUpdateTime: 0,
        lastDrawTime: 0,
        sprite: { img: new Image(), loaded: false }
    };

    function loadPatrolSprite() {
        patrolEnemyRuntime.sprite.loaded = false;
        if (!patrolEnemyConfig.spriteSrc) return;
        const img = new Image();
        img.onload = () => {
            patrolEnemyRuntime.sprite.img = img;
            patrolEnemyRuntime.sprite.loaded = true;
        };
        img.onerror = () => {
            patrolEnemyRuntime.sprite.loaded = false;
        };
        img.src = patrolEnemyConfig.spriteSrc;
    }

    function findGroundYUnderX(x, defaultY) {
        if (typeof platforms === 'undefined' || !Array.isArray(platforms)) return defaultY;
        const matches = platforms.filter(p =>
            p &&
            typeof p.x === 'number' &&
            typeof p.y === 'number' &&
            typeof p.width === 'number' &&
            x >= p.x &&
            x <= p.x + p.width
        );
        if (matches.length === 0) return defaultY;
        matches.sort((a, b) => a.y - b.y);
        return matches[0].y;
    }

    function computeFloatingY(baseFloorY, now, phaseOffset) {
        const bob = patrolEnemyConfig.bobAmplitude > 0
            ? Math.sin(now * patrolEnemyConfig.bobSpeed + phaseOffset) * patrolEnemyConfig.bobAmplitude
            : 0;
        return baseFloorY - patrolEnemyConfig.height - patrolEnemyConfig.hoverHeight + bob;
    }

    function buildEnemyObject(startX, baseFloorY, minX, maxX, now, phaseOffset) {
        return {
            x: startX,
            y: computeFloatingY(baseFloorY, now, phaseOffset),
            baseFloorY: baseFloorY,
            phaseOffset: phaseOffset,
            width: patrolEnemyConfig.width,
            height: patrolEnemyConfig.height,
            vx: -Math.abs(patrolEnemyConfig.speed), // Arranca de derecha a izquierda
            minX: minX,
            maxX: maxX,
            alive: true,
            hp: patrolEnemyConfig.hp,
            flashFrames: 0
        };
    }

    function populatePatrolEnemiesInLevel() {
        patrolEnemyRuntime.entries = [];
        if (!patrolEnemyConfig.enabled) return;

        const now = performance.now();
        const pX = (typeof player !== 'undefined' && player && typeof player.x === 'number')
            ? player.x
            : 60;
        const pW = (typeof player !== 'undefined' && player && typeof player.width === 'number')
            ? player.width
            : 40;
        const maxWorldX = (typeof levelWidth === 'number' ? levelWidth : 4800) - patrolEnemyConfig.width - 60;

        for (let i = 0; i < patrolEnemyConfig.spawnCount; i++) {
            const rawStartX = pX + pW + patrolEnemyConfig.firstSpawnAheadX + i * patrolEnemyConfig.spacingX;
            const startX = Math.max(80, Math.min(maxWorldX, rawStartX));
            const floorY = findGroundYUnderX(startX + patrolEnemyConfig.width / 2, 400);

            const minX = Math.max(0, startX - patrolEnemyConfig.patrolRangeLeft);
            const maxX = Math.min(maxWorldX, startX + patrolEnemyConfig.patrolRangeRight);
            const phaseOffset = i * 1.1;

            const entity = buildEnemyObject(startX, floorY, minX, maxX, now, phaseOffset);
            patrolEnemyRuntime.entries.push({
                entity: entity,
                startX: startX,
                baseFloorY: floorY,
                minX: minX,
                maxX: maxX,
                phaseOffset: phaseOffset,
                deadAt: 0,
                lastHitAt: 0
            });
        }
    }

    function updatePatrolEnemiesExtra() {
        if (!patrolEnemyConfig.enabled || typeof gameRunning === 'undefined' || !gameRunning) return;

        const now = performance.now();
        if (now - patrolEnemyRuntime.lastUpdateTime < 2) return;
        patrolEnemyRuntime.lastUpdateTime = now;

        for (const entry of patrolEnemyRuntime.entries) {
            const e = entry.entity;
            if (!e) continue;

            if (!e.alive) {
                if (
                    patrolEnemyConfig.respawnEnabled &&
                    entry.deadAt > 0 &&
                    now - entry.deadAt >= patrolEnemyConfig.respawnDelayMs
                ) {
                    entry.entity = buildEnemyObject(
                        entry.startX,
                        entry.baseFloorY,
                        entry.minX,
                        entry.maxX,
                        now,
                        entry.phaseOffset
                    );
                    entry.deadAt = 0;
                }
                continue;
            }

            if (e.flashFrames > 0) e.flashFrames--;

            if (Math.abs(e.vx) < 0.1) {
                e.vx = -Math.abs(patrolEnemyConfig.speed);
            }
            e.x += e.vx;
            if (e.x <= e.minX) {
                e.x = e.minX;
                e.vx = Math.abs(patrolEnemyConfig.speed);
            } else if (e.x + e.width >= e.maxX) {
                e.x = e.maxX - e.width;
                e.vx = -Math.abs(patrolEnemyConfig.speed);
            }

            e.y = computeFloatingY(e.baseFloorY, now, e.phaseOffset);

            if (typeof player !== 'undefined' && player && typeof checkCollision === 'function') {
                if (checkCollision(player, e)) {
                    const isStomping =
                        player.vy > 0 && (player.y + player.height - player.vy) <= e.y + 14;

                    if (isStomping) {
                        if (now - entry.lastHitAt >= patrolEnemyConfig.hitCooldownMs) {
                            entry.lastHitAt = now;
                            e.hp = 0;
                            e.alive = false;
                            entry.deadAt = now;
                            player.vy = patrolEnemyConfig.stompBounceVy;
                            if (typeof addScore === 'function') addScore(200);
                        }
                    } else if (player.invulnerable === 0 && typeof loseLife === 'function') {
                        loseLife();
                    }
                }
            }
        }
    }

    function drawPatrolEnemiesExtra(targetCtx) {
        if (!patrolEnemyConfig.enabled || !targetCtx) return;

        const now = performance.now();
        if (now - patrolEnemyRuntime.lastDrawTime < 2) return;
        patrolEnemyRuntime.lastDrawTime = now;

        const sp = patrolEnemyRuntime.sprite;
        const hasSprite = sp.loaded && sp.img && sp.img.complete && sp.img.naturalWidth > 0;

        for (const entry of patrolEnemyRuntime.entries) {
            const e = entry.entity;
            if (!e || !e.alive) continue;

            targetCtx.save();
            if (hasSprite) {
                const dw = e.width * patrolEnemyConfig.spriteScale;
                const dh = e.height * patrolEnemyConfig.spriteScale;
                const dx = e.x - (dw - e.width) / 2;
                const dy = e.y - (dh - e.height);

                if (e.vx > 0) {
                    targetCtx.translate(dx + dw, dy);
                    targetCtx.scale(-1, 1);
                    targetCtx.drawImage(sp.img, 0, 0, dw, dh);
                } else {
                    targetCtx.drawImage(sp.img, dx, dy, dw, dh);
                }
            } else {
                targetCtx.fillStyle = e.flashFrames > 0 ? '#ffffff' : '#be123c';
                targetCtx.fillRect(e.x, e.y, e.width, e.height);
                targetCtx.strokeStyle = '#1f2937';
                targetCtx.lineWidth = 2;
                targetCtx.strokeRect(e.x, e.y, e.width, e.height);

                const eyeX = e.vx < 0 ? e.x + 7 : e.x + e.width - 13;
                targetCtx.fillStyle = '#fef08a';
                targetCtx.fillRect(eyeX, e.y + 9, 6, 6);
            }
            targetCtx.restore();
        }
    }

    loadPatrolSprite();

    function tryHook() {
        if (typeof initLevel === 'function' && !initLevel._patrol1HpHooked) {
            const origInit = initLevel;
            window.initLevel = function () {
                const res = origInit.apply(this, arguments);
                populatePatrolEnemiesInLevel();
                return res;
            };
            window.initLevel._patrol1HpHooked = true;
            if (typeof gameRunning !== 'undefined' && gameRunning) {
                populatePatrolEnemiesInLevel();
            }
        }

        if (typeof update === 'function' && !update._patrol1HpHooked) {
            const origUpdate = update;
            window.update = function () {
                const res = origUpdate.apply(this, arguments);
                updatePatrolEnemiesExtra();
                return res;
            };
            window.update._patrol1HpHooked = true;
        }

        if (typeof draw === 'function' && !draw._patrol1HpHooked) {
            const origDraw = draw;
            window.draw = function () {
                const res = origDraw.apply(this, arguments);
                if (typeof ctx !== 'undefined' && ctx && typeof cameraX !== 'undefined') {
                    ctx.save();
                    ctx.translate(-cameraX, 0);
                    drawPatrolEnemiesExtra(ctx);
                    ctx.restore();
                }
                return res;
            };
            window.draw._patrol1HpHooked = true;
        }
    }

    tryHook();
    const id = setInterval(() => {
        tryHook();
        if (
            typeof initLevel === 'function' && initLevel._patrol1HpHooked &&
            typeof update === 'function' && update._patrol1HpHooked &&
            typeof draw === 'function' && draw._patrol1HpHooked
        ) {
            clearInterval(id);
        }
    }, 100);
    setTimeout(() => clearInterval(id), 5000);
}
