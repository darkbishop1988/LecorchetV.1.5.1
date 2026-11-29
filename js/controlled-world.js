// ================= PARTE 1 DE 4 =================
if (!window._controlledWorldSingleton) {
    window._controlledWorldSingleton = true;

    const controlledWorldConfig = {
        enabled: true,
        levelWidth: 6000,
        groundY: 400,
        minCeilingY: 215, // Evita que las plataformas suban y tapen el HUD superior
        safeStartWidth: 480,
        minGroundSegment: 520,
        maxGroundSegment: 760,
        minGapWidth: 85,
        maxGapWidth: 135,
        brickChance: 0.88,
        pipeChance: 0.78,
        stairsChance: 0.50,
        enemiesPerSegmentMax: 4,
        bossZoneWidth: 580
    };

    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function randInt(min, max) {
        return Math.floor(randRange(min, max + 1));
    }

    function isAreaFree(x, y, w, h, platforms, padding = 16) {
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p) continue;

            if (p.type === 'ground') {
                // Solo bloquea si se hunde dentro del piso, no si está apoyado encima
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
        if (isAreaFree(x, y, 18, 22, platforms, 18)) {
            coins.push({ x: Math.round(x), y: Math.round(y), collected: false });
        }
    }
// ================= PARTE 2 DE 4 =================
    function generateControlledWorld() {
        const cfg = controlledWorldConfig;
        const totalWidth = cfg.levelWidth;
        const groundY = cfg.groundY;
        const bossZoneStart = totalWidth - cfg.bossZoneWidth;

        const platforms = [];
        const coins = [];
        const enemies = [];
        const enemyTypes = ['walker', 'jumper', 'hover'];

        let cursorX = 0;
        let segmentIndex = 0;

        while (cursorX < bossZoneStart) {
            const remainingToBoss = bossZoneStart - cursorX;
            const desiredSegW = segmentIndex === 0
                ? cfg.safeStartWidth
                : randRange(cfg.minGroundSegment, cfg.maxGroundSegment);

            const segWidth = Math.max(320, Math.min(desiredSegW, remainingToBoss));
            const segEndX = cursorX + segWidth;

            platforms.push({
                x: cursorX,
                y: groundY,
                width: segWidth,
                height: 50,
                type: 'ground'
            });

            if (segmentIndex > 0 && segWidth >= 360) {
                // 1. Tuberías simples o dobles bien adentro del suelo (nunca colgando en bordes)
                if (Math.random() < cfg.pipeChance && segWidth >= 420) {
                    const pipeH = randInt(58, 88);
                    const pipeW = 48;
                    const minPipeX = cursorX + 55;
                    const maxPipeX = segEndX - pipeW - 65;

                    if (maxPipeX > minPipeX) {
                        const pipeX = randRange(minPipeX, maxPipeX);
                        if (isAreaFree(pipeX, groundY - pipeH, pipeW, pipeH, platforms, 24)) {
                            platforms.push({
                                x: Math.round(pipeX),
                                y: groundY - pipeH,
                                width: pipeW,
                                height: pipeH,
                                type: 'pipe'
                            });

                            if (segWidth >= 580 && Math.random() < 0.45 && pipeX + 145 < segEndX - 65) {
                                const pipe2H = Math.min(102, pipeH + 18);
                                const pipe2X = Math.round(pipeX + 86);
                                if (isAreaFree(pipe2X, groundY - pipe2H, pipeW, pipe2H, platforms, 24)) {
                                    platforms.push({
                                        x: pipe2X,
                                        y: groundY - pipe2H,
                                        width: pipeW,
                                        height: pipe2H,
                                        type: 'pipe'
                                    });
                                }
                            }
                        }
                    }
                }

                // 2. Escalones de ladrillos verificados sin tocar tuberías
                if (Math.random() < cfg.stairsChance && segWidth >= 500) {
                    const stairX = Math.round(segEndX - 155);
                    const steps = randInt(2, 3);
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
                    }
                }

                // 3. Plataformas de ladrillos elevadas con margen amplio sobre tuberías y debajo del HUD
                if (Math.random() < cfg.brickChance) {
                    const brickW = randInt(3, 4) * 32;
                    const brickY = Math.max(cfg.minCeilingY + 55, groundY - randInt(96, 118));
                    const minBrickX = cursorX + 45;
                    const maxBrickX = segEndX - brickW - 45;

                    if (maxBrickX > minBrickX) {
                        const brickX = Math.round(randRange(minBrickX, maxBrickX));

                        if (isAreaFree(brickX, brickY, brickW, 24, platforms, 34)) {
                            platforms.push({
                                x: brickX,
                                y: brickY,
                                width: brickW,
                                height: 24,
                                type: 'brick'
                            });

                            for (let c = 0; c < 3; c++) {
                                tryAddCoin(coins, brickX + 12 + c * 30, brickY - 36, platforms);
                            }

                            if (brickW >= 128 && Math.random() < 0.6) {
                                enemies.push({
                                    type: 'walker',
                                    x: brickX + brickW * 0.5 - 24,
                                    y: brickY - 48,
                                    minX: brickX + 4,
                                    maxX: brickX + brickW - 4,
                                    alive: true
                                });
                            }

                            // Segunda plataforma superior (respetando minCeilingY para no tapar VIDAS)
                            if (segWidth >= 520 && Math.random() < 0.5) {
                                const highW = 96;
                                const highY = Math.max(cfg.minCeilingY, brickY - 76);
                                const highX = Math.round(Math.min(segEndX - highW - 45, brickX + brickW + 26));
                                if (highX > brickX + 40 && highY <= brickY - 58 && isAreaFree(highX, highY, highW, 24, platforms, 30)) {
                                    platforms.push({
                                        x: highX,
                                        y: highY,
                                        width: highW,
                                        height: 24,
                                        type: 'brick'
                                    });
                                    tryAddCoin(coins, highX + 18, highY - 34, platforms);
                                    tryAddCoin(coins, highX + 54, highY - 34, platforms);
                                }
                            }
                        }
                    }
                }

              // ================= PARTE 3 DE 4 =================
                // 4. Monedas a ras de suelo (verificadas individualmente contra tuberías y escalones)
                const groundCoinsStart = cursorX + randRange(50, Math.max(70, segWidth - 150));
                for (let gc = 0; gc < 3; gc++) {
                    tryAddCoin(coins, groundCoinsStart + gc * 34, groundY - 42, platforms);
                }

                // 5. Enemigos repartidos en el tramo sin superponerse con obstáculos
                const count = randInt(2, cfg.enemiesPerSegmentMax);
                const usableSpan = segWidth - 70;
                const slotW = usableSpan / count;

                for (let e = 0; e < count; e++) {
                    const slotStart = cursorX + 35 + e * slotW;
                    const slotEnd = slotStart + slotW;
                    const minX = Math.max(cursorX + 20, slotStart);
                    const maxX = Math.min(segEndX - 20, slotEnd);

                    if (maxX - minX >= 68) {
                        const mode = enemyTypes[(segmentIndex + e) % enemyTypes.length];
                        const spawnY = mode === 'hover'
                            ? Math.max(cfg.minCeilingY + 10, groundY - randInt(125, 165))
                            : groundY - 48;

                        for (let attempt = 0; attempt < 6; attempt++) {
                            const spawnX = randRange(minX + 6, maxX - 52);
                            if (isAreaFree(spawnX, spawnY, 48, 48, platforms, 12)) {
                                enemies.push({
                                    type: mode,
                                    x: spawnX,
                                    y: spawnY,
                                    minX: minX,
                                    maxX: maxX,
                                    alive: true
                                });
                                break;
                            }
                        }
                    }
                }
            }

            cursorX = segEndX;
            segmentIndex++;

            // 6. Huecos entre plataformas con puente o moneda guía
            if (bossZoneStart - cursorX > cfg.maxGapWidth + 280) {
                const gapW = randRange(cfg.minGapWidth, cfg.maxGapWidth);

                if (gapW > 112 && Math.random() < 0.7) {
                    const bridgeW = 64;
                    const bridgeX = Math.round(cursorX + (gapW - bridgeW) * 0.5);
                    const bridgeY = groundY - 75;
                    if (isAreaFree(bridgeX, bridgeY, bridgeW, 20, platforms, 20)) {
                        platforms.push({
                            x: bridgeX,
                            y: bridgeY,
                            width: bridgeW,
                            height: 20,
                            type: 'brick'
                        });
                        tryAddCoin(coins, bridgeX + 23, bridgeY - 36, platforms);
                    }
                } else {
                    tryAddCoin(coins, cursorX + gapW * 0.5 - 9, groundY - 78, platforms);
                }

                cursorX += gapW;
            }
        }

      // ================= PARTE 4 DE 4 =================
        // 7. Arena final del Boss y bandera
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
            x: Math.max(cursorX + 200, goalX - 380),
            y: groundY - 76,
            minX: cursorX + 40,
            maxX: goalX - 90,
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
