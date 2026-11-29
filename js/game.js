// ================= PARTE 1 DE 10 =================
// ================= PARTE 1 DE 10 =================
const canvas = document.getElementById('game-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;

const endScreen = document.getElementById('end-screen');
const hud = document.getElementById('hud');
const touchControls = document.getElementById('touch-controls');

const scoreDisplay = document.getElementById('score-display');
const coinsDisplay = document.getElementById('coins-display');
const livesDisplay = document.getElementById('lives-display');
const endTitle = document.getElementById('end-title');
const endMessage = document.getElementById('end-message');
const finalScoreVal = document.getElementById('final-score-val');

function isLevel2Running() {
    return Boolean(window.isLevel2Active || window.currentGameLevel === 2);
}

function resizeCanvas() {
    if (isLevel2Running()) return;
    if (!canvas) return;
    canvas.width = 800;
    canvas.height = 450;
}

window.addEventListener('resize', resizeCanvas);


// ================= PARTE 2 DE 10 =================
const GRAVITY = 0.6;

let levelWidth = 4800;
let gameRunning = false;
let animationId = null;
let cameraX = 0;
let cameraZoom = 1;
let score = 0;
let coinsCount = 0;
let lives = 3;
let bossWarningTimer = 0;

const playerStyle =
    typeof FIXED_PLAYER_STYLE !== 'undefined' && FIXED_PLAYER_STYLE
        ? { ...FIXED_PLAYER_STYLE }
        : {
              hatColor: '#e52521',
              overallsColor: '#049cd8',
              skinColor: '#fbd000',
              accessory: 'mustache'
          };

const player = {
    x: 60,
    y: 300,
    width: 40,
    height: 40,
    vx: 0,
    vy: 0,
    speed: 4.5,
    jumpPower: -12.5,
    grounded: false,
    facingRight: true,
    invulnerable: 0
};

window.player = player;
window.GRAVITY = GRAVITY;
// ================= PARTE 3 DE 10 =================
let platforms = [];
let coins = [];
let enemies = [];
let goalFlag = { x: 4650, y: 170, width: 14, height: 230 };

function createLevelEnemies() {
    return [
        { type: 'walker', x: 450, y: 352, minX: 250, maxX: 850 },
        {
            type: 'jumper',
            x: 920,
            y: 352,
            minX: 750,
            maxX: 1180,
            customStats: { jumpImpulse: -11.5, points: 200 }
        },
        {
            type: 'hover',
            x: 1550,
            y: 230,
            minX: 1350,
            maxX: 1950,
            customStats: { hoverSpeedX: 1.6, hoverAmplitudeY: 28, points: 250 }
        },
        {
            type: 'walker',
            x: 2200,
            y: 352,
            minX: 1900,
            maxX: 2650,
            customStats: { walkSpeed: 2.1, alertSpeedMultiplier: 1.6, fallbackColor: '#ef4444' }
        },
        { type: 'jumper', x: 3100, y: 352, minX: 2880, maxX: 3500 },
        { type: 'hover', x: 3800, y: 210, minX: 3550, maxX: 4200 }
    ];
}

function applyFallbackLevel() {
    levelWidth = 5200;
    const groundY = 400;
    const bossZoneStart = 4550;

    platforms = [];
    coins = [];
    enemies = [];

    let cursorX = 0;
    let tramo = 0;

    while (cursorX < bossZoneStart) {
        const segW = tramo === 0 ? 500 : Math.min(540 + Math.floor(Math.random() * 180), bossZoneStart - cursorX);
        const segEnd = cursorX + segW;

        platforms.push({ x: cursorX, y: groundY, width: segW, height: 50, type: 'ground' });

        if (tramo === 0) {
            platforms.push({ x: 260, y: 300, width: 128, height: 24, type: 'brick' });
            coins.push({ x: 290, y: 264, collected: false }, { x: 330, y: 264, collected: false });
        } else if (segW >= 300) {
            const tipo = Math.floor(Math.random() * 3);

            if (tipo === 0) {
                // Doble viga aleatoria
                const bx = cursorX + 60 + Math.floor(Math.random() * 60);
                const by = groundY - (95 + Math.floor(Math.random() * 20));
                platforms.push({ x: bx, y: by, width: 128, height: 24, type: 'brick' });
                coins.push({ x: bx + 24, y: by - 36, collected: false }, { x: bx + 64, y: by - 36, collected: false });

                if (bx + 250 < segEnd) {
                    platforms.push({ x: bx + 150, y: by - 72, width: 96, height: 24, type: 'brick' });
                    coins.push({ x: bx + 180, y: by - 108, collected: false });
                }
            } else if (tipo === 1) {
                // Tubería(s) aleatoria(s)
                const px = cursorX + 80 + Math.floor(Math.random() * 80);
                const ph = 58 + Math.floor(Math.random() * 26);
                platforms.push({ x: px, y: groundY - ph, width: 48, height: ph, type: 'pipe' });

                if (px + 180 < segEnd) {
                    const ph2 = ph + 16;
                    platforms.push({ x: px + 115, y: groundY - ph2, width: 48, height: ph2, type: 'pipe' });
                    coins.push({ x: px + 72, y: groundY - ph2 - 34, collected: false });
                }
            } else {
                // Escalón + viga aleatoria
                const sx = cursorX + 65;
                platforms.push({ x: sx, y: groundY - 28, width: 32, height: 28, type: 'brick' });
                platforms.push({ x: sx + 32, y: groundY - 56, width: 32, height: 56, type: 'brick' });

                if (sx + 230 < segEnd) {
                    platforms.push({ x: sx + 115, y: groundY - 105, width: 112, height: 24, type: 'brick' });
                    coins.push({ x: sx + 145, y: groundY - 140, collected: false });
                }
            }

            // Enemigo aleatorio en el tramo
            const modos = ['walker', 'jumper', 'hover'];
            const modo = modos[Math.floor(Math.random() * modos.length)];
            enemies.push({
                type: modo,
                x: Math.round(cursorX + segW * 0.5),
                y: modo === 'hover' ? 245 : 352,
                minX: cursorX + 35,
                maxX: segEnd - 35
            });
        }

        cursorX = segEnd;
        tramo++;

        // Pozo saltable entre tramos
        if (bossZoneStart - cursorX > 360) {
            cursorX += 90 + Math.floor(Math.random() * 30);
        }
    }

    // Suelo final de la arena del Jefe
    platforms.push({ x: cursorX, y: groundY, width: levelWidth - cursorX, height: 50, type: 'ground' });
    goalFlag = { x: levelWidth - 140, y: 170, width: 14, height: 230 };
}

// ================= PARTE 4 DE 10 =================
// ================= PARTE 4 DE 10 =================
function initLevel() {
    cameraX = 0;
    cameraZoom = 1;
    bossWarningTimer = 0;
    player.x = 60;
    player.y = 300;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.invulnerable = 0;

    if (typeof resetControls === 'function') {
        resetControls();
    }

    applyFallbackLevel();

    let usedGeneratedSpawn = false;
    try {
        if (typeof generateRandomWorld === 'function') {
            const generated = generateRandomWorld();
            if (generated && Array.isArray(generated.platforms) && generated.platforms.length > 0) {
                levelWidth = generated.levelWidth || 4800;
                platforms = generated.platforms;
                coins = Array.isArray(generated.coins) ? generated.coins : coins;
                enemies = (Array.isArray(generated.enemies) && generated.enemies.length > 0)
                    ? generated.enemies
                    : createLevelEnemies();
                goalFlag = generated.goalFlag || goalFlag;

                if (typeof initBoss === 'function' && generated.bossSpawn && typeof generated.bossSpawn.x === 'number') {
                    initBoss(generated.bossSpawn);
                    usedGeneratedSpawn = true;
                }
            }
        }
    } catch (err) {
        console.error('Error al generar mundo aleatorio, usando respaldo:', err);
    }

    window.enemies = enemies;
    window.platforms = platforms;
    window.levelWidth = levelWidth;
    window.cameraX = cameraX;
    window.cameraZoom = cameraZoom;

    if (!usedGeneratedSpawn && typeof initBoss === 'function') {
        const safeBossX = Math.max(800, goalFlag.x - 620);
        const groundUnderBoss = platforms.find(
            (p) => p.type === 'ground' && safeBossX >= p.x && safeBossX <= p.x + p.width
        );
        const bossGroundY = groundUnderBoss ? groundUnderBoss.y : 400;

        initBoss({
            x: safeBossX,
            minX: safeBossX - 240,
            maxX: safeBossX + 180,
            groundY: bossGroundY
        });
    }
}

function checkCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y
    );
}

function addScore(points) {
    if (isLevel2Running()) return;
    score += points;
    updateHUD();
}
window.addScore = addScore;

//============ PARTE 5 DE 10 =================
function update() {
    if (isLevel2Running() || !gameRunning || !canvas) return;

    if (player.invulnerable > 0) player.invulnerable--;
    if (bossWarningTimer > 0) bossWarningTimer--;

    const activeKeys = typeof keys !== 'undefined' ? keys : { moveX: 0, jump: false };

    player.vx = activeKeys.moveX * player.speed;
    if (activeKeys.moveX > 0.05) {
        player.facingRight = true;
    } else if (activeKeys.moveX < -0.05) {
        player.facingRight = false;
    }

    if (activeKeys.jump && player.grounded) {
        player.vy = player.jumpPower;
        player.grounded = false;
    }

    player.vy += GRAVITY;

    player.x += player.vx;
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > levelWidth) player.x = levelWidth - player.width;

    for (let plat of platforms) {
        if (checkCollision(player, plat)) {
            if (player.vx > 0) player.x = plat.x - player.width;
            if (player.vx < 0) player.x = plat.x + plat.width;
        }
    }

    player.y += player.vy;
    player.grounded = false;

    for (let plat of platforms) {
        if (checkCollision(player, plat)) {
            if (player.vy > 0) {
                player.y = plat.y - player.height;
                player.vy = 0;
                player.grounded = true;
            } else if (player.vy < 0) {
                player.y = plat.y + plat.height;
                player.vy = 0;
            }
        }
    }

    if (player.y > canvas.height) {
        loseLife();
    }
// ================= PARTE 6 DE 10 =================
    for (let coin of coins) {
        if (!coin.collected) {
            const coinRect = { x: coin.x, y: coin.y, width: 18, height: 22 };
            if (checkCollision(player, coinRect)) {
                coin.collected = true;
                coinsCount++;
                addScore(100);
            }
        }
    }

    if (typeof window.runUnifiedEnemiesStep === 'function') {
        window.runUnifiedEnemiesStep();
    }

    try {
        if (typeof updateBoss === 'function') {
            updateBoss({
                player: player,
                platforms: platforms,
                levelWidth: levelWidth,
                gravity: GRAVITY,
                checkCollision: checkCollision,
                addScore: addScore,
                onPlayerHit: loseLife
            });
        }
    } catch (err) {
        console.error('Error en updateBoss:', err);
    }

    if (checkCollision(player, goalFlag)) {
        const bossReady = typeof isBossDefeated === 'function' ? isBossDefeated() : true;
        if (bossReady) {
            addScore(1000);
            endGame(true);
        } else {
            player.x = goalFlag.x - player.width - 8;
            bossWarningTimer = 90;
        }
    }

        let targetZoom = 0.88;
    let focusX = player.x + player.width / 2;
    let inBossArena = false;

    if (typeof boss !== 'undefined' && boss.alive && player.x >= boss.minX - 260) {
        inBossArena = true;
        targetZoom = 0.80;
        const bossCenterX = boss.x + boss.width / 2;
        focusX = (focusX + bossCenterX) / 2;
    }


    cameraZoom += (targetZoom - cameraZoom) * 0.06;

    const viewWidth = canvas.width / cameraZoom;
    cameraX = inBossArena ? (focusX - viewWidth / 2) : (player.x - viewWidth / 3);

    if (cameraX < 0) cameraX = 0;
    if (cameraX > levelWidth - viewWidth) {
        cameraX = Math.max(0, levelWidth - viewWidth);
    }

    window.cameraX = cameraX;
    window.cameraZoom = cameraZoom;
    window.platforms = platforms;
    window.levelWidth = levelWidth;
}

// ================= PARTE 7 DE 10 =================
function loseLife() {
    if (isLevel2Running()) return;
    lives--;
    updateHUD();

    if (lives <= 0) {
        endGame(false);
    } else {
        player.x = 60;
        player.y = 250;
        player.vx = 0;
        player.vy = 0;
        cameraX = 0;
        cameraZoom = 1;
        window.cameraX = 0;
        window.cameraZoom = 1;
        player.invulnerable = 90;

        if (typeof boss !== 'undefined' && boss) {
            boss.arenaLocked = false;
        }
    }
}

window.loseLife = loseLife;

function updateHUD() {
    if (isLevel2Running()) return;
    if (scoreDisplay) scoreDisplay.textContent = score;
    if (coinsDisplay) coinsDisplay.textContent = coinsCount;
    if (livesDisplay) livesDisplay.textContent = lives;
}

function drawCharacter(context, x, y, width, height, facingRight, style) {
    if (!context) return;
    context.save();

    if (player.invulnerable > 0 && Math.floor(Date.now() / 100) % 2 === 0 && context === ctx) {
        context.globalAlpha = 0.5;
    }

    const customPlayerImg =
        typeof customSprites !== 'undefined' && customSprites.player && customSprites.player.img
            ? customSprites.player.img
            : null;

    if (customPlayerImg) {
        if (!facingRight) {
            context.translate(x + width, y);
            context.scale(-1, 1);
            x = 0;
            y = 0;
        }
        context.drawImage(customPlayerImg, x, y, width, height);
        context.restore();
        return;
    }

    if (!facingRight) {
        context.translate(x + width, y);
        context.scale(-1, 1);
        x = 0;
        y = 0;
    }

    context.fillStyle = '#5c2c06';
    context.fillRect(x + 2, y + height - 6, 11, 6);
    context.fillRect(x + 18, y + height - 6, 12, 6);

    context.fillStyle = style.hatColor;
    context.fillRect(x + 4, y + 20, 24, 14);

    context.fillStyle = style.overallsColor;
    context.fillRect(x + 6, y + 26, 20, 12);
    context.fillRect(x + 8, y + 20, 4, 8);
    context.fillRect(x + 20, y + 20, 4, 8);

    context.fillStyle = '#fbd000';
    context.fillRect(x + 9, y + 26, 2, 2);
    context.fillRect(x + 21, y + 26, 2, 2);

    context.fillStyle = style.skinColor;
    context.fillRect(x + 6, y + 6, 20, 14);
    context.fillRect(x + 24, y + 11, 5, 4);
    context.fillRect(x + 1, y + 27, 4, 5);
    context.fillRect(x + 27, y + 27, 4, 5);

    context.fillStyle = style.hatColor;
    context.fillRect(x + 5, y + 1, 22, 6);
    context.fillRect(x + 5, y + 5, 26, 3);

    if (style.accessory === 'glasses') {
        context.fillStyle = '#111';
        context.fillRect(x + 14, y + 9, 12, 4);
        context.fillStyle = '#4fc3f7';
        context.fillRect(x + 16, y + 10, 3, 2);
        context.fillRect(x + 22, y + 10, 3, 2);
    } else {
        context.fillStyle = '#000';
        context.fillRect(x + 19, y + 9, 3, 4);

        if (style.accessory === 'mustache') {
            context.fillStyle = '#3e1f00';
            context.fillRect(x + 18, y + 15, 10, 3);
        }
    }

    context.restore();
}
// ================= PARTE 8 DE 10 =================
function drawBackgroundLayer() {
    if (!ctx || !canvas || isLevel2Running()) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    if (typeof menuState !== 'undefined' && menuState.customBgImage) {
        ctx.drawImage(menuState.customBgImage, 0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.restore();
}


function draw() {
    if (isLevel2Running() || !ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackgroundLayer();

    ctx.save();
    ctx.translate(0, canvas.height);
    ctx.scale(cameraZoom, cameraZoom);
    ctx.translate(-cameraX, -canvas.height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 150; i < levelWidth; i += 450) {
        ctx.beginPath();
        ctx.arc(i, 80, 22, 0, Math.PI * 2);
        ctx.arc(i + 25, 75, 28, 0, Math.PI * 2);
        ctx.arc(i + 52, 82, 20, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let plat of platforms) {
        if (plat.type === 'ground') {
            ctx.fillStyle = '#c84c0c';
            ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
            ctx.fillStyle = '#43b047';
            ctx.fillRect(plat.x, plat.y, plat.width, 10);
        } else if (plat.type === 'brick') {
            ctx.fillStyle = '#b84e14';
            ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.strokeRect(plat.x, plat.y, plat.width, plat.height);
        } else if (plat.type === 'pipe') {
            ctx.fillStyle = '#00a800';
            ctx.fillRect(plat.x + 4, plat.y + 16, plat.width - 8, plat.height - 16);
            ctx.fillStyle = '#00d800';
            ctx.fillRect(plat.x, plat.y, plat.width, 18);
            ctx.strokeStyle = '#003800';
            ctx.lineWidth = 2;
            ctx.strokeRect(plat.x, plat.y, plat.width, 18);
            ctx.strokeRect(plat.x + 4, plat.y + 18, plat.width - 8, plat.height - 18);
        }
    }

    for (let coin of coins) {
        if (!coin.collected) {
            ctx.fillStyle = '#fbd000';
            ctx.beginPath();
            ctx.ellipse(coin.x + 9, coin.y + 11, 8, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#b8860b';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

  // ================= PARTE 9 DE 10 =================
    if (typeof window.drawUnifiedEnemies === 'function') {
        window.drawUnifiedEnemies(ctx, true);
    }

    if (typeof window.drawPowerups === 'function') {
        window.drawPowerups(ctx);
    }

    try {
        if (typeof drawBoss === 'function') {
            drawBoss(ctx);
        }
    } catch (err) {
        console.error('Error en drawBoss:', err);
    }

    const bossCleared = typeof isBossDefeated === 'function' ? isBossDefeated() : true;
    ctx.fillStyle = '#fff';
    ctx.fillRect(goalFlag.x, goalFlag.y, 6, goalFlag.height);
    ctx.fillStyle = '#fbd000';
    ctx.beginPath();
    ctx.arc(goalFlag.x + 3, goalFlag.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bossCleared ? '#43b047' : '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(goalFlag.x + 6, goalFlag.y + 10);
    ctx.lineTo(goalFlag.x + 56, goalFlag.y + 30);
    ctx.lineTo(goalFlag.x + 6, goalFlag.y + 50);
    ctx.closePath();
    ctx.fill();

    try {
        if (typeof drawCompanionAtGoal === 'function') {
            drawCompanionAtGoal(ctx, goalFlag.x + 28, goalFlag.y + goalFlag.height - 44, 32, 44);
        }
    } catch (err) {
        console.error('Error en drawCompanionAtGoal:', err);
    }

    const playerVisualW = 45;
    const playerVisualH = 55;
    const pDrawX = player.x - (playerVisualW - player.width) / 2;
    const pDrawY = player.y - (playerVisualH - player.height);

    drawCharacter(ctx, pDrawX, pDrawY, playerVisualW, playerVisualH, player.facingRight, playerStyle);

    ctx.restore();

    if (bossWarningTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(canvas.width / 2 - 170, 48, 340, 32);
        ctx.fillStyle = '#fbd000';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('¡Derrota al Boss antes de tomar la bandera!', canvas.width / 2, 69);
        ctx.restore();
    }
}
// ================= PARTE 10 DE 10 =================
function gameLoop() {
    if (isLevel2Running()) {
        gameRunning = false;
        animationId = null;
        return;
    }
    update();
    draw();
    if (gameRunning) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

function startGame() {
    window.isLevel2Active = false;
    window.currentGameLevel = 1;

    const wrapper = document.querySelector('.game-wrapper');
    if (wrapper) wrapper.style.transform = '';
    if (canvas) canvas.style.transform = '';
    document.body.style.transform = '';

    resizeCanvas();

    score = 0;
    coinsCount = 0;
    lives = 3;
    updateHUD();
    initLevel();

    const mainMenu = document.getElementById('main-menu-screen');
    if (mainMenu) {
        mainMenu.classList.add('hidden');
        mainMenu.style.display = 'none';
    }
    if (endScreen) {
        endScreen.classList.add('hidden');
        endScreen.style.display = '';
    }

    if (hud) {
        hud.classList.remove('hidden');
        hud.style.display = '';
        hud.style.opacity = '1';
        hud.style.visibility = 'visible';
    }
    if (touchControls) {
        touchControls.classList.remove('hidden');
        touchControls.style.display = '';
    }

    gameRunning = true;
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    gameLoop();
}

window.startGame = startGame;

function endGame(victory) {
    gameRunning = false;
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    if (typeof resetControls === 'function') {
        resetControls();
    }
    if (hud) hud.classList.add('hidden');
    if (touchControls) touchControls.classList.add('hidden');
    if (endScreen) endScreen.classList.remove('hidden');

    if (victory) {
        if (endTitle) {
            endTitle.textContent = '¡NIVEL COMPLETADO!';
            endTitle.style.color = '#43b047';
        }
        if (endMessage) {
            endMessage.textContent =
                typeof getCompanionCongratulation === 'function'
                    ? getCompanionCongratulation()
                    : '¡Has derrotado al Boss y llegado a la bandera!';
        }
    } else {
        if (endTitle) {
            endTitle.textContent = 'GAME OVER';
            endTitle.style.color = '#e52521';
        }
        if (endMessage) {
            endMessage.textContent = 'Te has quedado sin vidas.';
        }
    }
    if (finalScoreVal) finalScoreVal.textContent = score;
}

function returnToMainMenu() {
    if (isLevel2Running()) {
        if (typeof window.restoreMainMenuNormalScale === 'function') {
            window.restoreMainMenuNormalScale();
            return;
        }
    }

    if (endScreen) endScreen.classList.add('hidden');
    if (typeof showMainMenu === 'function') {
        showMainMenu();
    }
}

function initGameModule() {
    resizeCanvas();

    if (typeof setupMenu === 'function') {
        setupMenu({
            onNewGame: startGame
        });
    }

    if (typeof setupSpriteInputs === 'function') {
        setupSpriteInputs();
    }

    if (typeof setupControls === 'function') {
        setupControls({
            isGameRunning: () => gameRunning,
            onStart: startGame,
            onRestart: returnToMainMenu
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGameModule, { once: true });
} else {
    initGameModule();
}
