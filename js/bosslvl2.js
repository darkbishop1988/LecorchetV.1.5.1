// ================= PARTE 1 DE 12 (js/bosslvl2.js) =================
window.LEVEL2_BOSS_CONFIG = {
    enabled: true,
    spawnDistance: 1200,
    maxHp: 480,
    lateralSpeed: 185,
    enrageHpRatio: 0.5,
    enrageSpeedMultiplier: 1.45,
    scoreReward: 2500,
    tankSprite: {
        src: '',
        width: 104,
        height: 90,
        flipY: false
    },
    music: {
        src: '',
        volume: 0.65,
        loop: true,
        pauseLevelMusic: true
    },
    playerShot: {
        spriteSrc: '',
        width: 10,
        height: 24,
        speed: 740,
        cooldown: 0.23,
        damage: 15,
        color: '#38bdf8',
        coreColor: '#ffffff',
        doubleShot: false
    },
    attacks: {
        cannon: {
            spriteSrc: '',
            width: 14,
            height: 14,
            speed: 380,
            damage: 22,
            interval: 1.25,
            enrageInterval: 0.92,
            color: '#ef4444',
            coreColor: '#fef08a'
        },
        mortar: {
            spriteSrc: '',
            warningTime: 0.95,
            blastDuration: 0.35,
            damage: 28,
            interval: 2.8,
            enrageInterval: 2.0,
            warningColor: 'rgba(239, 68, 68, 0.38)',
            borderColor: '#ef4444'
        },
        minions: {
            enabled: true,
            spriteSrc: '',        // Ej: 'assets/esbirro.png'
            width: 34,
            height: 38,
            hp: 30,
            speed: 235,
            trackSpeed: 65,
            damage: 20,
            interval: 3.6,
            enrageInterval: 2.5,
            countPhase1: 1,
            countEnrage: 2,
            scoreReward: 80,
            bodyColor: '#dc2626',
            visorColor: '#fde047'
        },
        supplyCrates: {
            enabled: true,
            spriteSrc: '',
            width: 32,
            height: 32,
            speed: 175,
            interval: 6.5,
            doubleShotDuration: 6.0,
            healAmount: 25,
            scoreReward: 100
        },
        sweep: {
            enabled: true,
            warningTime: 0.85,
            fireDuration: 0.45,
            damage: 30,
            enrageInterval: 4.2
        }
    }
};

// ================= PARTE 2 DE 12 (js/bosslvl2.js) =================
(function () {
    if (window._bossLvl2Loaded) return;
    window._bossLvl2Loaded = true;

    const BCFG = window.LEVEL2_BOSS_CONFIG;

    const bossState = {
        active: false,
        defeated: false,
        entering: false,
        x: 0,
        y: -120,
        targetY: 54,
        width: 104,
        height: 90,
        dir: 1,
        hp: 480,
        maxHp: 480,
        turretAngle: Math.PI / 2,
        flashTimer: 0,
        bannerTimer: 0,
        treadOffset: 0,
        shakeTimer: 0,
        shakeIntensity: 0,
        doubleShotTimer: 0,
        attack1Timer: 1.0,
        attack2Timer: 2.2,
        minionTimer: 2.5,
        crateTimer: 4.5,
        sweepTimer: 3.2,
        bossBullets: [],
        mortarZones: [],
        minions: [],
        crates: [],
        sweepBeams: [],
        smokeParticles: [],
        playerBullets: [],
        canShoot: false,
        shootPressed: false,
        fireCooldown: 0,
        shootBtnEl: null,
        bgmAudio: null,
        pausedAudios: [],
        media: {
            tank: { img: null, ready: false },
            playerShot: { img: null, ready: false },
            bossShot: { img: null, ready: false },
            mortarBlast: { img: null, ready: false },
            minion: { img: null, ready: false },
            crate: { img: null, ready: false }
        }
    };
// ================= PARTE 3 DE 12 (js/bosslvl2.js) =================
    function drawBox(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function triggerShake(duration, intensity) {
        bossState.shakeTimer = Math.max(bossState.shakeTimer, duration);
        bossState.shakeIntensity = Math.max(bossState.shakeIntensity, intensity);
    }

    function spawnSmoke(x, y, isSpark) {
        bossState.smokeParticles.push({
            x: x + (Math.random() * 24 - 12),
            y: y + (Math.random() * 14 - 7),
            vx: (Math.random() - 0.5) * (isSpark ? 90 : 28),
            vy: isSpark ? (-40 - Math.random() * 60) : (-25 - Math.random() * 35),
            size: isSpark ? (2 + Math.random() * 2.5) : (7 + Math.random() * 8),
            life: isSpark ? 0.35 : 0.75,
            maxLife: isSpark ? 0.35 : 0.75,
            isSpark: Boolean(isSpark)
        });
    }

    function loadAsset(src, slot) {
        if (!src || typeof src !== 'string' || !src.trim()) return;
        const img = new Image();
        img.onload = function () {
            slot.img = img;
            slot.ready = img.naturalWidth > 0;
        };
        img.onerror = function () {
            slot.ready = false;
        };
        img.src = src.trim();
    }

    function preloadAssets() {
        loadAsset(BCFG.tankSprite && BCFG.tankSprite.src, bossState.media.tank);
        loadAsset(BCFG.playerShot && BCFG.playerShot.spriteSrc, bossState.media.playerShot);
        loadAsset(BCFG.attacks && BCFG.attacks.cannon && BCFG.attacks.cannon.spriteSrc, bossState.media.bossShot);
        loadAsset(BCFG.attacks && BCFG.attacks.mortar && BCFG.attacks.mortar.spriteSrc, bossState.media.mortarBlast);
        loadAsset(BCFG.attacks && BCFG.attacks.minions && BCFG.attacks.minions.spriteSrc, bossState.media.minion);
        loadAsset(BCFG.attacks && BCFG.attacks.supplyCrates && BCFG.attacks.supplyCrates.spriteSrc, bossState.media.crate);
    }
// ================= PARTE 4 DE 12 (js/bosslvl2.js) =================
    function startBossMusic() {
        stopBossMusic(false);
        const mCfg = BCFG.music || {};
        if (!mCfg.src || typeof mCfg.src !== 'string' || !mCfg.src.trim()) return;

        if (mCfg.pauseLevelMusic !== false) {
            bossState.pausedAudios = [];
            document.querySelectorAll('audio').forEach(function (el) {
                if (!el.paused) {
                    try {
                        el.pause();
                        bossState.pausedAudios.push(el);
                    } catch (e) {}
                }
            });
        }

        try {
            const audio = new Audio(mCfg.src.trim());
            audio.loop = mCfg.loop !== false;
            audio.volume = typeof mCfg.volume === 'number' ? Math.max(0, Math.min(1, mCfg.volume)) : 0.65;
            audio.play().catch(function () {});
            bossState.bgmAudio = audio;
        } catch (e) {}
    }

    function stopBossMusic(resumePrevious) {
        if (bossState.bgmAudio) {
            try {
                bossState.bgmAudio.pause();
                bossState.bgmAudio.currentTime = 0;
            } catch (e) {}
            bossState.bgmAudio = null;
        }
        if (resumePrevious && bossState.pausedAudios.length > 0) {
            bossState.pausedAudios.forEach(function (el) {
                try {
                    el.play().catch(function () {});
                } catch (e) {}
            });
        }
        bossState.pausedAudios = [];
    }

    function removeShootButton() {
        if (bossState.shootBtnEl && bossState.shootBtnEl.parentNode) {
            bossState.shootBtnEl.parentNode.removeChild(bossState.shootBtnEl);
        }
        bossState.shootBtnEl = null;
        bossState.shootPressed = false;
    }

    function createShootButton() {
        removeShootButton();
        const container = document.querySelector('.game-wrapper') || document.body;
        const btn = document.createElement('button');
        btn.id = 'l2-boss-shoot-btn';
        btn.type = 'button';
        btn.innerHTML = 'DISPARAR [F]';
        btn.style.cssText = 'position:fixed;right:20px;bottom:115px;z-index:6200;padding:12px 18px;border-radius:12px;border:2px solid #38bdf8;background:rgba(2,132,199,0.92);color:#ffffff;font-family:sans-serif;font-size:13px;font-weight:900;cursor:pointer;user-select:none;touch-action:manipulation;';

        btn.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            e.stopPropagation();
            bossState.shootPressed = true;
        });
        btn.addEventListener('pointerup', function () {
            bossState.shootPressed = false;
        });
        btn.addEventListener('pointerleave', function () {
            bossState.shootPressed = false;
        });
        btn.addEventListener('pointercancel', function () {
            bossState.shootPressed = false;
        });

        container.appendChild(btn);
        bossState.shootBtnEl = btn;
    }

    function bindKeys() {
        if (window._bossLvl2KeysBound) return;
        window._bossLvl2KeysBound = true;

        window.addEventListener('keydown', function (e) {
            if (!bossState.active || !bossState.canShoot) return;
            if (e.code === 'KeyF' || e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'ControlLeft') {
                bossState.shootPressed = true;
            }
        });

        window.addEventListener('keyup', function (e) {
            if (e.code === 'KeyF' || e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'ControlLeft') {
                bossState.shootPressed = false;
            }
        });

        window.addEventListener('blur', function () {
            bossState.shootPressed = false;
        });
    }
// ================= PARTE 5 DE 12 (js/bosslvl2.js) =================
    function damagePlayer(state, helpers, amount) {
        const p = state.player;
        if (!p || p.invulnTimer > 0) return;
        p.invulnTimer = 1.05;
        state.energy = Math.max(0, state.energy - amount);
        triggerShake(0.22, 6);
        if (helpers && typeof helpers.addSparks === 'function') {
            helpers.addSparks(p.x + p.width * 0.5, p.y + p.height * 0.4, '#ef4444');
        }
    }

            function spawnPlayerShot(player) {
        const sCfg = BCFG.playerShot || {};
        const w = sCfg.width || 10;
        const h = sCfg.height || 24;
        const speed = sCfg.speed || 740;
        const damage = sCfg.damage || 15;
        const centerX = player.x + player.width * 0.5;
        const isDouble = Boolean(sCfg.doubleShot || bossState.doubleShotTimer > 0);

        if (isDouble) {
            bossState.playerBullets.push(
                { x: centerX - 10, y: player.y - 6, width: w, height: h, vy: -speed, damage: damage },
                { x: centerX + 10, y: player.y - 6, width: w, height: h, vy: -speed, damage: damage }
            );
        } else {
            bossState.playerBullets.push(
                { x: centerX, y: player.y - 6, width: w, height: h, vy: -speed, damage: damage }
            );
        }
    }

    function triggerCannonAttack(player) {
        const cCfg = (BCFG.attacks && BCFG.attacks.cannon) || {};
        const cx = bossState.x + bossState.width * 0.5;
        const cy = bossState.y + bossState.height * 0.68;
        const px = player.x + player.width * 0.5;
        const py = player.y + player.height * 0.5;
        const baseAngle = Math.atan2(py - cy, px - cx);
        const speed = cCfg.speed || 380;
        const enraged = bossState.hp <= bossState.maxHp * (BCFG.enrageHpRatio || 0.5);
        const angles = enraged
            ? [baseAngle - 0.34, baseAngle - 0.17, baseAngle, baseAngle + 0.17, baseAngle + 0.34]
            : [baseAngle - 0.18, baseAngle, baseAngle + 0.18];

        for (let i = 0; i < angles.length; i++) {
            const ang = angles[i];
            bossState.bossBullets.push({
                x: cx + Math.cos(ang) * 26,
                y: cy + Math.sin(ang) * 26,
                width: cCfg.width || 14,
                height: cCfg.height || 14,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                angle: ang
            });
        }
    }

    function triggerMortarAttack(layout, height, player) {
        const mCfg = (BCFG.attacks && BCFG.attacks.mortar) || {};
        const laneWidth = layout.laneWidth || 60;
        const lanes = layout.lanes || 4;
        const playerCenter = player.x + player.width * 0.5;
        let playerLane = Math.floor((playerCenter - layout.roadLeft) / laneWidth);
        playerLane = Math.max(0, Math.min(lanes - 1, playerLane));

        const targetLanes = [playerLane];
        if (lanes > 1) {
            let extraLane = Math.floor(Math.random() * lanes);
            if (extraLane === playerLane) extraLane = (playerLane + 1) % lanes;
            targetLanes.push(extraLane);
        }

        const warnTime = mCfg.warningTime || 0.95;
        for (let i = 0; i < targetLanes.length; i++) {
            const lane = targetLanes[i];
            const zoneW = laneWidth * 0.88;
            const zoneX = layout.roadLeft + lane * laneWidth + (laneWidth - zoneW) * 0.5;
            const zoneY = Math.max(height * 0.52, player.y - 24 + (i * 18));

            bossState.mortarZones.push({
                x: zoneX,
                y: zoneY,
                width: zoneW,
                height: 86,
                timer: warnTime + i * 0.15,
                maxTimer: warnTime + i * 0.15,
                exploded: false,
                blastTimer: mCfg.blastDuration || 0.35
            });
        }
    }

  // ================= PARTE 6 DE 12 (js/bosslvl2.js) =================
    function triggerMinionSpawn(layout, enraged) {
        const minCfg = (BCFG.attacks && BCFG.attacks.minions) || {};
        if (minCfg.enabled === false) return;

        const count = enraged ? (minCfg.countEnrage || 2) : (minCfg.countPhase1 || 1);
        const lanes = layout.lanes || 4;
        const laneWidth = layout.laneWidth || 60;
        const mw = minCfg.width || 34;
        const mh = minCfg.height || 38;
        const hp = minCfg.hp || 30;
        const speed = (minCfg.speed || 235) * (enraged ? 1.18 : 1);

        const usedLanes = [];
        for (let i = 0; i < count; i++) {
            let lane = Math.floor(Math.random() * lanes);
            let tries = 0;
            while (usedLanes.includes(lane) && tries < 6) {
                lane = (lane + 1) % lanes;
                tries++;
            }
            usedLanes.push(lane);

            const spawnX = layout.roadLeft + lane * laneWidth + (laneWidth - mw) * 0.5;
            bossState.minions.push({
                x: spawnX,
                y: bossState.y + bossState.height - 8,
                width: mw,
                height: mh,
                hp: hp,
                maxHp: hp,
                vy: speed,
                flashTimer: 0,
                animTick: Math.random() * 10
            });
        }
    }

    function triggerSupplyCrate(layout, state) {
        const cCfg = (BCFG.attacks && BCFG.attacks.supplyCrates) || {};
        if (cCfg.enabled === false) return;

        const lanes = layout.lanes || 4;
        const laneWidth = layout.laneWidth || 60;
        const cw = cCfg.width || 32;
        const ch = cCfg.height || 32;
        const lane = Math.floor(Math.random() * lanes);
        const x = layout.roadLeft + lane * laneWidth + (laneWidth - cw) * 0.5;

        const kind = (typeof state.energy === 'number' && state.energy < 65 && Math.random() < 0.65)
            ? 'heal'
            : 'doubleShot';

        bossState.crates.push({
            x: x,
            y: -ch - 10,
            width: cw,
            height: ch,
            vy: cCfg.speed || 175,
            kind: kind,
            pulse: 0
        });
    }

    function triggerSweepAttack(layout, height, player) {
        const swCfg = (BCFG.attacks && BCFG.attacks.sweep) || {};
        if (swCfg.enabled === false) return;

        const laneWidth = layout.laneWidth || 60;
        const lanes = layout.lanes || 4;
        const playerCenter = player.x + player.width * 0.5;
        let lane = Math.floor((playerCenter - layout.roadLeft) / laneWidth);
        lane = Math.max(0, Math.min(lanes - 1, lane));

        const beamW = laneWidth * 0.78;
        const beamX = layout.roadLeft + lane * laneWidth + (laneWidth - beamW) * 0.5;

        bossState.sweepBeams.push({
            x: beamX,
            y: bossState.y + bossState.height * 0.7,
            width: beamW,
            height: height,
            timer: swCfg.warningTime || 0.85,
            maxTimer: swCfg.warningTime || 0.85,
            firing: false,
            fireTimer: swCfg.fireDuration || 0.45
        });
    }

    function applyCrateReward(crate, state, helpers) {
        const cCfg = (BCFG.attacks && BCFG.attacks.supplyCrates) || {};
        state.score += (cCfg.scoreReward || 100);

        if (crate.kind === 'heal') {
            state.energy = Math.min(100, (state.energy || 0) + (cCfg.healAmount || 25));
            if (helpers && typeof helpers.addSparks === 'function') {
                helpers.addSparks(crate.x + crate.width * 0.5, crate.y + crate.height * 0.5, '#22c55e');
            }
        } else {
            bossState.doubleShotTimer = cCfg.doubleShotDuration || 6.0;
            if (helpers && typeof helpers.addSparks === 'function') {
                helpers.addSparks(crate.x + crate.width * 0.5, crate.y + crate.height * 0.5, '#38bdf8');
            }
        }
    }

  // ================= PARTE 7 DE 12 (js/bosslvl2.js) =================
    function updateCombat(dt, layout, height, state, helpers, enraged) {
        const p = state.player;
        const sCfg = BCFG.playerShot || {};
        const cCfg = (BCFG.attacks && BCFG.attacks.cannon) || {};
        const mCfg = (BCFG.attacks && BCFG.attacks.mortar) || {};
        const minCfg = (BCFG.attacks && BCFG.attacks.minions) || {};
        const crCfg = (BCFG.attacks && BCFG.attacks.supplyCrates) || {};
        const swCfg = (BCFG.attacks && BCFG.attacks.sweep) || {};

        if (bossState.doubleShotTimer > 0) {
            bossState.doubleShotTimer = Math.max(0, bossState.doubleShotTimer - dt);
        }

        if (bossState.fireCooldown > 0) bossState.fireCooldown -= dt;
        if (bossState.canShoot && bossState.shootPressed && bossState.fireCooldown <= 0) {
            spawnPlayerShot(p);
            bossState.fireCooldown = sCfg.cooldown || 0.23;
        }

        // Balas del jugador (cajas -> esbirros -> tanque jefe)
        for (let i = bossState.playerBullets.length - 1; i >= 0; i--) {
            const b = bossState.playerBullets[i];
            b.y += b.vy * dt;
            const hw = b.width * 0.5;
            const hh = b.height * 0.5;
            let hitSomething = false;

            for (let c = bossState.crates.length - 1; c >= 0; c--) {
                const cr = bossState.crates[c];
                if (
                    b.x + hw > cr.x &&
                    b.x - hw < cr.x + cr.width &&
                    b.y - hh < cr.y + cr.height &&
                    b.y + hh > cr.y
                ) {
                    applyCrateReward(cr, state, helpers);
                    bossState.crates.splice(c, 1);
                    hitSomething = true;
                    break;
                }
            }

            if (hitSomething) {
                bossState.playerBullets.splice(i, 1);
                continue;
            }

            for (let m = bossState.minions.length - 1; m >= 0; m--) {
                const min = bossState.minions[m];
                if (
                    b.x + hw > min.x &&
                    b.x - hw < min.x + min.width &&
                    b.y - hh < min.y + min.height &&
                    b.y + hh > min.y
                ) {
                    min.hp -= b.damage;
                    min.flashTimer = 0.08;
                    hitSomething = true;
                    if (helpers && typeof helpers.addSparks === 'function') {
                        helpers.addSparks(b.x, b.y, '#fbbf24');
                    }
                    if (min.hp <= 0) {
                        state.score += (minCfg.scoreReward || 80);
                        if (helpers && typeof helpers.addSparks === 'function') {
                            helpers.addSparks(min.x + min.width * 0.5, min.y + min.height * 0.5, '#ef4444');
                        }
                        bossState.minions.splice(m, 1);
                    }
                    break;
                }
            }

            if (hitSomething) {
                bossState.playerBullets.splice(i, 1);
                continue;
            }

            if (
                b.x + hw > bossState.x &&
                b.x - hw < bossState.x + bossState.width &&
                b.y - hh < bossState.y + bossState.height &&
                b.y + hh > bossState.y
            ) {
                bossState.hp = Math.max(0, bossState.hp - b.damage);
                bossState.flashTimer = 0.08;
                state.score += 35;
                if (helpers && typeof helpers.addSparks === 'function') {
                    helpers.addSparks(b.x, b.y, sCfg.color || '#38bdf8');
                }
                bossState.playerBullets.splice(i, 1);
                if (bossState.hp <= 0) return true;
                continue;
            }
            if (b.y < -30) bossState.playerBullets.splice(i, 1);
        }

      // ================= PARTE 8 DE 12 (js/bosslvl2.js) =================
        if (!bossState.entering) {
            bossState.attack1Timer -= dt;
            if (bossState.attack1Timer <= 0) {
                triggerCannonAttack(p);
                bossState.attack1Timer = enraged ? (cCfg.enrageInterval || 0.92) : (cCfg.interval || 1.25);
            }

            bossState.attack2Timer -= dt;
            if (bossState.attack2Timer <= 0) {
                triggerMortarAttack(layout, height, p);
                bossState.attack2Timer = enraged ? (mCfg.enrageInterval || 2.0) : (mCfg.interval || 2.8);
            }

            if (minCfg.enabled !== false) {
                bossState.minionTimer -= dt;
                if (bossState.minionTimer <= 0) {
                    triggerMinionSpawn(layout, enraged);
                    bossState.minionTimer = enraged ? (minCfg.enrageInterval || 2.5) : (minCfg.interval || 3.6);
                }
            }

            if (crCfg.enabled !== false) {
                bossState.crateTimer -= dt;
                if (bossState.crateTimer <= 0) {
                    triggerSupplyCrate(layout, state);
                    bossState.crateTimer = crCfg.interval || 6.5;
                }
            }

            if (enraged && swCfg.enabled !== false) {
                bossState.sweepTimer -= dt;
                if (bossState.sweepTimer <= 0) {
                    triggerSweepAttack(layout, height, p);
                    bossState.sweepTimer = swCfg.enrageInterval || 4.2;
                }
            }
        }

        // Actualización de cajas de suministros
        for (let i = bossState.crates.length - 1; i >= 0; i--) {
            const cr = bossState.crates[i];
            cr.y += cr.vy * dt;
            cr.pulse += dt * 7;

            if (
                p.x < cr.x + cr.width &&
                p.x + p.width > cr.x &&
                p.y < cr.y + cr.height &&
                p.y + p.height > cr.y
            ) {
                applyCrateReward(cr, state, helpers);
                bossState.crates.splice(i, 1);
                continue;
            }
            if (cr.y > height + 40) bossState.crates.splice(i, 1);
        }

        // Actualización de rayos de barrido
        const sweepDmg = swCfg.damage || 30;
        for (let i = bossState.sweepBeams.length - 1; i >= 0; i--) {
            const sb = bossState.sweepBeams[i];
            sb.y = bossState.y + bossState.height * 0.7;
            if (!sb.firing) {
                sb.timer -= dt;
                if (sb.timer <= 0) {
                    sb.firing = true;
                    triggerShake(0.28, 5);
                }
            } else {
                sb.fireTimer -= dt;
                if (
                    p.x < sb.x + sb.width - 6 &&
                    p.x + p.width > sb.x + 6 &&
                    p.y + p.height > sb.y
                ) {
                    damagePlayer(state, helpers, sweepDmg);
                }
                if (sb.fireTimer <= 0) bossState.sweepBeams.splice(i, 1);
            }
        }

      // ================= PARTE 9 DE 12 (js/bosslvl2.js) =================
        // Actualización de esbirros
        const minionDmg = minCfg.damage || 20;
        const trackSpd = minCfg.trackSpeed || 65;
        const roadMinX = layout.roadLeft + 6;
        const roadMaxX = layout.roadLeft + layout.roadWidth - 6;

        for (let i = bossState.minions.length - 1; i >= 0; i--) {
            const min = bossState.minions[i];
            min.animTick += dt * 10;
            if (min.flashTimer > 0) min.flashTimer = Math.max(0, min.flashTimer - dt);

            min.y += min.vy * dt;

            if (min.y < p.y - 20) {
                const pCenter = p.x + p.width * 0.5;
                const mCenter = min.x + min.width * 0.5;
                const diff = pCenter - mCenter;
                if (Math.abs(diff) > 6) {
                    min.x += Math.sign(diff) * trackSpd * dt;
                    min.x = Math.max(roadMinX, Math.min(roadMaxX - min.width, min.x));
                }
            }

            if (
                p.x < min.x + min.width - 4 &&
                p.x + p.width > min.x + 4 &&
                p.y < min.y + min.height - 4 &&
                p.y + p.height > min.y + 4
            ) {
                damagePlayer(state, helpers, minionDmg);
                if (helpers && typeof helpers.addSparks === 'function') {
                    helpers.addSparks(min.x + min.width * 0.5, min.y + min.height * 0.5, '#f97316');
                }
                bossState.minions.splice(i, 1);
                continue;
            }

            if (min.y > height + 40) {
                bossState.minions.splice(i, 1);
            }
        }

        // Proyectiles del cañón del tanque
        const cannonDmg = cCfg.damage || 22;
        for (let i = bossState.bossBullets.length - 1; i >= 0; i--) {
            const bb = bossState.bossBullets[i];
            bb.x += bb.vx * dt;
            bb.y += bb.vy * dt;
            const hw = bb.width * 0.5;
            const hh = bb.height * 0.5;

            if (
                p.x < bb.x + hw &&
                p.x + p.width > bb.x - hw &&
                p.y < bb.y + hh &&
                p.y + p.height > bb.y - hh
            ) {
                damagePlayer(state, helpers, cannonDmg);
                bossState.bossBullets.splice(i, 1);
                continue;
            }
            if (bb.y > height + 30 || bb.x < layout.roadLeft - 30 || bb.x > layout.roadLeft + layout.roadWidth + 30) {
                bossState.bossBullets.splice(i, 1);
            }
        }

        // Explosiones de mortero
        const mortarDmg = mCfg.damage || 28;
        for (let i = bossState.mortarZones.length - 1; i >= 0; i--) {
            const mz = bossState.mortarZones[i];
            if (!mz.exploded) {
                mz.timer -= dt;
                if (mz.timer <= 0) {
                    mz.exploded = true;
                    triggerShake(0.24, 5.5);
                    if (helpers && typeof helpers.addSparks === 'function') {
                        helpers.addSparks(mz.x + mz.width * 0.5, mz.y + mz.height * 0.5, '#f97316');
                    }
                    if (
                        p.x < mz.x + mz.width - 4 &&
                        p.x + p.width > mz.x + 4 &&
                        p.y < mz.y + mz.height - 4 &&
                        p.y + p.height > mz.y + 4
                    ) {
                        damagePlayer(state, helpers, mortarDmg);
                    }
                }
            } else {
                mz.blastTimer -= dt;
                if (mz.blastTimer <= 0) bossState.mortarZones.splice(i, 1);
            }
        }

        return false;
    }

  // ================= PARTE 10 DE 12 (js/bosslvl2.js) =================
    function drawBoss(ctx, layout) {
        if (!bossState.active || !ctx || !layout) return;

        const sCfg = BCFG.playerShot || {};
        const cCfg = (BCFG.attacks && BCFG.attacks.cannon) || {};
        const mCfg = (BCFG.attacks && BCFG.attacks.mortar) || {};
        const tCfg = BCFG.tankSprite || {};
        const minCfg = (BCFG.attacks && BCFG.attacks.minions) || {};

        ctx.save();
        if (bossState.shakeTimer > 0) {
            const sx = (Math.random() - 0.5) * 2 * bossState.shakeIntensity;
            const sy = (Math.random() - 0.5) * 2 * bossState.shakeIntensity;
            ctx.translate(sx, sy);
        }

        // 1. Zonas de mortero
        for (let i = 0; i < bossState.mortarZones.length; i++) {
            const mz = bossState.mortarZones[i];
            ctx.save();
            if (!mz.exploded) {
                const progress = 1 - Math.max(0, mz.timer / mz.maxTimer);
                const pulse = 0.25 + Math.sin(progress * Math.PI * 8) * 0.18;
                ctx.fillStyle = mCfg.warningColor || 'rgba(239, 68, 68, ' + Math.max(0.18, pulse) + ')';
                ctx.strokeStyle = mCfg.borderColor || '#ef4444';
                ctx.lineWidth = 2;
                drawBox(ctx, mz.x, mz.y, mz.width, mz.height, 8);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#fef2f2';
                ctx.font = 'bold 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('IMPACTO', mz.x + mz.width * 0.5, mz.y + mz.height * 0.5);
            } else if (bossState.media.mortarBlast.ready && bossState.media.mortarBlast.img) {
                ctx.drawImage(bossState.media.mortarBlast.img, mz.x - 6, mz.y - 6, mz.width + 12, mz.height + 12);
            } else {
                ctx.fillStyle = 'rgba(249, 115, 22, 0.82)';
                drawBox(ctx, mz.x - 4, mz.y - 4, mz.width + 8, mz.height + 8, 12);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. Rayos de barrido por carril
        for (let i = 0; i < bossState.sweepBeams.length; i++) {
            const sb = bossState.sweepBeams[i];
            ctx.save();
            if (!sb.firing) {
                const ratio = 1 - Math.max(0, sb.timer / sb.maxTimer);
                ctx.fillStyle = `rgba(239, 68, 68, ${0.12 + ratio * 0.22})`;
                ctx.fillRect(sb.x, sb.y, sb.width, sb.height);

                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2;
                ctx.setLineDash([8, 6]);
                ctx.strokeRect(sb.x, sb.y, sb.width, sb.height);
                ctx.setLineDash([]);
            } else {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.82)';
                ctx.fillRect(sb.x, sb.y, sb.width, sb.height);

                ctx.fillStyle = '#fef08a';
                ctx.fillRect(sb.x + sb.width * 0.25, sb.y, sb.width * 0.5, sb.height);

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(sb.x + sb.width * 0.4, sb.y, sb.width * 0.2, sb.height);
            }
            ctx.restore();
        }

        // 3. Cajas de suministros
        for (let i = 0; i < bossState.crates.length; i++) {
            const cr = bossState.crates[i];
            const isHeal = cr.kind === 'heal';
            const glow = 0.5 + 0.5 * Math.sin(cr.pulse);

            ctx.save();
            if (bossState.media.crate.ready && bossState.media.crate.img) {
                ctx.drawImage(bossState.media.crate.img, cr.x, cr.y, cr.width, cr.height);
            } else {
                ctx.fillStyle = isHeal ? '#15803d' : '#0369a1';
                ctx.strokeStyle = isHeal ? '#86efac' : '#7dd3fc';
                ctx.lineWidth = 2 + glow;
                drawBox(ctx, cr.x, cr.y, cr.width, cr.height, 6);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(isHeal ? '+HP' : '2X', cr.x + cr.width * 0.5, cr.y + cr.height * 0.5 + 1);
            }
            ctx.restore();
        }

        // 4. Esbirros personalizables
        for (let i = 0; i < bossState.minions.length; i++) {
            const min = bossState.minions[i];
            ctx.save();
            if (min.flashTimer > 0) ctx.globalAlpha = 0.55;

            if (bossState.media.minion.ready && bossState.media.minion.img) {
                ctx.drawImage(bossState.media.minion.img, min.x, min.y, min.width, min.height);
            } else {
                const cx = min.x + min.width * 0.5;
                const wobble = Math.sin(min.animTick) * 2;

                ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                ctx.beginPath();
                ctx.ellipse(cx, min.y + min.height, min.width * 0.42, 4, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = minCfg.bodyColor || '#dc2626';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2;
                drawBox(ctx, min.x + 2, min.y + 4 + wobble, min.width - 4, min.height - 8, 8);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = minCfg.visorColor || '#fde047';
                drawBox(ctx, min.x + 7, min.y + min.height * 0.48 + wobble, min.width - 14, 7, 3);
                ctx.fill();
            }

            if (min.maxHp > (sCfg.damage || 15)) {
                const barW = min.width;
                const pct = Math.max(0, min.hp / min.maxHp);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                ctx.fillRect(min.x, min.y - 6, barW, 3.5);
                ctx.fillStyle = '#f97316';
                ctx.fillRect(min.x, min.y - 6, barW * pct, 3.5);
            }
            ctx.restore();
        }
// ================= PARTE 11 DE 12 (js/bosslvl2.js) =================
        // 5. Balas del jugador
        for (let i = 0; i < bossState.playerBullets.length; i++) {
            const b = bossState.playerBullets[i];
            ctx.save();
            if (bossState.media.playerShot.ready && bossState.media.playerShot.img) {
                ctx.drawImage(bossState.media.playerShot.img, b.x - b.width * 0.5, b.y - b.height * 0.5, b.width, b.height);
            } else {
                ctx.fillStyle = sCfg.color || '#38bdf8';
                drawBox(ctx, b.x - b.width * 0.5, b.y - b.height * 0.5, b.width, b.height, 4);
                ctx.fill();

                ctx.fillStyle = sCfg.coreColor || '#ffffff';
                drawBox(ctx, b.x - b.width * 0.22, b.y - b.height * 0.38, b.width * 0.44, b.height * 0.76, 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 6. Tanque Jefe
        const x = bossState.x;
        const y = bossState.y;
        const w = bossState.width;
        const h = bossState.height;

        ctx.save();
        if (bossState.flashTimer > 0) ctx.globalAlpha = 0.65;

        if (bossState.media.tank.ready && bossState.media.tank.img) {
            ctx.translate(x + w * 0.5, y + h * 0.5);
            if (tCfg.flipY) ctx.scale(1, -1);
            ctx.drawImage(bossState.media.tank.img, -w * 0.5, -h * 0.5, w, h);
        } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            drawBox(ctx, x + 4, y + 6, w, h, 10);
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.fillRect(x, y + 6, 15, h - 12);
            ctx.fillRect(x + w - 15, y + 6, 15, h - 12);

            ctx.fillStyle = '#475569';
            for (let ty = y + 8 + (bossState.treadOffset % 10); ty < y + h - 10; ty += 10) {
                ctx.fillRect(x + 2, ty, 11, 4);
                ctx.fillRect(x + w - 13, ty, 11, 4);
            }

            ctx.fillStyle = '#365314';
            ctx.strokeStyle = '#84cc16';
            ctx.lineWidth = 2;
            drawBox(ctx, x + 12, y + 4, w - 24, h - 8, 8);
            ctx.fill();
            ctx.stroke();

            ctx.save();
            ctx.translate(x + w * 0.5, y + h * 0.48);
            ctx.rotate(bossState.turretAngle - Math.PI / 2);

            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.5;
            ctx.fillRect(-10, 8, 6, 32);
            ctx.strokeRect(-10, 8, 6, 32);
            ctx.fillRect(4, 8, 6, 32);
            ctx.strokeRect(4, 8, 6, 32);

            ctx.fillStyle = '#3f6212';
            ctx.beginPath();
            ctx.arc(0, 0, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, 0, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();

        // 7. Humo y chispas de daño del Tanque
        for (let i = 0; i < bossState.smokeParticles.length; i++) {
            const sp = bossState.smokeParticles[i];
            const alpha = Math.max(0, sp.life / sp.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.fillStyle = sp.isSpark ? '#fde047' : '#1e293b';
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size * (sp.isSpark ? 1 : (1.4 - alpha * 0.4)), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 8. Proyectiles del tanque
        for (let i = 0; i < bossState.bossBullets.length; i++) {
            const bb = bossState.bossBullets[i];
            ctx.save();
            if (bossState.media.bossShot.ready && bossState.media.bossShot.img) {
                ctx.translate(bb.x, bb.y);
                ctx.rotate((bb.angle || Math.PI / 2) - Math.PI / 2);
                ctx.drawImage(bossState.media.bossShot.img, -bb.width * 0.5, -bb.height * 0.5, bb.width, bb.height);
            } else {
                const r = Math.max(bb.width, bb.height) * 0.5;
                ctx.fillStyle = cCfg.color || '#ef4444';
                ctx.beginPath();
                ctx.arc(bb.x, bb.y, r, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = cCfg.coreColor || '#fef08a';
                ctx.beginPath();
                ctx.arc(bb.x, bb.y, r * 0.45, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 9. Barra de vida del Tanque Jefe
        const barW = Math.min(layout.roadWidth - 24, 260);
        const barX = layout.roadLeft + (layout.roadWidth - barW) * 0.5;
        const barY = 14;
        const hpPct = Math.max(0, Math.min(1, bossState.hp / bossState.maxHp));

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
        drawBox(ctx, barX - 4, barY - 4, barW + 8, 34, 6);
        ctx.fill();

        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TANQUE JEFE: ' + Math.ceil(bossState.hp) + ' / ' + bossState.maxHp, barX + barW * 0.5, barY + 7);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(barX, barY + 11, barW, 6);
        ctx.fillStyle = hpPct < 0.35 ? '#ef4444' : '#f59e0b';
        ctx.fillRect(barX, barY + 11, barW * hpPct, 6);

        if (bossState.doubleShotTimer > 0) {
            const maxDur = (BCFG.attacks && BCFG.attacks.supplyCrates && BCFG.attacks.supplyCrates.doubleShotDuration) || 6.0;
            const dPct = Math.min(1, bossState.doubleShotTimer / maxDur);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(barX, barY + 20, barW * dPct, 3.5);
        }
        ctx.restore();

        if (bossState.bannerTimer > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 2;
            const bw = Math.min(layout.roadWidth - 16, 270);
            const bx = layout.roadLeft + (layout.roadWidth - bw) * 0.5;
            drawBox(ctx, bx, 165, bw, 42, 8);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('¡TANQUE JEFE! DISPARA CON [F]', bx + bw * 0.5, 186);
            ctx.restore();
        }

        ctx.restore();
    }

  // ================= PARTE 12 DE 12 (js/bosslvl2.js) =================
    function reset(resumePreviousMusic) {
        bossState.active = false;
        bossState.defeated = false;
        bossState.entering = false;
        bossState.canShoot = false;
        bossState.shootPressed = false;
        bossState.doubleShotTimer = 0;
        bossState.shakeTimer = 0;
        bossState.bossBullets = [];
        bossState.mortarZones = [];
        bossState.minions = [];
        bossState.crates = [];
        bossState.sweepBeams = [];
        bossState.smokeParticles = [];
        bossState.playerBullets = [];
        removeShootButton();
        stopBossMusic(Boolean(resumePreviousMusic));
    }

    function spawn(layout) {
        if (bossState.active || !layout) return;
        bindKeys();

        const maxHp = BCFG.maxHp || 480;
        const tCfg = BCFG.tankSprite || {};
        const cCfg = (BCFG.attacks && BCFG.attacks.cannon) || {};
        const mCfg = (BCFG.attacks && BCFG.attacks.mortar) || {};
        const minCfg = (BCFG.attacks && BCFG.attacks.minions) || {};
        const crCfg = (BCFG.attacks && BCFG.attacks.supplyCrates) || {};

        bossState.active = true;
        bossState.defeated = false;
        bossState.entering = true;
        bossState.width = Math.min(tCfg.width || 104, layout.roadWidth * 0.36);
        bossState.height = Math.round(bossState.width * ((tCfg.height || 90) / (tCfg.width || 104)));
        bossState.x = layout.roadLeft + (layout.roadWidth - bossState.width) * 0.5;
        bossState.y = -bossState.height - 20;
        bossState.targetY = 54;
        bossState.dir = Math.random() < 0.5 ? -1 : 1;
        bossState.hp = maxHp;
        bossState.maxHp = maxHp;
        bossState.flashTimer = 0;
        bossState.bannerTimer = 2.6;
        bossState.shakeTimer = 0;
        bossState.doubleShotTimer = 0;
        bossState.attack1Timer = cCfg.interval || 1.25;
        bossState.attack2Timer = mCfg.interval || 2.8;
        bossState.minionTimer = minCfg.interval || 3.6;
        bossState.crateTimer = crCfg.interval || 6.5;
        bossState.sweepTimer = 2.5;
        bossState.bossBullets = [];
        bossState.mortarZones = [];
        bossState.minions = [];
        bossState.crates = [];
        bossState.sweepBeams = [];
        bossState.smokeParticles = [];
        bossState.playerBullets = [];
        bossState.canShoot = true;
        bossState.fireCooldown = 0;

        createShootButton();
        startBossMusic();
    }

    function update(dt, layout, height, state, helpers) {
        if (!bossState.active) return { active: false, defeated: false };

        const p = state.player;
        const minX = layout.roadLeft + 8;
        const maxX = layout.roadLeft + layout.roadWidth - bossState.width - 8;
        const enraged = bossState.hp <= bossState.maxHp * (BCFG.enrageHpRatio || 0.5);

        if (bossState.bannerTimer > 0) bossState.bannerTimer = Math.max(0, bossState.bannerTimer - dt);
        if (bossState.flashTimer > 0) bossState.flashTimer = Math.max(0, bossState.flashTimer - dt);
        if (bossState.shakeTimer > 0) bossState.shakeTimer = Math.max(0, bossState.shakeTimer - dt);
        bossState.treadOffset = (bossState.treadOffset + dt * 65) % 16;

        if (enraged && Math.random() < dt * 18) {
            spawnSmoke(bossState.x + bossState.width * 0.5, bossState.y + bossState.height * 0.35, Math.random() < 0.3);
        }
        for (let i = bossState.smokeParticles.length - 1; i >= 0; i--) {
            const sp = bossState.smokeParticles[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.life -= dt;
            if (sp.life <= 0) bossState.smokeParticles.splice(i, 1);
        }

        if (bossState.entering) {
            bossState.y += 110 * dt;
            if (bossState.y >= bossState.targetY) {
                bossState.y = bossState.targetY;
                bossState.entering = false;
            }
        } else {
            const mult = enraged ? (BCFG.enrageSpeedMultiplier || 1.45) : 1;
            const latSpeed = (BCFG.lateralSpeed || 185) * mult;
            bossState.x += bossState.dir * latSpeed * dt;

            if (bossState.x <= minX) {
                bossState.x = minX;
                bossState.dir = 1;
            } else if (bossState.x >= maxX) {
                bossState.x = maxX;
                bossState.dir = -1;
            }
        }

        const cx = bossState.x + bossState.width * 0.5;
        const cy = bossState.y + bossState.height * 0.5;
        bossState.turretAngle = Math.atan2((p.y + p.height * 0.5) - cy, (p.x + p.width * 0.5) - cx);

        const isDefeated = updateCombat(dt, layout, height, state, helpers, enraged);
        if (isDefeated) {
            reset(false);
            bossState.defeated = true;
            return { active: false, defeated: true };
        }

        return { active: true, defeated: false };
    }

    preloadAssets();

    const api = {
        isActive: function () { return bossState.active; },
        spawn: spawn,
        update: update,
        draw: drawBoss,
        reset: reset
    };

    window.Level2Boss = api;
    window.bosslvl2 = api;
})();

      