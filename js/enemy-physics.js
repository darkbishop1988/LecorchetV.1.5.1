// ==========================================
// FÍSICAS Y COLISIONES DE ENEMIGOS (js/enemy-physics.js)
// ==========================================
if (!window._enemyPhysicsSingleton) {
    window._enemyPhysicsSingleton = true;

    const enemyPhysicsConfig = {
        enabled: true,
        gravity: 0.45,
        maxFallSpeed: 11,
        groundY: 400,
        // Si es true, los enemigos que se tocan rebotan / cambian de sentido y se separan
        collideEnemyToEnemy: true,
        // Si es true, chocan contra obstáculos / paredes sólidas y frenan o giran
        collideObstacles: true,
        // Si es true, los enemigos terrestres se apoyan en el suelo y plataformas
        applyGravityToGroundEnemies: true,
        // Si un enemigo tiene flag de flotación (ej. patrullero a 10px), no lo pisamos con gravedad
        respectFloatingEnemies: true
    };

    const enemyPhysicsState = {
        lastTickAt: 0
    };

    function getEnemyCollection() {
        const list = [];
        const seen = new Set();

        const sources = [
            typeof enemies !== 'undefined' && Array.isArray(enemies) ? enemies : null,
            window.enemies && Array.isArray(window.enemies) ? window.enemies : null,
            typeof patrolEnemies !== 'undefined' && Array.isArray(patrolEnemies) ? patrolEnemies : null,
            window.patrolEnemies && Array.isArray(window.patrolEnemies) ? window.patrolEnemies : null
        ];

        for (const arr of sources) {
            if (!arr) continue;
            for (const item of arr) {
                if (!item || typeof item !== 'object') continue;
                if (item.dead || item.isDead || item.destroyed) continue;
                if (typeof item.hp === 'number' && item.hp <= 0) continue;
                if (seen.has(item)) continue;
                seen.add(item);
                list.push(item);
            }
        }

        return list;
    }

    function getObstacleCollection() {
        const solids = [];
        const sources = [
            typeof obstacles !== 'undefined' && Array.isArray(obstacles) ? obstacles : null,
            window.obstacles && Array.isArray(window.obstacles) ? window.obstacles : null,
            typeof blocks !== 'undefined' && Array.isArray(blocks) ? blocks : null,
            window.blocks && Array.isArray(window.blocks) ? window.blocks : null,
            typeof walls !== 'undefined' && Array.isArray(walls) ? walls : null,
            window.walls && Array.isArray(window.walls) ? window.walls : null
        ];

        for (const arr of sources) {
            if (!arr) continue;
            for (const obs of arr) {
                if (!obs || typeof obs !== 'object') continue;
                if (typeof obs.x === 'number' && typeof obs.y === 'number' && typeof obs.width === 'number' && typeof obs.height === 'number') {
                    solids.push(obs);
                }
            }
        }

        return solids;
    }

    function getFloorYAt(x, width) {
        const baseFloor = (typeof controlledWorldConfig !== 'undefined' && controlledWorldConfig && typeof controlledWorldConfig.groundY === 'number')
            ? controlledWorldConfig.groundY
            : enemyPhysicsConfig.groundY;

        let bestY = baseFloor;

        if (typeof platforms !== 'undefined' && Array.isArray(platforms)) {
            for (const plat of platforms) {
                if (!plat || typeof plat.x !== 'number' || typeof plat.y !== 'number' || typeof plat.width !== 'number') {
                    continue;
                }
                const overlapX = (x + width) > plat.x + 2 && x < (plat.x + plat.width) - 2;
                if (overlapX && plat.y < bestY) {
                    bestY = plat.y;
                }
            }
        }

        return bestY;
    }

    function flipEnemyDirection(enemy) {
        if (typeof enemy.vx === 'number') {
            enemy.vx = -enemy.vx;
        }
        if (typeof enemy.speed === 'number' && typeof enemy.dir === 'number') {
            enemy.dir *= -1;
        } else if (typeof enemy.speed === 'number' && typeof enemy.direction === 'number') {
            enemy.direction *= -1;
        } else if (typeof enemy.speed === 'number' && typeof enemy.vx !== 'number') {
            enemy.speed = -enemy.speed;
        }
    }

    function isFloatingPatrol(enemy) {
        if (!enemyPhysicsConfig.respectFloatingEnemies) return false;
        return Boolean(enemy.floating || enemy.isFloating || enemy.hoverOffset || enemy.patrolHover);
    }

    function applyGravityAndFloor(enemy) {
        if (!enemyPhysicsConfig.applyGravityToGroundEnemies) return;
        if (isFloatingPatrol(enemy)) return;
        if (typeof enemy.x !== 'number' || typeof enemy.y !== 'number') return;

        const w = enemy.width || enemy.w || 32;
        const h = enemy.height || enemy.h || 32;

        if (typeof enemy.vy !== 'number') {
            enemy.vy = 0;
        }

        enemy.vy = Math.min(enemyPhysicsConfig.maxFallSpeed, enemy.vy + enemyPhysicsConfig.gravity);
        enemy.y += enemy.vy;

        const floorY = getFloorYAt(enemy.x, w);
        if (enemy.y + h >= floorY) {
            enemy.y = floorY - h;
            enemy.vy = 0;
            enemy.grounded = true;
            enemy.onGround = true;
        } else {
            enemy.grounded = false;
            enemy.onGround = false;
        }
    }

    function resolveObstacleCollisions(enemy, solids) {
        if (!enemyPhysicsConfig.collideObstacles || !solids.length) return;
        if (typeof enemy.x !== 'number' || typeof enemy.y !== 'number') return;

        const w = enemy.width || enemy.w || 32;
        const h = enemy.height || enemy.h || 32;

        for (const obs of solids) {
            const ox = obs.x;
            const oy = obs.y;
            const ow = obs.width;
            const oh = obs.height;

            const overlapX = enemy.x < ox + ow && enemy.x + w > ox;
            const overlapY = enemy.y < oy + oh && enemy.y + h > oy;

            if (!overlapX || !overlapY) continue;

            const penLeft = (enemy.x + w) - ox;
            const penRight = (ox + ow) - enemy.x;
            const penTop = (enemy.y + h) - oy;
            const penBottom = (oy + oh) - enemy.y;

            const minPenX = Math.min(penLeft, penRight);
            const minPenY = Math.min(penTop, penBottom);

            if (minPenX < minPenY) {
                // Choque lateral contra obstáculo/pared
                if (penLeft < penRight) {
                    enemy.x = ox - w - 0.5;
                } else {
                    enemy.x = ox + ow + 0.5;
                }
                flipEnemyDirection(enemy);
            } else {
                // Choque vertical contra techo o piso del obstáculo
                if (penTop < penBottom && (enemy.vy || 0) >= 0) {
                    enemy.y = oy - h;
                    enemy.vy = 0;
                    enemy.grounded = true;
                    enemy.onGround = true;
                } else if (penBottom <= penTop && (enemy.vy || 0) < 0) {
                    enemy.y = oy + oh;
                    enemy.vy = 0;
                }
            }
        }
    }

    function resolveEnemyToEnemyCollisions(list) {
        if (!enemyPhysicsConfig.collideEnemyToEnemy || list.length < 2) return;

        for (let i = 0; i < list.length; i++) {
            const a = list[i];
            if (typeof a.x !== 'number' || typeof a.y !== 'number') continue;
            const aw = a.width || a.w || 32;
            const ah = a.height || a.h || 32;

            for (let j = i + 1; j < list.length; j++) {
                const b = list[j];
                if (typeof b.x !== 'number' || typeof b.y !== 'number') continue;
                const bw = b.width || b.w || 32;
                const bh = b.height || b.h || 32;

                const overlapX = a.x < b.x + bw && a.x + aw > b.x;
                const overlapY = a.y < b.y + bh && a.y + ah > b.y;

                if (!overlapX || !overlapY) continue;

                const penLeft = (a.x + aw) - b.x;
                const penRight = (b.x + bw) - a.x;
                const penTop = (a.y + ah) - b.y;
                const penBottom = (b.y + bh) - a.y;

                const minPenX = Math.min(penLeft, penRight);
                const minPenY = Math.min(penTop, penBottom);

                if (minPenX <= minPenY) {
                    const push = minPenX * 0.5 + 0.5;
                    if (penLeft < penRight) {
                        a.x -= push;
                        b.x += push;
                    } else {
                        a.x += push;
                        b.x -= push;
                    }
                    flipEnemyDirection(a);
                    flipEnemyDirection(b);
                } else if (!isFloatingPatrol(a) && !isFloatingPatrol(b)) {
                    const pushY = minPenY * 0.5 + 0.5;
                    if (penTop < penBottom) {
                        a.y -= pushY;
                        b.y += pushY;
                    } else {
                        a.y += pushY;
                        b.y -= pushY;
                    }
                }
            }
        }
    }

    function updateEnemyPhysics() {
        if (!enemyPhysicsConfig.enabled) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) return;

        const now = performance.now();
        if (now - enemyPhysicsState.lastTickAt < 2) return;
        enemyPhysicsState.lastTickAt = now;

        const list = getEnemyCollection();
        if (!list.length) return;

        const solids = getObstacleCollection();

        for (const enemy of list) {
            applyGravityAndFloor(enemy);
            resolveObstacleCollisions(enemy, solids);
        }

        resolveEnemyToEnemyCollisions(list);
    }

    (function hookEnemyPhysics() {
        function attach() {
            if (typeof update === 'function' && !update._enemyPhysicsHooked) {
                const origUpdate = update;
                window.update = function () {
                    const res = origUpdate.apply(this, arguments);
                    updateEnemyPhysics();
                    return res;
                };
                window.update._enemyPhysicsHooked = true;
            }
        }

        attach();
        const timer = setInterval(() => {
            attach();
            if (typeof update === 'function' && update._enemyPhysicsHooked) {
                clearInterval(timer);
            }
        }, 100);
        setTimeout(() => clearInterval(timer), 5000);
    })();
}
