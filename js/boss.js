// ================= PARTE 1 DE 4 =================
const BOSS_CONFIG = {
    defaultWidth: 76,
    defaultHeight: 76,
    maxHp: 3,
    baseSpeed: 1.85,
    enrageSpeedMultiplier: 1.35, // Acelera cuando tiene <= 50% de vida (4 HP)
    evadeSpeedMultiplier: 2.5,   // Velocidad de escape justo después de recibir un golpe
    dashSpeedMultiplier: 3.1,    // Velocidad de embestida en Modo Furia
    jumpForce: -9.2,
    jumpInterval: 115,
    hitInvulnerability: 42,
    evadeDuration: 28,
    pointsPerHit: 250,
    pointsOnDefeat: 1500,
    attack: {
        shootIntervalPhase1: 88, // 8 a 6 HP (1 disparo)
        shootIntervalPhase2: 72, // 5 HP (2 disparos)
        enrageShootInterval: 50, // 4 a 1 HP (3 disparos)
        telegraphFrames: 18,     // Fotogramas de aviso antes de disparar
        initialDelay: 35,
        projectileSpeed: 4.5,
        projWidth: 20,
        projHeight: 15,
        spreadY: 22,
        angleSpread: 0.12
    },
    dash: {
        cooldown: 190,
        chargeFrames: 28,        // Aviso antes de embestir
        durationFrames: 32
    }
};

const boss = {
    x: 700,
    y: 324,
    width: BOSS_CONFIG.defaultWidth,
    height: BOSS_CONFIG.defaultHeight,
    vx: -BOSS_CONFIG.baseSpeed,
    vy: 0,
    facingLeft: true,
    minX: 5680,
    maxX: 6180,
    groundY: 400,
    hp: BOSS_CONFIG.maxHp,
    maxHp: BOSS_CONFIG.maxHp,
    alive: true,
    enraged: false,
    hitCooldown: 0,
    evadeTimer: 0,
    jumpTimer: 25,
    shootTimer: BOSS_CONFIG.attack.initialDelay,
    isTelegraphingShot: false,
    dashState: 'idle', // 'idle' | 'charging' | 'dashing'
    dashTimer: BOSS_CONFIG.dash.cooldown,
    dashDir: -1,
    projectiles: []
};

const bossProjectileImg = new Image();
let bossProjectileLoaded = false;
bossProjectileImg.onload = () => {
    bossProjectileLoaded = bossProjectileImg.naturalWidth > 0;
};
bossProjectileImg.onerror = () => {
    bossProjectileLoaded = false;
};
bossProjectileImg.src = 'assets/informe.png';

function initBoss(spawnConfig = {}) {
    const spawnX = typeof spawnConfig.x === 'number' ? spawnConfig.x : 6000;
    boss.width = typeof spawnConfig.width === 'number' ? spawnConfig.width : BOSS_CONFIG.defaultWidth;
    boss.height = typeof spawnConfig.height === 'number' ? spawnConfig.height : BOSS_CONFIG.defaultHeight;
    boss.groundY = typeof spawnConfig.groundY === 'number' ? spawnConfig.groundY : 400;
    boss.x = spawnX;
    boss.y = typeof spawnConfig.y === 'number' ? spawnConfig.y : boss.groundY - boss.height;
    boss.minX = typeof spawnConfig.minX === 'number' ? spawnConfig.minX : spawnX - 320;
    boss.maxX = typeof spawnConfig.maxX === 'number' ? spawnConfig.maxX : spawnX + 180;

    boss.vx = -BOSS_CONFIG.baseSpeed;
    boss.vy = 0;
    boss.facingLeft = true;
    boss.hp = BOSS_CONFIG.maxHp;
    boss.maxHp = BOSS_CONFIG.maxHp;
    boss.alive = true;
    boss.enraged = false;
    boss.hitCooldown = 0;
    boss.evadeTimer = 0;
    boss.jumpTimer = 25;
    boss.shootTimer = BOSS_CONFIG.attack.initialDelay;
    boss.isTelegraphingShot = false;
    boss.dashState = 'idle';
    boss.dashTimer = BOSS_CONFIG.dash.cooldown;
    boss.dashDir = -1;
    boss.projectiles.length = 0;
}

function isBossDefeated() {
    return !boss.alive;
}
// ================= PARTE 2 DE 4 =================
function getBossPhaseStats() {
    if (boss.hp <= 4) {
        return {
            shots: 3,
            speedMult: BOSS_CONFIG.enrageSpeedMultiplier,
            shootInterval: BOSS_CONFIG.attack.enrageShootInterval
        };
    }
    if (boss.hp === 5) {
        return {
            shots: 2,
            speedMult: 1.15,
            shootInterval: BOSS_CONFIG.attack.shootIntervalPhase2
        };
    }
    return {
        shots: 1,
        speedMult: 1.0,
        shootInterval: BOSS_CONFIG.attack.shootIntervalPhase1
    };
}

function spawnBossProjectile(player, shotsCount) {
    const atk = BOSS_CONFIG.attack;
    const dirX = boss.facingLeft ? -1 : 1;
    const spawnX = boss.facingLeft ? boss.x - atk.projWidth + 4 : boss.x + boss.width - 4;
    const baseSpawnY = boss.y + boss.height * 0.45;

    let baseVy = 0;
    const dy = (player.y + player.height * 0.5) - (baseSpawnY + atk.projHeight * 0.5);
    if (Math.abs(dy) > 25) {
        baseVy = Math.max(-1.5, Math.min(1.5, dy * 0.012));
    }

    const count = Math.max(1, Math.min(3, shotsCount));
    const mid = (count - 1) * 0.5;
    const baseAngle = Math.atan2(baseVy, dirX * atk.projectileSpeed);

    for (let i = 0; i < count; i++) {
        const offset = i - mid;
        const angle = baseAngle + offset * atk.angleSpread;

        boss.projectiles.push({
            x: spawnX,
            y: baseSpawnY + offset * atk.spreadY,
            width: atk.projWidth,
            height: atk.projHeight,
            vx: Math.cos(angle) * atk.projectileSpeed,
            vy: Math.sin(angle) * atk.projectileSpeed
        });
    }
}

function updateBoss(context) {
    const { player, platforms, gravity, checkCollision, addScore, onPlayerHit } = context;
    const worldLimitX = typeof context.levelWidth === 'number' ? context.levelWidth : 6500;

    if (boss.alive) {
        if (boss.hitCooldown > 0) boss.hitCooldown--;
        if (boss.evadeTimer > 0) boss.evadeTimer--;

        // Activar Modo Furia al 50% de vida (<= 4 HP)
        boss.enraged = boss.hp <= boss.maxHp * 0.5;
        const phase = getBossPhaseStats();
        const currentSpeed = BOSS_CONFIG.baseSpeed * phase.speedMult;

        const playerNearBoss =
            player.x + player.width >= boss.minX - 280 &&
            player.x <= boss.maxX + 200;

        const playerCenter = player.x + player.width * 0.5;
        const bossCenter = boss.x + boss.width * 0.5;
        const onGround = boss.y >= boss.groundY - boss.height;

        // 1. Movimiento y estados (Escape -> Embestida -> Patrulla)
        if (boss.evadeTimer > 0) {
            const evadeSpeed = BOSS_CONFIG.baseSpeed * BOSS_CONFIG.evadeSpeedMultiplier;
            const moveSign = boss.vx >= 0 ? 1 : -1;
            boss.vx = moveSign * evadeSpeed;
            boss.x += boss.vx;
            boss.facingLeft = boss.vx < 0;
        } else if (boss.dashState === 'charging') {
            boss.vx = 0;
            boss.facingLeft = playerCenter < bossCenter;
            boss.dashDir = boss.facingLeft ? -1 : 1;
            boss.dashTimer--;

            if (boss.dashTimer <= 0) {
                boss.dashState = 'dashing';
                boss.dashTimer = BOSS_CONFIG.dash.durationFrames;
            }
        } else if (boss.dashState === 'dashing') {
            const dashSpeed = BOSS_CONFIG.baseSpeed * BOSS_CONFIG.dashSpeedMultiplier;
            boss.vx = boss.dashDir * dashSpeed;
            boss.x += boss.vx;
            boss.facingLeft = boss.dashDir < 0;
            boss.dashTimer--;

            if (boss.dashTimer <= 0 || boss.x <= boss.minX || boss.x + boss.width >= boss.maxX) {
                boss.dashState = 'idle';
                boss.dashTimer = BOSS_CONFIG.dash.cooldown;
                boss.vx = boss.dashDir * currentSpeed;
            }
        } else {
            const telegraphSlowdown = boss.isTelegraphingShot ? 0.15 : 1;
            const moveSign = boss.vx >= 0 ? 1 : -1;
            boss.vx = moveSign * currentSpeed * telegraphSlowdown;
            boss.x += boss.vx;

            if (playerNearBoss) {
                boss.facingLeft = playerCenter < bossCenter;
            } else {
                boss.facingLeft = boss.vx < 0;
            }

            if (boss.enraged && playerNearBoss && onGround && !boss.isTelegraphingShot) {
                boss.dashTimer--;
                if (boss.dashTimer <= 0) {
                    boss.dashState = 'charging';
                    boss.dashTimer = BOSS_CONFIG.dash.chargeFrames;
                }
            }
        }
// ================= PARTE 3 DE 4 =================
        // Límites de patrulla
        if (boss.x <= boss.minX) {
            boss.x = boss.minX;
            boss.vx = Math.abs(boss.vx) || currentSpeed;
        } else if (boss.x + boss.width >= boss.maxX) {
            boss.x = boss.maxX - boss.width;
            boss.vx = -(Math.abs(boss.vx) || currentSpeed);
        }

        // 2. Salto táctico
        if (playerNearBoss && onGround && boss.dashState === 'idle' && boss.evadeTimer === 0) {
            boss.jumpTimer--;
            if (boss.jumpTimer <= 0) {
                boss.vy = BOSS_CONFIG.jumpForce;
                boss.jumpTimer = boss.enraged
                    ? Math.round(BOSS_CONFIG.jumpInterval * 0.78)
                    : BOSS_CONFIG.jumpInterval;
            }
        }

        // 3. Ataque de proyectiles con aviso previo
        if (playerNearBoss && boss.dashState === 'idle' && boss.evadeTimer === 0) {
            boss.shootTimer--;
            boss.isTelegraphingShot = boss.shootTimer <= BOSS_CONFIG.attack.telegraphFrames && boss.shootTimer > 0;

            if (boss.shootTimer <= 0) {
                boss.isTelegraphingShot = false;
                spawnBossProjectile(player, phase.shots);
                boss.shootTimer = phase.shootInterval;
            }
        } else {
            boss.isTelegraphingShot = false;
        }

        // 4. Gravedad y suelo
        boss.vy += gravity;
        boss.y += boss.vy;
        if (boss.y + boss.height >= boss.groundY) {
            boss.y = boss.groundY - boss.height;
            boss.vy = 0;
        }

        // 5. Combate cuerpo a cuerpo con el jugador
        if (checkCollision(player, boss)) {
            const isStomping =
                player.vy > 0 &&
                (player.y + player.height - player.vy) <= boss.y + boss.height * 0.32;

            if (isStomping && boss.hitCooldown === 0) {
                boss.hp--;
                boss.hitCooldown = BOSS_CONFIG.hitInvulnerability;
                boss.evadeTimer = BOSS_CONFIG.evadeDuration;
                boss.dashState = 'idle';
                boss.dashTimer = BOSS_CONFIG.dash.cooldown;
                boss.isTelegraphingShot = false;

                // Huye hacia el lado opuesto al jugador para evitar rebotes infinitos
                const runRight = playerCenter < bossCenter;
                boss.vx = (runRight ? 1 : -1) * BOSS_CONFIG.baseSpeed * BOSS_CONFIG.evadeSpeedMultiplier;

                player.vy = -10.8;
                addScore(BOSS_CONFIG.pointsPerHit);

                if (boss.hp <= 0) {
                    boss.alive = false;
                    boss.projectiles.length = 0;
                    addScore(BOSS_CONFIG.pointsOnDefeat);
                }
            } else if (boss.hitCooldown === 0 && player.invulnerable === 0) {
                onPlayerHit();
            }
        }
    }

    // Actualización y colisiones de proyectiles
    const hasPlatforms = Array.isArray(platforms) && platforms.length > 0;
    for (let i = boss.projectiles.length - 1; i >= 0; i--) {
        const proj = boss.projectiles[i];
        proj.x += proj.vx;
        proj.y += proj.vy;

        let removeProj =
            proj.x + proj.width < 0 ||
            proj.x > worldLimitX ||
            proj.y < 0 ||
            proj.y + proj.height >= boss.groundY;

        if (!removeProj && hasPlatforms) {
            for (let j = 0; j < platforms.length; j++) {
                const plat = platforms[j];
                if (plat.type !== 'ground' && checkCollision(proj, plat)) {
                    removeProj = true;
                    break;
                }
            }
        }

        if (!removeProj && checkCollision(player, proj)) {
            const stompingProj =
                player.vy > 0 &&
                (player.y + player.height - player.vy) <= proj.y + 8;

            if (stompingProj) {
                removeProj = true;
                player.vy = -7.5;
                addScore(50);
            } else if (player.invulnerable === 0) {
                removeProj = true;
                onPlayerHit();
            }
        }

        if (removeProj) {
            boss.projectiles.splice(i, 1);
        }
    }
}
// ================= PARTE 4 DE 4 =================
function drawBoss(ctx) {
    // Dibujar proyectiles
    for (let i = 0; i < boss.projectiles.length; i++) {
        const proj = boss.projectiles[i];
        ctx.save();
        if (bossProjectileLoaded) {
            if (proj.vx < 0) {
                ctx.translate(proj.x + proj.width, proj.y);
                ctx.scale(-1, 1);
                ctx.drawImage(bossProjectileImg, 0, 0, proj.width, proj.height);
            } else {
                ctx.drawImage(bossProjectileImg, proj.x, proj.y, proj.width, proj.height);
            }
        } else {
            const cx = proj.x + proj.width * 0.5;
            const cy = proj.y + proj.height * 0.5;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(cx, cy, proj.width * 0.5, proj.height * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(cx, cy, Math.min(proj.width, proj.height) * 0.28, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#7c2d12';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        ctx.restore();
    }

    if (!boss.alive) return;

    ctx.save();
    if (boss.hitCooldown > 0 && Math.floor(Date.now() / 65) % 2 === 0) {
        ctx.globalAlpha = 0.55;
    }

    // Aura de aviso cuando carga embestida o está embistiendo
    if (boss.dashState === 'charging' || boss.dashState === 'dashing') {
        ctx.save();
        ctx.fillStyle = boss.dashState === 'charging'
            ? 'rgba(239, 68, 68, 0.32)'
            : 'rgba(249, 115, 22, 0.42)';
        ctx.beginPath();
        ctx.ellipse(
            boss.x + boss.width * 0.5,
            boss.y + boss.height * 0.55,
            boss.width * 0.62,
            boss.height * 0.52,
            0, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
    }

    const customBossImg =
        typeof customSprites !== 'undefined' && customSprites.boss ? customSprites.boss.img : null;

    if (customBossImg) {
        ctx.save();
        if (!boss.facingLeft) {
            ctx.translate(boss.x + boss.width, boss.y);
            ctx.scale(-1, 1);
            ctx.drawImage(customBossImg, 0, 0, boss.width, boss.height);
        } else {
            ctx.drawImage(customBossImg, boss.x, boss.y, boss.width, boss.height);
        }
        ctx.restore();
    } else {
        const w = boss.width;
        const h = boss.height;

        // Patas
        ctx.fillStyle = '#eab308';
        ctx.fillRect(boss.x + w * 0.12, boss.y + h * 0.82, w * 0.24, h * 0.18);
        ctx.fillRect(boss.x + w * 0.64, boss.y + h * 0.82, w * 0.24, h * 0.18);

        // Caparazón / cuerpo
        ctx.fillStyle = boss.enraged ? '#b91c1c' : '#15803d';
        ctx.beginPath();
        ctx.ellipse(boss.x + w * 0.5, boss.y + h * 0.55, w * 0.44, h * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = boss.enraged ? '#450a0a' : '#052e16';
        ctx.stroke();

        // Púas dorsales
        ctx.fillStyle = '#f8fafc';
        for (let i = 0; i < 3; i++) {
            const sx = boss.x + w * (0.26 + i * 0.24);
            const sy = boss.y + h * 0.24;
            ctx.beginPath();
            ctx.moveTo(sx - 5, sy + 7);
            ctx.lineTo(sx, sy - 5);
            ctx.lineTo(sx + 5, sy + 7);
            ctx.closePath();
            ctx.fill();
        }

        // Cabeza y corona
        const headW = w * 0.36;
        const headH = h * 0.3;
        const headX = boss.facingLeft ? boss.x + 2 : boss.x + w - headW - 2;
        const headY = boss.y + h * 0.14;

        ctx.fillStyle = '#4ade80';
        ctx.fillRect(headX, headY, headW, headH);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(headX, headY, headW, headH);

        ctx.fillStyle = '#fbd000';
        ctx.fillRect(headX + 3, headY - 9, headW - 6, 9);

        // Ojos
        const eyeX = boss.facingLeft ? headX + 4 : headX + headW - 12;
        ctx.fillStyle = '#fff';
        ctx.fillRect(eyeX, headY + 5, 8, 7);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(boss.facingLeft ? headX + 1 : headX + 3, headY + 7, 4, 4);
    }

    // Aviso visual antes de disparar
    if (boss.isTelegraphingShot) {
        const chargeX = boss.facingLeft ? boss.x - 6 : boss.x + boss.width + 6;
        const chargeY = boss.y + boss.height * 0.45;
        const pulse = 5 + Math.sin(Date.now() * 0.04) * 3;

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(chargeX, chargeY, pulse + 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(chargeX, chargeY, pulse * 0.6, 0, Math.PI * 2);
        ctx.fill();
    }

    // Signo de exclamación al cargar embestida
    if (boss.dashState === 'charging') {
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 3;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        const warnX = boss.x + boss.width * 0.5;
        const warnY = boss.y - 30;
        ctx.strokeText('!', warnX, warnY);
        ctx.fillText('!', warnX, warnY);
    }

    // Barra de vida flotante segmentada en 8 golpes
    const barWidth = Math.max(88, boss.width + 12);
    const barHeight = 10;
    const barX = boss.x + boss.width * 0.5 - barWidth * 0.5;
    const barY = boss.y - 22;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    const innerW = barWidth - 2;
    const hpRatio = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = boss.enraged ? '#f97316' : '#ef4444';
    ctx.fillRect(barX + 1, barY + 1, innerW * hpRatio, barHeight - 2);

    // Divisiones de cada golpe (8 segmentos)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    for (let s = 1; s < boss.maxHp; s++) {
        const divX = barX + 1 + (innerW / boss.maxHp) * s;
        ctx.fillRect(divX, barY + 1, 1, barHeight - 2);
    }

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.restore();
}
