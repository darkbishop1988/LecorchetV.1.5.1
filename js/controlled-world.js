// ==========================================
// GENERADOR DE MUNDO SEMIALEATORIO CONTROLADO (js/controlled-world.js)
// ==========================================
if (!window._controlledWorldSingleton) {
    window._controlledWorldSingleton = true;

    const controlledWorldConfig = {
        enabled: true,
        levelWidth: 6000,
        groundY: 400,
        safeStartWidth: 500,      // Tramo inicial sin huecos ni enemigos cerca
        minGroundSegment: 520,    // Ancho mínimo de cada tramo de piso
        maxGroundSegment: 800,   // Ancho máximo de cada tramo de piso
        minGapWidth: 75,          // Hueco mínimo entre pisos
        maxGapWidth: 135,         // Hueco máximo (siempre cruzable)
        brickChance: 0.75,        // Probabilidad de bloques elevados por tramo
        pipeChance: 0.45,         // Probabilidad de tubería por tramo
        enemiesPerSegmentMax: 3,  // Máximo de enemigos base por tramo
        bossZoneWidth: 500       // Espacio final limpio antes de la bandera
    };

    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function randInt(min, max) {
        return Math.floor(randRange(min, max + 1));
    }

    function generateControlledWorld() {
        const cfg = controlledWorldConfig;
        const totalWidth = cfg.levelWidth;
        const groundY = cfg.groundY;
        const bossZoneStart = totalWidth - cfg.bossZoneWidth;

        const platforms = [];
        const coins = [];
        const enemies = [];

        let cursorX = 0;
        let segmentIndex = 0;

        while (cursorX < bossZoneStart) {
            const remainingToBoss = bossZoneStart - cursorX;
            const desiredSegW = segmentIndex === 0
                ? cfg.safeStartWidth
                : randRange(cfg.minGroundSegment, cfg.maxGroundSegment);

            const segWidth = Math.max(240, Math.min(desiredSegW, remainingToBoss));
            const segEndX = cursorX + segWidth;

            platforms.push({
                x: cursorX,
                y: groundY,
                width: segWidth,
                height: 50,
                type: 'ground'
            });

            // Elementos elevados y monedas dentro del tramo (evitando bordes extremos)
            if (segmentIndex > 0 && segWidth >= 340) {
                if (Math.random() < cfg.brickChance) {
                    const brickW = randInt(3, 4) * 32;
                    const brickY = groundY - randInt(95, 130);
                    const brickX = cursorX + randRange(70, Math.max(90, segWidth - brickW - 90));

                    platforms.push({
                        x: brickX,
                        y: brickY,
                        width: brickW,
                        height: 24,
                        type: 'brick'
                    });

                    // Monedas alineadas arriba del bloque
                    const coinCount = 3;
                    for (let c = 0; c < coinCount; c++) {
                        coins.push({
                            x: brickX + 14 + c * 32,
                            y: brickY - 38,
                            collected: false
                        });
                    }
                }

                if (Math.random() < cfg.pipeChance && segWidth >= 460) {
                    const pipeH = randInt(56, 76);
                    const pipeW = 48;
                    const pipeX = cursorX + randRange(160, Math.max(180, segWidth - 150));

                    platforms.push({
                        x: pipeX,
                        y: groundY - pipeH,
                        width: pipeW,
                        height: pipeH,
                        type: 'pipe'
                    });
                }
            }

            // Enemigos base patrullando solo dentro del tramo actual
            if (segmentIndex > 0 && segWidth >= 360) {
                const count = randInt(1, cfg.enemiesPerSegmentMax);
                const usableSpan = segWidth - 120;
                const slotW = usableSpan / count;

                for (let e = 0; e < count; e++) {
                    const slotStart = cursorX + 60 + e * slotW;
                    const slotEnd = slotStart + slotW;
                    const minX = Math.max(cursorX + 20, slotStart);
                    const maxX = Math.min(segEndX - 20, slotEnd);

                    if (maxX - minX >= 90) {
                        const enemyW = 32;
                        const enemyH = 32;
                        const spawnX = randRange(minX + 10, maxX - enemyW - 10);
                        const dir = Math.random() < 0.5 ? -1 : 1;
                        const speed = randRange(1.3, 1.95);

                        enemies.push({
                            x: spawnX,
                            y: groundY - enemyH,
                            width: enemyW,
                            height: enemyH,
                            vx: dir * speed,
                            minX: minX,
                            maxX: maxX,
                            alive: true
                        });
                    }
                }
            }

            cursorX = segEndX;
            segmentIndex++;

            // Agrega hueco controlado si aún queda buen tramo antes de la zona del jefe
            if (bossZoneStart - cursorX > cfg.maxGapWidth + 280) {
                const gapW = randRange(cfg.minGapWidth, cfg.maxGapWidth);
                // Moneda guía sobre el hueco para marcar el salto
                coins.push({
                    x: cursorX + gapW / 2 - 9,
                    y: groundY - 72,
                    collected: false
                });
                cursorX += gapW;
            }
        }

        // Tramo final amplio y estable para la zona del Boss y la bandera
        const finalWidth = totalWidth - cursorX;
        platforms.push({
            x: cursorX,
            y: groundY,
            width: Math.max(cfg.bossZoneWidth, finalWidth),
            height: 50,
            type: 'ground'
        });

        const goalX = totalWidth - 140;
        const goalFlag = {
            x: goalX,
            y: groundY - 230,
            width: 14,
            height: 230
        };

        const bossSpawn = {
            x: Math.max(cursorX + 180, goalX - 360),
            y: groundY - 64
        };

        return {
            levelWidth: totalWidth,
            platforms: platforms,
            coins: coins,
            enemies: enemies,
            goalFlag: goalFlag,
            bossSpawn: bossSpawn
        };
    }

    // Expone o reemplaza generateRandomWorld de forma segura para initLevel()
    window.generateRandomWorld = function () {
        if (!controlledWorldConfig.enabled) return null;
        return generateControlledWorld();
    };
}
