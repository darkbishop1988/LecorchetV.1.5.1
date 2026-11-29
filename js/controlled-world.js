// ================= PARTE 1 DE 2 (js/controlled-world.js) =================
if (!window._controlledWorldSingleton) {
    window._controlledWorldSingleton = true;

    const controlledWorldConfig = {
        enabled: true,
        levelWidth: 5200,
        groundY: 400,
        minCeilingY: 215, // Evita que las vigas suban y tapen el HUD superior
        safeStartWidth: 500,
        minGroundSegment: 540,
        maxGroundSegment: 740,
        minGapWidth: 85,
        maxGapWidth: 125,
        bossZoneWidth: 680
    };

    window.controlledWorldConfig = controlledWorldConfig;

    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function randInt(min, max) {
        return Math.floor(randRange(min, max + 1));
    }

    function isAreaFree(x, y, w, h, platforms, padding = 18) {
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p) continue;

            if (p.type === 'ground') {
                const inGroundX = x < p.x + p.width && x + w > p.x;
                const inGroundY = y + h > p.y + 2 && y < p.y + p.height;
                if (inGroundX && inGroundY) return false;
                continue;
            }

            const hitX = x - padding < p.x + p.width && x + w + padding > p.x;
            const hitY = y - padding < p.y + p.height && y + h + padding > p.y;
            if (hitX && hitY) return false;
        }
        return true;
    }

    function tryAddCoin(coins, x, y, platforms) {
        if (y < controlledWorldConfig.minCeilingY - 35) return;
        if (isAreaFree(x, y, 18, 22, platforms, 16)) {
            coins.push({ x: Math.round(x), y: Math.round(y), collected: false });
        }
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
            const progress = cursorX / bossZoneStart;

            const desiredSegW = segmentIndex === 0
                ? cfg.safeStartWidth
                : randRange(cfg.minGroundSegment, cfg.maxGroundSegment);

            const segWidth = Math.max(340, Math.min(desiredSegW, remainingToBoss));
            const segEndX = cursorX + segWidth;

            platforms.push({
                x: cursorX,
                y: groundY,
                width: segWidth,
                height: 50,
                type: 'ground'
            });

            // Zona inicial segura (segmento 0): solo una viga baja de calentamiento
            if (segmentIndex === 0) {
                platforms.push({ x: 260, y: 300, width: 128, height: 24, type: 'brick' });
                tryAddCoin(coins, 282, 264, platforms);
                tryAddCoin(coins, 316, 264, platforms);
                tryAddCoin(coins, 350, 264, platforms);
            } else if (segWidth >= 320) {
                const patternRoll = Math.random();

                if (patternRoll < 0.42) {
                    // PATRÓN A: Doble nivel de vigas industriales (I-Beams)
                    const brickW = randInt(3, 4) * 32;
                    const brickY = groundY - randInt(96, 114);
                    const brickX = Math.round(randRange(cursorX + 55, cursorX + Math.max(65, segWidth * 0.45 - brickW)));

                    if (isAreaFree(brickX, brickY, brickW, 24, platforms, 30)) {
                        platforms.push({ x: brickX, y: brickY, width: brickW, height: 24, type: 'brick' });
                        for (let c = 0; c < 3; c++) {
                            tryAddCoin(coins, brickX + 14 + c * 32, brickY - 36, platforms);
                        }

                        // Segunda viga alta (ruta secundaria con recompensa)
                        const highW = 96;
                        const highY = Math.max(cfg.minCeilingY, brickY - 76);
                        const highX = Math.round(brickX + brickW + 36);

                        if (highX + highW < segEndX - 50 && isAreaFree(highX, highY, highW, 24, platforms, 28)) {
                            platforms.push({ x: highX, y: highY, width: highW, height: 24, type: 'brick' });
                            tryAddCoin(coins, highX + 18, highY - 34, platforms);
                            tryAddCoin(coins, highX + 56, highY - 34, platforms);
                        }
                    }
                } else if (patternRoll < 0.76) {
                    // PATRÓN B: Tuberías industriales + viga de apoyo
                    const pipeH = randInt(56, 78);
                    const pipeW = 48;
                    const pipeX = Math.round(randRange(cursorX + 80, segEndX - 180));

                    if (isAreaFree(pipeX, groundY - pipeH, pipeW, pipeH, platforms, 28)) {
                        platforms.push({ x: pipeX, y: groundY - pipeH, width: pipeW, height: pipeH, type: 'pipe' });

                        // Segunda tubería en tramos avanzados y largos
                        if (progress > 0.35 && segWidth >= 560 && pipeX + 150 < segEndX - 80) {
                            const pipe2H = Math.min(94, pipeH + 16);
                            const pipe2X = pipeX + 105;
                            platforms.push({ x: pipe2X, y: groundY - pipe2H, width: pipeW, height: pipe2H, type: 'pipe' });
                            tryAddCoin(coins, pipeX + 68, groundY - pipe2H - 34, platforms);
                        } else {
                            // Viga elevada después de la tubería
                            const beamX = pipeX + 95;
                            if (beamX + 110 < segEndX - 45) {
                                platforms.push({ x: beamX, y: groundY - 108, width: 112, height: 24, type: 'brick' });
                                tryAddCoin(coins, beamX + 22, groundY - 144, platforms);
                                tryAddCoin(coins, beamX + 62, groundY - 144, platforms);
                            }
                        }
                    }
                } else {
                    // PATRÓN C: Escalón industrial reforzado + viga alta
                    const steps = progress > 0.5 ? 3 : 2;
                    const stairX = Math.round(segEndX - (steps * 32) - 70);

                    if (isAreaFree(stairX, groundY - steps * 28, steps * 32, steps * 28, platforms, 28)) {
                        for (let s = 0; s < steps; s++) {
                            const h = (s + 1) * 28;
                            platforms.push({
                                x: stairX + s * 32,
                                y: groundY - h,
                                width: 32,
                                height: h,
                                type: 'brick'
                            });
                        }

                        const earlyBeamX = Math.round(cursorX + 65);
                        if (earlyBeamX + 120 < stairX - 45) {
                            platforms.push({ x: earlyBeamX, y: groundY - 98, width: 112, height: 24, type: 'brick' });
                            tryAddCoin(coins, earlyBeamX + 24, groundY - 134, platforms);
                            tryAddCoin(coins, earlyBeamX + 64, groundY - 134, platforms);
                        }
                    }
                }

              // ================= PARTE 2 DE 2 (js/controlled-world.js) =================
                // Monedas a ras de suelo en espacios despejados
                const groundCoinsStart = cursorX + randRange(50, Math.max(70, segWidth - 160));
                for (let gc = 0; gc < 3; gc++) {
                    tryAddCoin(coins, groundCoinsStart + gc * 34, groundY - 40, platforms);
                }

                // Enemigos equilibrados según el avance del nivel
                const maxEnemies = progress < 0.35 ? 1 : (progress < 0.72 ? 2 : 3);
                const usableSpan = segWidth - 90;
                const slotW = usableSpan / maxEnemies;

                for (let e = 0; e < maxEnemies; e++) {
                    const slotStart = cursorX + 45 + e * slotW;
                    const slotEnd = slotStart + slotW;
                    const minX = Math.max(cursorX + 30, slotStart + 10);
                    const maxX = Math.min(segEndX - 30, slotEnd - 10);

                    if (maxX - minX < 95) continue;

                    let mode = 'walker';
                    const r = Math.random();
                    if (progress >= 0.65) {
                        mode = r < 0.35 ? 'hover' : (r < 0.7 ? 'jumper' : 'walker');
                    } else if (progress >= 0.3) {
                        mode = r < 0.45 ? 'jumper' : 'walker';
                    }

                    const spawnY = mode === 'hover'
                        ? Math.max(cfg.minCeilingY + 12, groundY - randInt(135, 165))
                        : groundY - 48;

                    for (let attempt = 0; attempt < 8; attempt++) {
                        const spawnX = randRange(minX + 10, maxX - 58);
                        if (isAreaFree(spawnX, spawnY, 48, 48, platforms, 18)) {
                            enemies.push({
                                type: mode,
                                x: Math.round(spawnX),
                                y: spawnY,
                                minX: Math.round(minX),
                                maxX: Math.round(maxX),
                                alive: true
                            });
                            break;
                        }
                    }
                }
            }

            cursorX = segEndX;
            segmentIndex++;

            // Huecos entre suelos siempre saltables (85px -> 125px) con guía
            if (bossZoneStart - cursorX > cfg.maxGapWidth + 280) {
                const gapW = Math.round(randRange(cfg.minGapWidth, cfg.maxGapWidth));

                if (gapW > 110 && Math.random() < 0.55) {
                    const bridgeW = 64;
                    const bridgeX = Math.round(cursorX + (gapW - bridgeW) * 0.5);
                    const bridgeY = groundY - 76;
                    if (isAreaFree(bridgeX, bridgeY, bridgeW, 20, platforms, 20)) {
                        platforms.push({ x: bridgeX, y: bridgeY, width: bridgeW, height: 20, type: 'brick' });
                        tryAddCoin(coins, bridgeX + 23, bridgeY - 36, platforms);
                    }
                } else {
                    tryAddCoin(coins, cursorX + gapW * 0.5 - 9, groundY - 78, platforms);
                }

                cursorX += gapW;
            }
        }

        // Arena final del Boss completamente abierta (sin plataformas flotantes)
        const finalWidth = totalWidth - cursorX;
        platforms.push({
            x: cursorX,
            y: groundY,
            width: Math.max(cfg.bossZoneWidth, finalWidth),
            height: 50,
            type: 'ground'
        });

        const goalX = totalWidth - 140;
        const arenaMinX = cursorX + 50;
        const arenaMaxX = goalX - 95;

        const goalFlag = {
            x: goalX,
            y: groundY - 230,
            width: 14,
            height: 230
        };

        const bossSpawn = {
            x: Math.max(arenaMinX + 180, goalX - 360),
            y: groundY - 96,
            minX: arenaMinX,
            maxX: arenaMaxX,
            groundY: groundY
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

    window.generateRandomWorld = function () {
        if (!controlledWorldConfig.enabled) return null;
        return generateControlledWorld();
    };
}
