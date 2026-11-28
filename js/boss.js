// ==========================================
// 1. ESTADO Y CONFIGURACIÓN DEL BOSS
// ==========================================
const BOSS_ATTACK_CONFIG = {
    shotsPerVolley: 3,   // Cambiá entre 1, 2 o 3 disparos por ataque
    shootInterval: 22,   // Menor número = dispara más rápido (antes era 105)
    initialShootDelay: 18,
    spreadY: 24,         // Separación vertical entre proyectiles de la ráfaga
    angleSpread: 0.12    // Leve inclinación en radianes para abrir el abanico
};

const boss = {
    x: 6000,
    y: 328,
    width: 120,
    height: 120,
    vx: -1.75,
    vy: 0,
    minX: 5680,
    maxX: 6180,
    groundY: 400,
    hp: 12,
    maxHp: 12,
    alive: true,
    hitCooldown: 0,
    jumpTimer: 2,
    shootTimer: BOSS_ATTACK_CONFIG.initialShootDelay,
    projectiles: []
};

const bossProjectileImg = new Image();
let bossProjectileLoaded = false;

bossProjectileImg.onload = () => {
    bossProjectileLoaded = true;
};
bossProjectileImg.onerror = () => {
    bossProjectileLoaded = false;
};
bossProjectileImg.src = 'assets/informe.png';

// ==========================================
// 2. INICIALIZACIÓN Y CONSULTAS DEL BOSS
// ==========================================
function initBoss(spawnConfig) {
    const cfg = spawnConfig || {};
    const spawnX = typeof cfg.x === 'number' ? cfg.x : 6000;
    boss.x = spawnX;
    boss.y = typeof cfg.y === 'number' ? cfg.y : 328;
    boss.width = typeof cfg.width === 'number' ? cfg.width : 72;
    boss.height = typeof cfg.height === 'number' ? cfg.height : 72;
    boss.vx = -1.75;
    boss.vy = 0;
    boss.minX = typeof cfg.minX === 'number' ? cfg.minX : spawnX - 320;
    boss.maxX = typeof cfg.maxX === 'number' ? cfg.maxX : spawnX + 180;
    boss.groundY = typeof cfg.groundY === 'number' ? cfg.groundY : 400;
    boss.hp = 12;
    boss.maxHp = 12;
    boss.alive = true;
    boss.hitCooldown = 0;
    boss.jumpTimer = 2;
    boss.shootTimer = BOSS_ATTACK_CONFIG.initialShootDelay;
    boss.projectiles = [];
}

function isBossDefeated() {
    return !boss.alive;
}

function spawnBossProjectile(player) {
    const facingLeft = boss.vx < 0;
    const projWidth = 18;
    const projHeight = 14;
    const speed = 4.2;

    const dirX = facingLeft ? -1 : 1;
    const spawnX = facingLeft ? boss.x - projWidth + 4 : boss.x + boss.width - 4;
    const baseSpawnY = boss.y + boss.height * 0.45;

    let baseVy = 0;
    const dy = (player.y + player.height / 2) - (baseSpawnY + projHeight / 2);
    if (Math.abs(dy) > 25) {
        baseVy = Math.max(-1.4, Math.min(1.4, dy * 0.012));
    }

    const count = Math.max(1, Math.min(3, BOSS_ATTACK_CONFIG.shotsPerVolley || 1));
    const mid = (count - 1) / 2;

    for (let i = 0; i < count; i++) {
        const offset = i - mid;
        const baseVx = dirX * speed;
        const baseAngle = Math.atan2(baseVy, baseVx);
        const angle = baseAngle + offset * BOSS_ATTACK_CONFIG.angleSpread;

        boss.projectiles.push({
            x: spawnX,
            y: baseSpawnY + offset * BOSS_ATTACK_CONFIG.spreadY,
            width: projWidth,
            height: projHeight,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed
        });
    }
}

// ==========================================
// 3. ACTUALIZACIÓN E IA DEL BOSS
// ==========================================
function updateBoss(context) {
    const worldLimitX = typeof context.levelWidth === 'number' ? context.levelWidth : 6500;

    if (boss.alive) {
        if (boss.hitCooldown > 0) {
            boss.hitCooldown--;
        }

        boss.x += boss.vx;
        if (boss.x <= boss.minX) {
            boss.x = boss.minX;
            boss.vx = Math.abs(boss.vx);
        } else if (boss.x + boss.width >= boss.maxX) {
            boss.x = boss.maxX - boss.width;
            boss.vx = -Math.abs(boss.vx);
        }

        const playerNearBoss =
            context.player.x + context.player.width >= boss.minX - 260 &&
            context.player.x <= boss.maxX + 180;

        if (playerNearBoss && boss.y >= boss.groundY - boss.height) {
            boss.jumpTimer--;
            if (boss.jumpTimer <= 0) {
                boss.vy = -8.8;
                boss.jumpTimer = 115;
            }
        }

        if (playerNearBoss) {
            boss.shootTimer--;
            if (boss.shootTimer <= 0) {
                spawnBossProjectile(context.player);
                boss.shootTimer = BOSS_ATTACK_CONFIG.shootInterval;
            }
        }

        boss.vy += context.gravity;
        boss.y += boss.vy;

        if (boss.y + boss.height >= boss.groundY) {
            boss.y = boss.groundY - boss.height;
            boss.vy = 0;
        }

        if (context.checkCollision(context.player, boss)) {
            const isStomping =
                context.player.vy > 0 &&
                (context.player.y + context.player.height - context.player.vy) <= boss.y + 22;

            if (isStomping && boss.hitCooldown === 0) {
                boss.hp--;
                boss.hitCooldown = 35;
                context.player.vy = -10.8;
                context.addScore(250);

                if (boss.hp <= 0) {
                    boss.alive = false;
                    boss.projectiles = [];
                    context.addScore(500);
                }
            } else if (boss.hitCooldown === 0 && context.player.invulnerable === 0) {
                context.onPlayerHit();
            }
        }
    }

    for (let i = boss.projectiles.length - 1; i >= 0; i--) {
        const proj = boss.projectiles[i];
        proj.x += proj.vx;
        proj.y += proj.vy;

        let removeProj =
            proj.x + proj.width < 0 ||
            proj.x > worldLimitX ||
            proj.y < 0 ||
            proj.y + proj.height >= boss.groundY;

        if (!removeProj && Array.isArray(context.platforms)) {
            for (const plat of context.platforms) {
                if (plat.type !== 'ground' && context.checkCollision(proj, plat)) {
                    removeProj = true;
                    break;
                }
            }
        }

        if (!removeProj && context.checkCollision(context.player, proj)) {
            const stompingProj =
                context.player.vy > 0 &&
                (context.player.y + context.player.height - context.player.vy) <= proj.y + 8;

            if (stompingProj) {
                removeProj = true;
                context.player.vy = -7.5;
                context.addScore(50);
            } else if (context.player.invulnerable === 0) {
                removeProj = true;
                context.onPlayerHit();
            }
        }

        if (removeProj) {
            boss.projectiles.splice(i, 1);
        }
    }
}

// ==========================================
// 4. DIBUJO DEL BOSS, PROYECTILES Y BARRA DE VIDA
// ==========================================
function drawBoss(ctx) {
    const canUseProjImg =
        bossProjectileLoaded &&
        bossProjectileImg.complete &&
        bossProjectileImg.naturalWidth > 0;

    for (const proj of boss.projectiles) {
        ctx.save();
        if (canUseProjImg) {
            if (proj.vx < 0) {
                ctx.translate(proj.x + proj.width, proj.y);
                ctx.scale(-1, 1);
                ctx.drawImage(bossProjectileImg, 0, 0, proj.width, proj.height);
            } else {
                ctx.drawImage(bossProjectileImg, proj.x, proj.y, proj.width, proj.height);
            }
        } else {
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(
                proj.x + proj.width / 2,
                proj.y + proj.height / 2,
                proj.width / 2,
                proj.height / 2,
                0,
                0,
                Math.PI * 2
            );
            ctx.fill();

            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(
                proj.x + proj.width / 2,
                proj.y + proj.height / 2,
                Math.min(proj.width, proj.height) * 0.28,
                0,
                Math.PI * 2
            );
            ctx.fill();

            ctx.strokeStyle = '#7c2d12';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        ctx.restore();
    }

    if (!boss.alive) return;

    ctx.save();

    if (boss.hitCooldown > 0 && Math.floor(Date.now() / 70) % 2 === 0) {
        ctx.globalAlpha = 0.55;
    }

    const customBossImg =
        typeof customSprites !== 'undefined' && customSprites.boss ? customSprites.boss.img : null;

    if (customBossImg) {
        ctx.save();
        if (boss.vx > 0) {
            ctx.translate(boss.x + boss.width, boss.y);
            ctx.scale(-1, 1);
            ctx.drawImage(customBossImg, 0, 0, boss.width, boss.height);
        } else {
            ctx.drawImage(customBossImg, boss.x, boss.y, boss.width, boss.height);
        }
        ctx.restore();
    } else {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(boss.x + 8, boss.y + boss.height - 13, 18, 13);
        ctx.fillRect(boss.x + boss.width - 26, boss.y + boss.height - 13, 18, 13);

        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(
            boss.x + boss.width / 2,
            boss.y + boss.height / 2 + 4,
            32,
            26,
            0,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#052e16';
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        for (let i = 0; i < 3; i++) {
            const sx = boss.x + 18 + i * 18;
            const sy = boss.y + 18;
            ctx.beginPath();
            ctx.moveTo(sx - 5, sy + 7);
            ctx.lineTo(sx, sy - 5);
            ctx.lineTo(sx + 5, sy + 7);
            ctx.closePath();
            ctx.fill();
        }

        const facingLeft = boss.vx < 0;
        const headX = facingLeft ? boss.x + 2 : boss.x + boss.width - 28;
        const headY = boss.y + 10;

        ctx.fillStyle = '#4ade80';
        ctx.fillRect(headX, headY, 26, 22);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(headX, headY, 26, 22);

        ctx.fillStyle = '#fbd000';
        ctx.fillRect(headX + 3, headY - 9, 20, 9);

        ctx.fillStyle = '#fff';
        ctx.fillRect(facingLeft ? headX + 4 : headX + 14, headY + 5, 8, 7);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(facingLeft ? headX + 5 : headX + 16, headY + 7, 4, 4);
    }

    const barWidth = 76;
    const barHeight = 9;
    const barX = boss.x + boss.width / 2 - barWidth / 2;
    const barY = boss.y - 22;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    const hpRatio = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = hpRatio > 0.4 ? '#ef4444' : '#f97316';
    ctx.fillRect(barX + 1, barY + 1, (barWidth - 2) * hpRatio, barHeight - 2);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.restore();
}
