// ================= INICIO DE BOSS.JS — PARTE 1 DE 10 =================
const BOSS_CONFIG = {
    defaultWidth: 76,
    defaultHeight: 96,
    maxHp: 6,
    shieldHp: 4,
    baseSpeed: 1.55,
    enrageSpeedMultiplier: 1.32,
    dashSpeedMultiplier: 6.0,    // Dash ultra rápido (~9.3 px/frame, el doble que el jugador)
    jumpForce: -8.8,
    jumpInterval: 130,
    playerBounceForce: -11.2,
    stompThresholdRatio: 0.45,
    hitInvulnerability: 50,
    teleportFlashFrames: 18,
    shieldBreakStunFrames: 65,
    aggroMarginLeft: 280,
    aggroMarginRight: 220,
    points: {
        shieldHit: 150,
        bodyHit: 300,
        cloneStomp: 75,
        projectileStomp: 50,
        defeat: 2000
    },
    attack: {
        shootIntervalPhase1: 115,
        shootIntervalPhase2: 95,
        enrageShootInterval: 78,
        telegraphFrames: 22,
        initialDelay: 45,
        projectileSpeed: 3.6,
        projWidth: 20,
        projHeight: 15,
        spreadY: 24,
        angleSpread: 0.11
    },
    bombRain: {
        cooldown: 185,            // Lluvia de bombas más frecuente
        enrageCooldown: 140,
        warningFrames: 24,        // Aviso mucho más rápido (antes 38)
        countPhase1: 4,
        countEnrage: 6,
        fallSpeed: 6.8,           // Caída rápida (antes 4.3)
        bombWidth: 22,
        bombHeight: 22,
        explosionRadius: 42,
        explosionFrames: 16
    },
    dash: {
        cooldown: 210,
        chargeFrames: 26,         // Carga más rápida
        durationFrames: 36        // Recorre gran parte de la arena en un instante
    },
    clone: {
        duration: 320,
        initialShootDelay: 55,
        shootInterval: 100
    }
};

const bossAssets = {
    body: { img: new Image(), loaded: false },
    projectile: { img: new Image(), loaded: false }
};

bossAssets.body.img.onload = () => { bossAssets.body.loaded = bossAssets.body.img.naturalWidth > 0; };
bossAssets.body.img.src = 'assets/flaco.png';

bossAssets.projectile.img.onload = () => { bossAssets.projectile.loaded = bossAssets.projectile.img.naturalWidth > 0; };
bossAssets.projectile.img.src = 'assets/informe.png';

function getActiveSprite(key) {
    if (typeof customSprites !== 'undefined' && customSprites[key]?.img) {
        return customSprites[key].img;
    }
    return bossAssets[key]?.loaded ? bossAssets[key].img : null;
}


// ================= PARTE 2 DE 10 =================
const boss = {
    x: 9000,
    y: 304,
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
    shieldHp: BOSS_CONFIG.shieldHp,
    maxShieldHp: BOSS_CONFIG.shieldHp,
    alive: true,
    enraged: false,

    animTick: 0,
    hitCooldown: 0,
    stunTimer: 0,
    shieldBreakWave: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    teleportFlashTimer: 0,
    teleportFromX: 6000,
    teleportFromY: 304,

    clone: null,
    jumpTimer: 25,
    shootTimer: BOSS_CONFIG.attack.initialDelay,
    isTelegraphingShot: false,
    bombTimer: 120,
    dashState: 'idle',
    dashTimer: BOSS_CONFIG.dash.cooldown,
    dashDir: -1,

    bombWarnings: [],
    bombs: [],
    explosions: [],
    projectiles: [],
    particles: []
};

function initBoss(spawnConfig = {}) {
    const spawnX = typeof spawnConfig.x === 'number' ? spawnConfig.x : 6000;
    boss.width = typeof spawnConfig.width === 'number' ? spawnConfig.width : BOSS_CONFIG.defaultWidth;
    boss.height = typeof spawnConfig.height === 'number' ? spawnConfig.height : BOSS_CONFIG.defaultHeight;
    boss.groundY = typeof spawnConfig.groundY === 'number' ? spawnConfig.groundY : 400;
    boss.x = spawnX;
    boss.y = typeof spawnConfig.y === 'number' ? spawnConfig.y : boss.groundY - boss.height;

    const baseMinX = typeof spawnConfig.minX === 'number' ? spawnConfig.minX : spawnX - 320;
    const baseMaxX = typeof spawnConfig.maxX === 'number' ? spawnConfig.maxX : spawnX + 180;
    boss.minX = Math.max(120, baseMinX - 150);
    boss.maxX = baseMaxX + 30;

    boss.vx = -BOSS_CONFIG.baseSpeed;
    boss.vy = 0;
    boss.facingLeft = true;
    boss.hp = BOSS_CONFIG.maxHp;
    boss.maxHp = BOSS_CONFIG.maxHp;
    boss.shieldHp = BOSS_CONFIG.shieldHp;
    boss.maxShieldHp = BOSS_CONFIG.shieldHp;
    boss.alive = true;
    boss.enraged = false;

    boss.animTick = 0;
    boss.hitCooldown = 0;
    boss.stunTimer = 0;
    boss.shieldBreakWave = 0;
    boss.shakeTimer = 0;
    boss.shakeIntensity = 0;
    boss.teleportFlashTimer = 0;
    boss.teleportFromX = boss.x;
    boss.teleportFromY = boss.y;

    boss.clone = null;
    boss.jumpTimer = 25;
    boss.shootTimer = BOSS_CONFIG.attack.initialDelay;
    boss.isTelegraphingShot = false;
    boss.bombTimer = 120;
    boss.dashState = 'idle';
    boss.dashTimer = BOSS_CONFIG.dash.cooldown;
    boss.dashDir = -1;

    boss.bombWarnings.length = 0;
    boss.bombs.length = 0;
    boss.explosions.length = 0;
    boss.projectiles.length = 0;
    boss.particles.length = 0;
}

function isBossDefeated() {
    return !boss.alive;
}// ================= PARTE 3 DE 10 =================
function triggerBossShake(frames, intensity) {
    boss.shakeTimer = Math.max(boss.shakeTimer, frames);
    boss.shakeIntensity = Math.max(boss.shakeIntensity, intensity);
}

function spawnBossParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
        const speed = 1.8 + Math.random() * 3.4;
        boss.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            size: 3 + Math.random() * 3,
            color,
            life: 22 + Math.floor(Math.random() * 12),
            maxLife: 34
        });
    }
}

function getBossPhaseStats() {
    if (boss.shieldHp <= 0 && boss.hp <= 2) {
        return {
            shots: 3,
            speedMult: BOSS_CONFIG.enrageSpeedMultiplier,
            shootInterval: BOSS_CONFIG.attack.enrageShootInterval
        };
    }
    if (boss.shieldHp <= 0) {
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

function teleportBoss(player, spawnDecoy = false) {
    boss.teleportFromX = boss.x;
    boss.teleportFromY = boss.y;
    boss.teleportFlashTimer = BOSS_CONFIG.teleportFlashFrames;

    const arenaMid = (boss.minX + boss.maxX) * 0.5;
    const playerCenter = player.x + player.width * 0.5;
    const goRight = playerCenter < arenaMid;

    boss.x = goRight ? (boss.maxX - boss.width - 16) : (boss.minX + 16);
    boss.y = boss.groundY - boss.height;
    boss.vy = 0;
    boss.dashState = 'idle';
    boss.dashTimer = Math.round(BOSS_CONFIG.dash.cooldown * 0.6);
    boss.isTelegraphingShot = false;

    const newBossCenter = boss.x + boss.width * 0.5;
    boss.facingLeft = playerCenter < newBossCenter;
    boss.vx = (boss.facingLeft ? -1 : 1) * BOSS_CONFIG.baseSpeed;

    if (spawnDecoy) {
        const cloneX = goRight ? (boss.minX + 16) : (boss.maxX - boss.width - 16);
        boss.clone = {
            x: cloneX,
            y: boss.groundY - boss.height,
            width: boss.width,
            height: boss.height,
            facingLeft: playerCenter < (cloneX + boss.width * 0.5),
            timer: BOSS_CONFIG.clone.duration,
            shootTimer: BOSS_CONFIG.clone.initialShootDelay
        };
    }
}
// ================= PARTE 4 DE 10 =================
function spawnBossProjectile(player, shotsCount, origin = boss) {
    const atk = BOSS_CONFIG.attack;
    const dirX = origin.facingLeft ? -1 : 1;
    const spawnX = origin.facingLeft
        ? origin.x - atk.projWidth + 4
        : origin.x + origin.width - 4;
    const baseSpawnY = origin.y + origin.height * 0.45;

    let baseVy = 0;
    const dy = (player.y + player.height * 0.5) - (baseSpawnY + atk.projHeight * 0.5);
    if (Math.abs(dy) > 25) {
        baseVy = Math.max(-1.4, Math.min(1.4, dy * 0.012));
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

function triggerBossBombRain(player) {
    const cfg = BOSS_CONFIG.bombRain;
    const count = boss.enraged ? cfg.countEnrage : cfg.countPhase1;
    const arenaStart = boss.minX - 40;
    const arenaEnd = boss.maxX + 40 - cfg.bombWidth;
    const usedX = [];

    for (let i = 0; i < count; i++) {
        let dropX;
        let attempts = 0;

        // 40% de probabilidad de apuntar cerca del jugador, el resto totalmente aleatorio en la arena
        do {
            if (i === 0 && Math.random() < 0.45) {
                dropX = player.x + (Math.random() * 140 - 70);
            } else {
                dropX = arenaStart + Math.random() * Math.max(120, arenaEnd - arenaStart);
            }
            dropX = Math.max(arenaStart, Math.min(arenaEnd, dropX));
            attempts++;
        } while (attempts < 10 && usedX.some(ux => Math.abs(ux - dropX) < cfg.bombWidth * 1.4));

        usedX.push(dropX);

        // Desfase aleatorio en el aviso para que caigan en ráfaga desordenada y rápida
        const randomDelay = Math.floor(Math.random() * 14);
        boss.bombWarnings.push({
            x: Math.round(dropX),
            y: 48,
            timer: cfg.warningFrames + randomDelay
        });
    }
}

function updateBoss(context) {
    const { player, platforms, gravity, checkCollision, addScore, onPlayerHit } = context;
    const worldLimitX = typeof context.levelWidth === 'number' ? context.levelWidth : 6500;

    boss.animTick++;
    if (boss.teleportFlashTimer > 0) boss.teleportFlashTimer--;
    if (boss.shieldBreakWave > 0) boss.shieldBreakWave--;
    if (boss.shakeTimer > 0) boss.shakeTimer--;

    updateParticles(gravity);

    if (boss.alive) {
        updateBossAI(player, gravity);
        handleBossPlayerCollision(player, checkCollision, addScore, onPlayerHit);
    }

    updateClone(player, checkCollision, addScore, onPlayerHit);
    updateBombsAndExplosions(player, gravity, checkCollision, onPlayerHit);
    updateProjectiles(player, platforms, worldLimitX, checkCollision, addScore, onPlayerHit);
}

// ================= PARTE 5 DE 10 =================
function updateBossAI(player, gravity) {
    if (boss.hitCooldown > 0) boss.hitCooldown--;

    boss.enraged = boss.shieldHp <= 0 && boss.hp <= 2;
    const phase = getBossPhaseStats();
    const currentSpeed = BOSS_CONFIG.baseSpeed * phase.speedMult;

    const playerNearBoss =
        player.x + player.width >= boss.minX - BOSS_CONFIG.aggroMarginLeft &&
        player.x <= boss.maxX + BOSS_CONFIG.aggroMarginRight;

    const playerCenter = player.x + player.width * 0.5;
    const bossCenter = boss.x + boss.width * 0.5;
    const onGround = boss.y >= boss.groundY - boss.height;

    if (boss.stunTimer > 0) {
        boss.stunTimer--;
        boss.vx = 0;
        boss.isTelegraphingShot = false;
        if (boss.stunTimer === 0) {
            teleportBoss(player, false);
        }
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
            boss.dashTimer = boss.enraged
                ? Math.round(BOSS_CONFIG.dash.cooldown * 0.72)
                : BOSS_CONFIG.dash.cooldown;
            boss.vx = boss.dashDir * currentSpeed;
        }
    } else {
        const telegraphSlowdown = boss.isTelegraphingShot ? 0.1 : 1;
        const moveSign = boss.vx >= 0 ? 1 : -1;
        boss.vx = moveSign * currentSpeed * telegraphSlowdown;
        boss.x += boss.vx;
        boss.facingLeft = playerNearBoss ? (playerCenter < bossCenter) : (boss.vx < 0);

        if (boss.shieldHp <= 0 && playerNearBoss && onGround && !boss.isTelegraphingShot) {
            boss.dashTimer--;
            if (boss.dashTimer <= 0) {
                boss.dashState = 'charging';
                boss.dashTimer = BOSS_CONFIG.dash.chargeFrames;
            }
        }
    }

    if (boss.x <= boss.minX) {
        boss.x = boss.minX;
        boss.vx = Math.abs(boss.vx) || currentSpeed;
    } else if (boss.x + boss.width >= boss.maxX) {
        boss.x = boss.maxX - boss.width;
        boss.vx = -(Math.abs(boss.vx) || currentSpeed);
    }

    if (boss.stunTimer === 0 && playerNearBoss && boss.dashState === 'idle') {
        if (onGround) {
            boss.jumpTimer--;
            if (boss.jumpTimer <= 0) {
                boss.vy = BOSS_CONFIG.jumpForce;
                boss.jumpTimer = boss.enraged
                    ? Math.round(BOSS_CONFIG.jumpInterval * 0.8)
                    : BOSS_CONFIG.jumpInterval;
            }
        }

        boss.shootTimer--;
        boss.isTelegraphingShot = boss.shootTimer <= BOSS_CONFIG.attack.telegraphFrames && boss.shootTimer > 0;
        if (boss.shootTimer <= 0) {
            boss.isTelegraphingShot = false;
            spawnBossProjectile(player, phase.shots);
            boss.shootTimer = phase.shootInterval;
        }

        boss.bombTimer--;
        if (boss.bombTimer <= 0) {
            triggerBossBombRain(player);
            boss.bombTimer = boss.enraged
                ? BOSS_CONFIG.bombRain.enrageCooldown
                : BOSS_CONFIG.bombRain.cooldown;
        }
    } else {
        boss.isTelegraphingShot = false;
    }

    boss.vy += gravity;
    boss.y += boss.vy;
    if (boss.y + boss.height >= boss.groundY) {
        boss.y = boss.groundY - boss.height;
        boss.vy = 0;
    }
}

// ================= PARTE 6 DE 10 =================
function handleBossPlayerCollision(player, checkCollision, addScore, onPlayerHit) {
    if (!checkCollision(player, boss)) return;

    const playerBottom = player.y + player.height;
    const prevPlayerBottom = playerBottom - player.vy;
    const prevBossTop = boss.y - boss.vy;

    // Es pisotón si estás en el aire cayendo (o cerca del punto más alto del salto)
    // y tus pies impactan en la mitad superior del jefe
    const inUpperHalf =
        prevPlayerBottom <= prevBossTop + boss.height * 0.68 ||
        playerBottom <= boss.y + boss.height * 0.58;

    const isStomping = !player.grounded && player.vy >= -3.5 && inUpperHalf;

    if (isStomping) {
        // Rebote seguro siempre que caigas encima, incluso si el jefe está en cooldown
        player.vy = BOSS_CONFIG.playerBounceForce;
        player.invulnerable = Math.max(player.invulnerable || 0, 18);

        if (boss.hitCooldown > 0) return;

        boss.hitCooldown = BOSS_CONFIG.hitInvulnerability;

        const cx = boss.x + boss.width * 0.5;
        const cy = boss.y + boss.height * 0.5;

        if (boss.shieldHp > 0) {
            boss.shieldHp--;
            addScore(BOSS_CONFIG.points.shieldHit);
            spawnBossParticles(cx, cy, '#ef4444', 10);

            if (boss.shieldHp === 0) {
                boss.stunTimer = BOSS_CONFIG.shieldBreakStunFrames;
                boss.shieldBreakWave = 26;
                boss.dashState = 'idle';
                triggerBossShake(18, 7);
                spawnBossParticles(cx, cy, '#fde047', 18);

                const bossCenter = boss.x + boss.width * 0.5;
                const playerCenter = player.x + player.width * 0.5;
                player.vx = playerCenter < bossCenter ? -6 : 6;
            } else {
                triggerBossShake(8, 4);
                teleportBoss(player, false);
            }
        } else {
            boss.hp--;
            boss.stunTimer = 0;
            addScore(BOSS_CONFIG.points.bodyHit);
            spawnBossParticles(cx, cy, '#f97316', 14);

            if (boss.hp <= 0) {
                boss.alive = false;
                boss.clone = null;
                boss.projectiles.length = 0;
                boss.bombWarnings.length = 0;
                boss.bombs.length = 0;
                triggerBossShake(25, 9);
                spawnBossParticles(cx, cy, '#fde047', 28);
                addScore(BOSS_CONFIG.points.defeat);
            } else {
                triggerBossShake(10, 5);
                teleportBoss(player, true);
            }
        }
    } else if (boss.hitCooldown === 0 && boss.stunTimer === 0 && player.invulnerable === 0) {
        // Retroceso al chocar de costado para que no queden superpuestos
        const bossCenter = boss.x + boss.width * 0.5;
        const playerCenter = player.x + player.width * 0.5;
        player.vx = playerCenter < bossCenter ? -7 : 7;
        player.vy = -5.5;
        onPlayerHit();
    }
}

function updateClone(player, checkCollision, addScore, onPlayerHit) {
    if (!boss.clone || !boss.alive) {
        boss.clone = null;
        return;
    }

    const c = boss.clone;
    c.timer--;
    c.facingLeft = (player.x + player.width * 0.5) < (c.x + c.width * 0.5);
    c.shootTimer--;

    if (c.shootTimer <= 0) {
        spawnBossProjectile(player, 1, c);
        c.shootTimer = BOSS_CONFIG.clone.shootInterval;
    }

    if (checkCollision(player, c)) {
        if (!player.grounded && player.vy >= -3.5) {
            player.vy = -8.5;
            player.invulnerable = Math.max(player.invulnerable || 0, 15);
            addScore(BOSS_CONFIG.points.cloneStomp);
        } else if (player.invulnerable === 0 && typeof onPlayerHit === 'function') {
            onPlayerHit();
        }
        spawnBossParticles(c.x + c.width * 0.5, c.y + c.height * 0.5, '#38bdf8', 12);
        boss.clone = null;
    } else if (c.timer <= 0) {
        boss.clone = null;
    }
}

// ================= PARTE 7 DE 10 =================
function updateBombsAndExplosions(player, gravity, checkCollision, onPlayerHit) {
    for (let i = boss.bombWarnings.length - 1; i >= 0; i--) {
        const w = boss.bombWarnings[i];
        w.timer--;
        if (w.timer <= 0) {
            if (boss.alive) {
                boss.bombs.push({
                    x: w.x,
                    y: w.y,
                    width: BOSS_CONFIG.bombRain.bombWidth,
                    height: BOSS_CONFIG.bombRain.bombHeight,
                    vy: BOSS_CONFIG.bombRain.fallSpeed
                });
            }
            boss.bombWarnings.splice(i, 1);
        }
    }

    for (let i = boss.bombs.length - 1; i >= 0; i--) {
        const b = boss.bombs[i];
        b.vy += gravity * 0.25;
        b.y += b.vy;

        let explode = b.y + b.height >= boss.groundY;
        if (!explode && checkCollision(player, b)) {
            explode = true;
            if (player.invulnerable === 0) onPlayerHit();
        }

        if (explode) {
            const expX = b.x + b.width * 0.5;
            const expY = Math.min(b.y + b.height, boss.groundY) - 6;
            const radius = BOSS_CONFIG.bombRain.explosionRadius;

            boss.explosions.push({
                x: expX,
                y: expY,
                radius,
                timer: BOSS_CONFIG.bombRain.explosionFrames
            });
            triggerBossShake(7, 3.5);

            const dist = Math.hypot((player.x + player.width * 0.5) - expX, (player.y + player.height * 0.5) - expY);
            if (dist <= radius && player.invulnerable === 0) {
                onPlayerHit();
            }
            boss.bombs.splice(i, 1);
        }
    }

    for (let i = boss.explosions.length - 1; i >= 0; i--) {
        boss.explosions[i].timer--;
        if (boss.explosions[i].timer <= 0) boss.explosions.splice(i, 1);
    }
}

function updateProjectiles(player, platforms, worldLimitX, checkCollision, addScore, onPlayerHit) {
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
                if (platforms[j].type !== 'ground' && checkCollision(proj, platforms[j])) {
                    removeProj = true;
                    break;
                }
            }
        }

        if (!removeProj && checkCollision(player, proj)) {
            const stompingProj = player.vy > 0 && (player.y + player.height - player.vy) <= proj.y + 10;
            if (stompingProj) {
                removeProj = true;
                player.vy = -7.5;
                addScore(BOSS_CONFIG.points.projectileStomp);
            } else if (player.invulnerable === 0) {
                removeProj = true;
                onPlayerHit();
            }
        }

        if (removeProj) boss.projectiles.splice(i, 1);
    }
}

function updateParticles(gravity) {
    for (let i = boss.particles.length - 1; i >= 0; i--) {
        const p = boss.particles[i];
        p.vy += gravity * 0.35;
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) boss.particles.splice(i, 1);
    }
}
// ================= PARTE 8 DE 10 =================
function drawBossEntitySprite(ctx, entity, isEnraged, isGhost = false) {
    const sprite = getActiveSprite('body');

    if (sprite) {
        ctx.save();
        if (!entity.facingLeft) {
            ctx.translate(entity.x + entity.width, entity.y);
            ctx.scale(-1, 1);
            ctx.drawImage(sprite, 0, 0, entity.width, entity.height);
        } else {
            ctx.drawImage(sprite, entity.x, entity.y, entity.width, entity.height);
        }
        ctx.restore();
        return;
    }

    const { x, y, width: w, height: h } = entity;
    ctx.fillStyle = isGhost ? '#38bdf8' : '#eab308';
    ctx.fillRect(x + w * 0.12, y + h * 0.82, w * 0.24, h * 0.18);
    ctx.fillRect(x + w * 0.64, y + h * 0.82, w * 0.24, h * 0.18);

    ctx.fillStyle = isGhost ? '#0284c7' : (isEnraged ? '#b91c1c' : '#15803d');
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 0.44, h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isGhost ? '#bae6fd' : (isEnraged ? '#450a0a' : '#052e16');
    ctx.stroke();

    const headW = w * 0.36;
    const headH = h * 0.3;
    const headX = entity.facingLeft ? x + 2 : x + w - headW - 2;
    const headY = y + h * 0.14;

    ctx.fillStyle = isGhost ? '#7dd3fc' : '#4ade80';
    ctx.fillRect(headX, headY, headW, headH);
    ctx.fillStyle = isGhost ? '#e0f2fe' : '#fbd000';
    ctx.fillRect(headX + 3, headY - 9, headW - 6, 9);
}

function drawHologramClone(ctx, clone) {
    const cx = clone.x + clone.width * 0.5;
    const groundY = clone.y + clone.height;
    const glitchX = (boss.animTick % 17 === 0) ? (Math.random() * 6 - 3) : 0;

    ctx.save();

    const basePulse = 1 + Math.sin(boss.animTick * 0.25) * 0.12;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 2, clone.width * 0.48 * basePulse, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 2, clone.width * 0.36 * basePulse, 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.55 + Math.sin(boss.animTick * 0.4) * 0.15;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 14;

    const shiftedClone = { ...clone, x: clone.x + glitchX };
    drawBossEntitySprite(ctx, shiftedClone, true, true);

    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
    ctx.fillRect(clone.x - 10, clone.y - 10, clone.width + 20, clone.height + 20);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
    const scanOffset = (boss.animTick * 1.5) % 6;
    for (let sy = clone.y + scanOffset; sy < clone.y + clone.height; sy += 6) {
        ctx.fillRect(clone.x + 4 + glitchX, sy, clone.width - 8, 1.5);
    }

    ctx.restore();
}

function drawBoss(ctx) {
    ctx.save();

    if (boss.shakeTimer > 0) {
        const sx = (Math.random() - 0.5) * 2 * boss.shakeIntensity;
        const sy = (Math.random() - 0.5) * 2 * boss.shakeIntensity;
        ctx.translate(sx, sy);
    }

    drawArenaEffects(ctx);
    drawBombsAndProjectiles(ctx);

    if (boss.clone && boss.alive) {
        drawHologramClone(ctx, boss.clone);
    }

    if (boss.alive) {
        drawActiveBossBody(ctx);
        drawBossHUD(ctx);
    }

    ctx.restore();
}

// ================= PARTE 9 DE 10 =================
function drawArenaEffects(ctx) {
    if (boss.shieldBreakWave > 0) {
        const progress = 1 - (boss.shieldBreakWave / 26);
        const cx = boss.x + boss.width * 0.5;
        const cy = boss.y + boss.height * 0.5;
        const radius = 30 + progress * 165;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - progress);

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 8 * (1 - progress);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5 * (1 - progress);
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    if (boss.teleportFlashTimer > 0) {
        const ratio = boss.teleportFlashTimer / BOSS_CONFIG.teleportFlashFrames;
        const ox = boss.teleportFromX + boss.width * 0.5;
        const oy = boss.teleportFromY + boss.height * 0.5;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = ratio * 0.9;

        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(ox, oy, boss.width * 0.65 * ratio, boss.height * 0.58 * ratio, boss.animTick * 0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const coreGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, 34 * ratio);
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.7)');
        coreGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(ox, oy, 34 * ratio, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    for (let i = 0; i < boss.particles.length; i++) {
        const p = boss.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        ctx.restore();
    }
}

function drawBombsAndProjectiles(ctx) {
    const blinkFast = Math.floor(boss.animTick / 4) % 2 === 0;

    for (let i = 0; i < boss.bombWarnings.length; i++) {
        const w = boss.bombWarnings[i];
        const cx = w.x + BOSS_CONFIG.bombRain.bombWidth * 0.5;
        const urgency = 1 - (w.timer / BOSS_CONFIG.bombRain.warningFrames);
        const radius = BOSS_CONFIG.bombRain.explosionRadius;

        ctx.save();

        ctx.strokeStyle = urgency > 0.7 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(251, 146, 60, 0.45)';
        ctx.lineWidth = 1.5 + urgency * 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, w.y);
        ctx.lineTo(cx, boss.groundY);
        ctx.stroke();
        ctx.setLineDash([]);

        const ringW = radius * (1.15 - urgency * 0.35);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + urgency * 0.25})`;
        ctx.beginPath();
        ctx.ellipse(cx, boss.groundY - 2, ringW, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = blinkFast ? '#ef4444' : '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, boss.groundY - 2, ringW, 6, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = blinkFast ? '#ef4444' : '#f97316';
        ctx.beginPath();
        ctx.arc(cx, w.y, 9 + urgency * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▼', cx, w.y + 4);
        ctx.restore();
    }

    for (let i = 0; i < boss.bombs.length; i++) {
        const b = boss.bombs[i];
        const cx = b.x + b.width * 0.5;
        const cy = b.y + b.height * 0.55;
        const r = b.width * 0.46;

        ctx.save();

        const trailGrad = ctx.createLinearGradient(cx, cy - 28, cx, cy);
        trailGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
        trailGrad.addColorStop(1, 'rgba(239, 68, 68, 0.45)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.7, cy);
        ctx.lineTo(cx, cy - 28);
        ctx.lineTo(cx + r * 0.7, cy);
        ctx.closePath();
        ctx.fill();

        const bombGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 2, cx, cy, r);
        bombGrad.addColorStop(0, '#475569');
        bombGrad.addColorStop(0.6, '#1e293b');
        bombGrad.addColorStop(1, '#090d16');
        ctx.fillStyle = bombGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + 5, cy - r - 6);
        ctx.stroke();

        ctx.fillStyle = blinkFast ? '#ffffff' : '#fde047';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cx + 5, cy - r - 6, blinkFast ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    for (let i = 0; i < boss.explosions.length; i++) {
        const exp = boss.explosions[i];
        const progress = 1 - (exp.timer / BOSS_CONFIG.bombRain.explosionFrames);
        const curR = exp.radius * (0.45 + progress * 0.65);

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4 * (1 - progress);
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, curR * 1.18, 0, Math.PI * 2);
        ctx.stroke();

        const fireGrad = ctx.createRadialGradient(exp.x, exp.y, curR * 0.1, exp.x, exp.y, curR);
        fireGrad.addColorStop(0, '#ffffff');
        fireGrad.addColorStop(0.35, '#fde047');
        fireGrad.addColorStop(0.7, '#f97316');
        fireGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');

        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, curR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    const projSprite = getActiveSprite('projectile');
    for (let i = 0; i < boss.projectiles.length; i++) {
        const proj = boss.projectiles[i];
        const cx = proj.x + proj.width * 0.5;
        const cy = proj.y + proj.height * 0.5;
        const tailDir = proj.vx >= 0 ? -1 : 1;

        ctx.save();

        const trailLen = 26;
        const pGrad = ctx.createLinearGradient(cx, cy, cx + tailDir * trailLen, cy);
        pGrad.addColorStop(0, 'rgba(251, 146, 60, 0.75)');
        pGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.moveTo(cx, cy - proj.height * 0.42);
        ctx.lineTo(cx + tailDir * trailLen, cy);
        ctx.lineTo(cx, cy + proj.height * 0.42);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 10;

        if (projSprite) {
            if (proj.vx < 0) {
                ctx.translate(proj.x + proj.width, proj.y);
                ctx.scale(-1, 1);
                ctx.drawImage(projSprite, 0, 0, proj.width, proj.height);
            } else {
                ctx.drawImage(projSprite, proj.x, proj.y, proj.width, proj.height);
            }
        } else {
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.ellipse(cx, cy, proj.width * 0.5, proj.height * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.restore();
    }
}

// ================= PARTE 10 DE 10 =================
function drawBossEnergyShield(ctx) {
    const cx = boss.x + boss.width * 0.5;
    const cy = boss.y + boss.height * 0.52;
    const isCritical = boss.shieldHp <= 2;
    const pulseSpeed = isCritical ? 0.38 : 0.15;
    const pulse = Math.sin(boss.animTick * pulseSpeed) * 3.5;
    const rx = boss.width * 0.68 + pulse;
    const ry = boss.height * 0.60 + pulse;

    ctx.save();

    const grad = ctx.createRadialGradient(cx, cy, rx * 0.25, cx, cy, rx);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.02)');
    grad.addColorStop(0.7, isCritical ? 'rgba(249, 115, 22, 0.22)' : 'rgba(239, 68, 68, 0.26)');
    grad.addColorStop(1, isCritical ? 'rgba(251, 146, 60, 0.62)' : 'rgba(220, 38, 38, 0.58)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = isCritical ? '#fb923c' : '#ef4444';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = isCritical ? '#fdba74' : '#f87171';
    ctx.lineWidth = isCritical ? 2.2 : 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = isCritical ? 'rgba(253, 224, 71, 0.7)' : 'rgba(254, 202, 202, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -boss.animTick * (isCritical ? 2.4 : 1.1);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 5, ry + 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isCritical && Math.floor(boss.animTick / 3) % 2 === 0) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        for (let a = 0; a < 3; a++) {
            const baseAng = (boss.animTick * 0.17) + a * 2.1;
            const x1 = cx + Math.cos(baseAng) * rx;
            const y1 = cy + Math.sin(baseAng) * ry;
            const midAng = baseAng + 0.25;
            const x2 = cx + Math.cos(midAng) * (rx + 8);
            const y2 = cy + Math.sin(midAng) * (ry + 8);
            const endAng = baseAng + 0.5;
            const x3 = cx + Math.cos(endAng) * rx;
            const y3 = cy + Math.sin(endAng) * ry;

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineTo(x3, y3);
            ctx.stroke();
        }
    }

    ctx.restore();
}

function drawActiveBossBody(ctx) {
    ctx.save();

    if (boss.hitCooldown > 0 && Math.floor(boss.animTick / 4) % 2 === 0) {
        ctx.globalAlpha = 0.55;
    }

    if (boss.dashState === 'charging' || boss.dashState === 'dashing') {
        const cx = boss.x + boss.width * 0.5;
        const cy = boss.y + boss.height * 0.55;

        if (boss.dashState === 'dashing') {
            const trailSign = boss.dashDir > 0 ? -1 : 1;
            ctx.save();
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
            ctx.lineWidth = 3;
            for (let l = 0; l < 4; l++) {
                const ly = boss.y + 16 + l * 20;
                const lx = cx + trailSign * (24 + (l % 2) * 14);
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.lineTo(lx + trailSign * 38, ly);
                ctx.stroke();
            }
            ctx.restore();
        }

        const auraGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, boss.width * 0.72);
        auraGrad.addColorStop(0, 'rgba(253, 224, 71, 0.15)');
        auraGrad.addColorStop(1, boss.dashState === 'charging' ? 'rgba(239, 68, 68, 0.45)' : 'rgba(249, 115, 22, 0.55)');

        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, boss.width * 0.68, boss.height * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBossEntitySprite(ctx, boss, boss.enraged, false);

    if (boss.stunTimer > 0) {
        const cx = boss.x + boss.width * 0.5;
        const sy = boss.y - 6;
        ctx.save();
        ctx.fillStyle = '#fde047';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 8;
        for (let s = 0; s < 3; s++) {
            const ang = (boss.animTick * 0.16) + (s * Math.PI * 2) / 3;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(ang) * 26, sy + Math.sin(ang) * 6, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    if (boss.shieldHp > 0) {
        drawBossEnergyShield(ctx);
    }

    if (boss.teleportFlashTimer > 0) {
        const ratio = boss.teleportFlashTimer / BOSS_CONFIG.teleportFlashFrames;
        ctx.fillStyle = `rgba(255, 255, 255, ${ratio * 0.65})`;
        ctx.fillRect(boss.x - 4, boss.y - 4, boss.width + 8, boss.height + 8);
    }

    if (boss.isTelegraphingShot) {
        const chargeX = boss.facingLeft ? boss.x - 6 : boss.x + boss.width + 6;
        const chargeY = boss.y + boss.height * 0.45;
        const pulse = 6 + Math.sin(boss.animTick * 0.65) * 3;

        ctx.save();
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(chargeX, chargeY, pulse * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(chargeX, chargeY, pulse + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    if (boss.dashState === 'charging') {
        ctx.save();
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#991b1b';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3;
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('!', boss.x + boss.width * 0.5, boss.y - 36);
        ctx.fillText('!', boss.x + boss.width * 0.5, boss.y - 36);
        ctx.restore();
    }

    ctx.restore();
}

function drawBossHUD(ctx) {
    const barWidth = Math.max(88, boss.width + 12);
    const barHeight = 10;
    const barX = boss.x + boss.width * 0.5 - barWidth * 0.5;
    const barY = boss.y - 22;
    const innerW = barWidth - 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    const hpRatio = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = boss.enraged ? '#f97316' : '#22c55e';
    ctx.fillRect(barX + 1, barY + 1, innerW * hpRatio, barHeight - 2);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    if (boss.shieldHp > 0) {
        const shBarH = 6;
        const shBarY = barY - 9;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(barX, shBarY, barWidth, shBarH);

        const shRatio = boss.shieldHp / boss.maxShieldHp;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(barX + 1, shBarY + 1, innerW * shRatio, shBarH - 2);

        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, shBarY, barWidth, shBarH);
    }
}


