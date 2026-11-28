// ==========================================
// 1. REFERENCIAS AL DOM Y CONTEXTOS
// ==========================================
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
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const targetHeight = 450;
    const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
    canvas.height = targetHeight;
    canvas.width = Math.max(480, Math.round(targetHeight * aspect));
}

window.addEventListener('resize', resizeCanvas);

// ==========================================
// 2. CONFIGURACIÓN Y ESTADO DEL JUEGO
// ==========================================
const GRAVITY = 0.6;

let levelWidth = 4800;
let gameRunning = false;
let animationId = null;
let cameraX = 0;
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

// ==========================================
// 3. DISEÑO / GENERACIÓN DEL NIVEL
// ==========================================
let platforms = [];
let coins = [];
let enemies = [];
let goalFlag = { x: 4650, y: 170, width: 14, height: 230 };

function applyFallbackLevel() {
    levelWidth = 4800;
    platforms = [
        { x: 0, y: 400, width: 1200, height: 50, type: 'ground' },
        { x: 1320, y: 400, width: 1400, height: 50, type: 'ground' },
        { x: 2840, y: 400, width: 1960, height: 50, type: 'ground' },
        { x: 320, y: 290, width: 120, height: 24, type: 'brick' },
        { x: 560, y: 230, width: 140, height: 24, type: 'brick' },
        { x: 1050, y: 330, width: 50, height: 70, type: 'pipe' }
    ];
    coins = [
        { x: 350, y: 250, collected: false },
        { x: 390, y: 250, collected: false },
        { x: 600, y: 190, collected: false },
        { x: 640, y: 190, collected: false }
    ];
    enemies = [
        { x: 460, y: 368, width: 32, height: 32, vx: -1.5, minX: 300, maxX: 800, alive: true },
        { x: 1450, y: 368, width: 32, height: 32, vx: -1.8, minX: 1340, maxX: 1850, alive: true }
    ];
    goalFlag = { x: 4650, y: 170, width: 14, height: 230 };
}

function initLevel() {
    cameraX = 0;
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
                enemies = Array.isArray(generated.enemies) ? generated.enemies : enemies;
                goalFlag = generated.goalFlag || goalFlag;

                if (typeof initBoss === 'function') {
                    initBoss(generated.bossSpawn);
                    usedGeneratedSpawn = true;
                }
            }
        }
    } catch (err) {
        console.error('Error al generar mundo aleatorio, usando respaldo:', err);
    }

    if (!usedGeneratedSpawn) {
        try {
            if (typeof initBoss === 'function') {
                initBoss();
            }
        } catch (err) {
            console.error('Error al inicializar Boss:', err);
        }
    }
}

// ==========================================
// 4. DIBUJO DEL PERSONAJE DEFINIDO
// ==========================================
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

// ==========================================
// 5. FÍSICAS Y COLISIONES
// ==========================================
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

    for (let enemy of enemies) {
        if (!enemy.alive) continue;

        enemy.x += enemy.vx;
        if (enemy.x <= enemy.minX || enemy.x + enemy.width >= enemy.maxX) {
            enemy.vx *= -1;
        }

        if (checkCollision(player, enemy)) {
            const isStomping =
                player.vy > 0 && (player.y + player.height - player.vy) <= enemy.y + 12;

            if (isStomping) {
                enemy.alive = false;
                player.vy = -8;
                addScore(200);
            } else if (player.invulnerable === 0) {
                loseLife();
            }
        }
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

    cameraX = player.x - canvas.width / 3;
    if (cameraX < 0) cameraX = 0;
    if (cameraX > levelWidth - canvas.width) {
        cameraX = Math.max(0, levelWidth - canvas.width);
    }
}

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
        player.invulnerable = 90;
    }
}

function updateHUD() {
    if (isLevel2Running()) return;
    if (scoreDisplay) scoreDisplay.textContent = score;
    if (coinsDisplay) coinsDisplay.textContent = coinsCount;
    if (livesDisplay) livesDisplay.textContent = lives;
}

// ==========================================
// 6. RENDERIZADO DEL MUNDO
// ==========================================
function drawBackgroundLayer() {
    if (!ctx || !canvas || isLevel2Running()) return;
    if (typeof menuState !== 'undefined' && menuState.customBgImage) {
        ctx.drawImage(menuState.customBgImage, 0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

function draw() {
    if (isLevel2Running() || !ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackgroundLayer();

    ctx.save();
    ctx.translate(-cameraX, 0);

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

    const customEnemyImg =
        typeof customSprites !== 'undefined' && customSprites.enemy && customSprites.enemy.img
            ? customSprites.enemy.img
            : null;

    const enemyVisualW = 38;
    const enemyVisualH = 38;

    for (let enemy of enemies) {
        if (!enemy.alive) continue;

        const eDrawX = enemy.x - (enemyVisualW - enemy.width) / 2;
        const eDrawY = enemy.y - (enemyVisualH - enemy.height);

        if (customEnemyImg) {
            ctx.save();
            if (enemy.vx > 0) {
                ctx.translate(eDrawX + enemyVisualW, eDrawY);
                ctx.scale(-1, 1);
                ctx.drawImage(customEnemyImg, 0, 0, enemyVisualW, enemyVisualH);
            } else {
                ctx.drawImage(customEnemyImg, eDrawX, eDrawY, enemyVisualW, enemyVisualH);
            }
            ctx.restore();
        } else {
            ctx.fillStyle = '#8b4513';
            ctx.beginPath();
            ctx.arc(enemy.x + 16, enemy.y + 16, 16, Math.PI, 0);
            ctx.lineTo(enemy.x + 32, enemy.y + 24);
            ctx.lineTo(enemy.x, enemy.y + 24);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#f5deb3';
            ctx.fillRect(enemy.x + 8, enemy.y + 24, 16, 8);

            ctx.fillStyle = '#fff';
            ctx.fillRect(enemy.x + 7, enemy.y + 12, 5, 7);
            ctx.fillRect(enemy.x + 20, enemy.y + 12, 5, 7);
            ctx.fillStyle = '#000';
            ctx.fillRect(enemy.x + 9, enemy.y + 14, 2, 4);
            ctx.fillRect(enemy.x + 21, enemy.y + 14, 2, 4);
        }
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

    const playerVisualW = 38;
    const playerVisualH = 38;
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

// ==========================================
// 7. CONTROL DE FLUJO Y CONEXIÓN DE MÓDULOS
// ==========================================
function startGame() {
    window.isLevel2Active = false;
    window.currentGameLevel = 1;

    score = 0;
    coinsCount = 0;
    lives = 3;
    updateHUD();
    initLevel();

    if (endScreen) endScreen.classList.add('hidden');
    if (hud) hud.classList.remove('hidden');
    if (touchControls) touchControls.classList.remove('hidden');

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
