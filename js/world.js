// ==========================================
// 1. CONFIGURACIÓN DEL MUNDO LARGO ALEATORIO
// ==========================================
const WORLD_CONFIG = {
    levelWidth: 4800,
    groundY: 400,
    groundHeight: 50,
    startSafeWidth: 720,
    bossArenaWidth: 460,
    endSafeWidth: 620
};

function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randPick(items) {
    return items[Math.floor(Math.random() * items.length)];
}

// ==========================================
// 2. GENERACIÓN ALEATORIA DE PLATAFORMAS, MONEDAS Y ENEMIGOS
// ==========================================
function generateRandomWorld() {
    const platforms = [];
    const coins = [];
    const enemies = [];

    const groundY = WORLD_CONFIG.groundY;
    const groundHeight = WORLD_CONFIG.groundHeight;
    const levelWidth = WORLD_CONFIG.levelWidth;

    const bossArenaStart = levelWidth - WORLD_CONFIG.endSafeWidth - WORLD_CONFIG.bossArenaWidth;
    const bossArenaEnd = levelWidth - WORLD_CONFIG.endSafeWidth;

    // 1. Tramo inicial seguro
    platforms.push({
        x: 0,
        y: groundY,
        width: WORLD_CONFIG.startSafeWidth,
        height: groundHeight,
        type: 'ground'
    });

    // Monedas iniciales de guía
    for (let i = 0; i < 3; i++) {
        coins.push({
            x: 260 + i * 38,
            y: groundY - 145,
            collected: false
        });
    }

    // 2. Generación aleatoria de tramos de suelo, huecos, ladrillos, tuberías y enemigos
    let cursorX = WORLD_CONFIG.startSafeWidth;

    while (cursorX < bossArenaStart - 140) {
        const hasGap = Math.random() < 0.36;
        if (hasGap) {
            const gapWidth = randInt(75, 115);
            // Pequeña plataforma aérea opcional sobre el hueco
            if (Math.random() < 0.55) {
                const bridgeY = randPick([295, 315]);
                const bridgeW = randInt(80, 120);
                const bridgeX = cursorX + Math.max(10, Math.floor((gapWidth - bridgeW) / 2));
                platforms.push({
                    x: bridgeX,
                    y: bridgeY,
                    width: bridgeW,
                    height: 22,
                    type: 'brick'
                });
                coins.push({ x: bridgeX + 16, y: bridgeY - 40, collected: false });
                if (bridgeW >= 100) {
                    coins.push({ x: bridgeX + 52, y: bridgeY - 40, collected: false });
                }
            }
            cursorX += gapWidth;
        }

        const remainingBeforeBoss = bossArenaStart - cursorX;
        if (remainingBeforeBoss <= 140) break;

        const segWidth = Math.min(remainingBeforeBoss, randInt(320, 560));
        platforms.push({
            x: cursorX,
            y: groundY,
            width: segWidth,
            height: groundHeight,
            type: 'ground'
        });

        // Decoración y obstáculos aleatorios dentro del tramo de suelo
        const pattern = randPick(['bricks', 'pipe', 'double_bricks', 'mixed']);
        const safeSegStart = cursorX + 45;
        const safeSegEnd = cursorX + segWidth - 55;

        if (safeSegEnd - safeSegStart >= 90) {
            if (pattern === 'bricks' || pattern === 'mixed') {
                const brickX = randInt(safeSegStart, Math.max(safeSegStart, safeSegEnd - 120));
                const brickY = randPick([230, 265, 295]);
                const brickW = randPick([90, 120, 150]);
                platforms.push({
                    x: brickX,
                    y: brickY,
                    width: brickW,
                    height: 24,
                    type: 'brick'
                });

                const coinCount = Math.max(2, Math.floor(brickW / 42));
                for (let c = 0; c < coinCount; c++) {
                    coins.push({
                        x: brickX + 12 + c * 36,
                        y: brickY - 40,
                        collected: false
                    });
                }

                // Enemigo ocasional sobre la plataforma alta
                if (brickW >= 120 && Math.random() < 0.45) {
                    const dir = Math.random() < 0.5 ? -1 : 1;
                    enemies.push({
                        x: brickX + 20,
                        y: brickY - 32,
                        width: 32,
                        height: 32,
                        vx: dir * (1.1 + Math.random() * 0.6),
                        minX: brickX + 4,
                        maxX: brickX + brickW - 4,
                        alive: true
                    });
                }
            }

            if (pattern === 'pipe' || pattern === 'mixed') {
                const pipeX = randInt(safeSegStart, Math.max(safeSegStart, safeSegEnd - 60));
                const pipeH = randPick([65, 85, 105]);
                platforms.push({
                    x: pipeX,
                    y: groundY - pipeH,
                    width: 50,
                    height: pipeH,
                    type: 'pipe'
                });
            }

            if (pattern === 'double_bricks') {
                const b1X = safeSegStart;
                const b1Y = randPick([255, 285]);
                platforms.push({ x: b1X, y: b1Y, width: 90, height: 24, type: 'brick' });
                coins.push({ x: b1X + 32, y: b1Y - 40, collected: false });

                if (safeSegEnd - (b1X + 130) >= 80) {
                    const b2X = b1X + 130;
                    const b2Y = randPick([215, 245]);
                    platforms.push({ x: b2X, y: b2Y, width: 90, height: 24, type: 'brick' });
                    coins.push({ x: b2X + 16, y: b2Y - 40, collected: false });
                    coins.push({ x: b2X + 50, y: b2Y - 40, collected: false });
                }
            }

            // Monedas a ras de suelo
            if (Math.random() < 0.7) {
                const cStart = randInt(safeSegStart, Math.max(safeSegStart, safeSegEnd - 80));
                for (let c = 0; c < 3; c++) {
                    coins.push({
                        x: cStart + c * 34,
                        y: groundY - 45,
                        collected: false
                    });
                }
            }

            // Enemigos terrestres patrullando el tramo
            const enemyCount = segWidth > 440 && Math.random() < 0.55 ? 2 : 1;
            for (let e = 0; e < enemyCount; e++) {
                const spanStart = cursorX + 30 + e * Math.floor((segWidth - 60) / 2);
                const spanEnd = Math.min(cursorX + segWidth - 30, spanStart + Math.floor((segWidth - 60) / 2) - 10);
                if (spanEnd - spanStart >= 70) {
                    const dir = Math.random() < 0.5 ? -1 : 1;
                    const speed = 1.4 + Math.random() * 1.1;
                    enemies.push({
                        x: randInt(spanStart + 10, spanEnd - 42),
                        y: groundY - 32,
                        width: 32,
                        height: 32,
                        vx: dir * speed,
                        minX: spanStart,
                        maxX: spanEnd,
                        alive: true
                    });
                }
            }
        }

        cursorX += segWidth;
    }

    // 3. Suelo continuo para la arena del Boss y la zona de meta
    const finalGroundStart = Math.min(cursorX, bossArenaStart);
    platforms.push({
        x: finalGroundStart,
        y: groundY,
        width: levelWidth - finalGroundStart,
        height: groundHeight,
        type: 'ground'
    });

    // Escalón de ladrillos antes de la bandera
    const stepBaseX = bossArenaEnd + 90;
    for (let s = 0; s < 3; s++) {
        const h = (s + 1) * 34;
        platforms.push({
            x: stepBaseX + s * 38,
            y: groundY - h,
            width: 38,
            height: h,
            type: 'brick'
        });
    }

    const goalFlag = {
        x: levelWidth - 150,
        y: groundY - 230,
        width: 14,
        height: 230
    };

    const bossSpawn = {
        x: bossArenaStart + Math.floor(WORLD_CONFIG.bossArenaWidth * 0.55),
        y: groundY - 72,
        width: 72,
        height: 72,
        minX: bossArenaStart + 20,
        maxX: bossArenaEnd + 40,
        groundY: groundY
    };

    return {
        levelWidth: levelWidth,
        groundY: groundY,
        platforms: platforms,
        coins: coins,
        enemies: enemies,
        goalFlag: goalFlag,
        bossSpawn: bossSpawn
    };
}
