// ================= PARTE 1 DE 5 =================
if (!window._powerupsSingleton) {
    window._powerupsSingleton = true;

    const POWERUP_CONFIG = {
        enabled: true,
        shieldChargesOnPickup: 3,    // +3 de cobertura al recoger el escudo
        speedDurationMs: 8000,       // 8 segundos de velocidad y salto extra
        speedMultiplier: 1.4,
        jumpBonus: -2.0,
        hitGraceInvulnFrames: 50,
        itemWidth: 26,
        itemHeight: 26,
        bobAmplitude: 5,
        bobSpeed: 0.0045,
        groundY: 400,
        shieldSpriteSrc: 'assets/objeto2.png',
        speedSpriteSrc: 'assets/mate.png',
        lifeSpriteSrc: 'assets/vida.png',
        fieldColor: '#38bdf8',
        fieldCoreColor: '#e0f2fe',
        warningColor: '#fbbf24',
        showPickupPopup: true,
        popupDurationMs: 950
    };

    const runtime = {
        items: [],
        popups: [],
        shatters: [],
        particles: [],
        shieldCharges: 0,
        speedUntil: 0,
        basePlayerSpeed: null,
        basePlayerJump: null,
        sprites: {
            shield: { img: null, loaded: false },
            speed: { img: null, loaded: false },
            life: { img: null, loaded: false }
        }
    };

    function isLevel2Active() {
        return Boolean(window.isLevel2Active || window.currentGameLevel === 2);
    }

    function loadSingleSprite(slot, src) {
        slot.loaded = false;
        slot.img = null;
        const cleanSrc = (src || '').trim();
        if (!cleanSrc) return;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            slot.img = img;
            slot.loaded = img.naturalWidth > 0;
        };
        img.onerror = () => {
            slot.img = null;
            slot.loaded = false;
        };
        img.src = cleanSrc;
    }

    function loadAllPowerupSprites() {
        loadSingleSprite(runtime.sprites.shield, POWERUP_CONFIG.shieldSpriteSrc);
        loadSingleSprite(runtime.sprites.speed, POWERUP_CONFIG.speedSpriteSrc);
        loadSingleSprite(runtime.sprites.life, POWERUP_CONFIG.lifeSpriteSrc);
    }

    function getGroundAtX() {
        if (typeof controlledWorldConfig !== 'undefined' && controlledWorldConfig && typeof controlledWorldConfig.groundY === 'number') {
            return controlledWorldConfig.groundY;
        }
        return POWERUP_CONFIG.groundY;
    }

    function spawnEnergyParticles(x, y, count, color, speed = 2.5) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
            const vel = speed * (0.6 + Math.random() * 0.7);
            runtime.particles.push({
                x,
                y,
                vx: Math.cos(angle) * vel,
                vy: Math.sin(angle) * vel,
                size: 2 + Math.random() * 2.5,
                alpha: 1,
                decay: 0.03 + Math.random() * 0.02,
                color
            });
        }
    }

  // ================= PARTE 2 DE 5 =================
    function spawnPowerupsForLevel() {
        runtime.items.length = 0;
        runtime.popups.length = 0;
        runtime.shatters.length = 0;
        runtime.particles.length = 0;
        runtime.shieldCharges = 0;
        runtime.speedUntil = 0;

        const p = window.player || (typeof player !== 'undefined' ? player : null);
        if (p && runtime.basePlayerSpeed !== null) {
            p.speed = runtime.basePlayerSpeed;
            p.jumpPower = runtime.basePlayerJump;
        }

        if (!POWERUP_CONFIG.enabled || isLevel2Active()) return;

        const lw = typeof window.levelWidth === 'number' && window.levelWidth > 800
            ? window.levelWidth
            : (typeof levelWidth === 'number' && levelWidth > 800 ? levelWidth : 4800);

        const startX = 520;
        const endX = Math.max(startX + 900, lw - 650);
        const types = ['shield', 'speed', 'life'].sort(() => Math.random() - 0.5);
        const step = (endX - startX) / (types.length + 1);
        const plats = window.platforms || (typeof platforms !== 'undefined' ? platforms : null);

        for (let i = 0; i < types.length; i++) {
            const jitter = (Math.random() - 0.5) * Math.min(180, step * 0.3);
            const x = Math.round(startX + step * (i + 1) + jitter);
            const ground = getGroundAtX();
            let y = ground - POWERUP_CONFIG.itemHeight - 16;

            if (Array.isArray(plats)) {
                for (let j = 0; j < plats.length; j++) {
                    const plat = plats[j];
                    if (
                        plat &&
                        typeof plat.x === 'number' &&
                        typeof plat.y === 'number' &&
                        typeof plat.width === 'number' &&
                        x + POWERUP_CONFIG.itemWidth > plat.x &&
                        x < plat.x + plat.width &&
                        plat.y < ground - 20
                    ) {
                        y = plat.y - POWERUP_CONFIG.itemHeight - 14;
                        break;
                    }
                }
            }

            runtime.items.push({
                id: `pw_${types[i]}_${i}`,
                type: types[i],
                x,
                baseY: y,
                y,
                width: POWERUP_CONFIG.itemWidth,
                height: POWERUP_CONFIG.itemHeight,
                collected: false,
                phase: i * 1.4
            });
        }
    }

    function addPickupPopup(x, y, text, color, now) {
        if (!POWERUP_CONFIG.showPickupPopup) return;
        runtime.popups.push({
            x,
            y,
            text,
            color,
            expiresAt: now + POWERUP_CONFIG.popupDurationMs
        });
    }

    function addShatterEffect(x, y, radius, color, now) {
        runtime.shatters.push({
            x,
            y,
            radius,
            color,
            expiresAt: now + 340
        });
    }


  // ================= PARTE 3 DE 5 =================
    function applyPickedItem(type, now) {
        const p = window.player || (typeof player !== 'undefined' ? player : null);
        const cx = p ? p.x + (p.width || 32) * 0.5 : 100;
        const cy = p ? p.y + (p.height || 32) * 0.5 : 300;

        if (type === 'shield') {
            runtime.shieldCharges = Math.max(1, POWERUP_CONFIG.shieldChargesOnPickup || 3);
            if (p) p.forceFieldCharges = runtime.shieldCharges;
            spawnEnergyParticles(cx, cy, 16, POWERUP_CONFIG.fieldCoreColor, 3.2);
            addShatterEffect(cx, cy, 32, POWERUP_CONFIG.fieldColor, now);
            addPickupPopup(cx, cy - 22, `FUERO GREMIAL +${runtime.shieldCharges}`, POWERUP_CONFIG.fieldCoreColor, now);
        } else if (type === 'speed') {
            if (p) {
                if (runtime.basePlayerSpeed === null) runtime.basePlayerSpeed = p.speed || 4.5;
                if (runtime.basePlayerJump === null) runtime.basePlayerJump = p.jumpPower || -12.5;
                p.speed = runtime.basePlayerSpeed * POWERUP_CONFIG.speedMultiplier;
                p.jumpPower = runtime.basePlayerJump + POWERUP_CONFIG.jumpBonus;
            }
            runtime.speedUntil = now + POWERUP_CONFIG.speedDurationMs;
            spawnEnergyParticles(cx, cy, 14, '#4ade80', 3.0);
            addPickupPopup(cx, cy - 22, '¡MATE ENERGIZANTE!', '#86efac', now);
        } else if (type === 'life') {
            spawnEnergyParticles(cx, cy, 14, '#f87171', 3.0);
            if (typeof lives === 'number' && lives < 3) {
                lives++;
                if (typeof updateHUD === 'function') updateHUD();
                addPickupPopup(cx, cy - 22, '+1 VIDA EXTRA', '#fca5a5', now);
            } else {
                if (typeof window.addScore === 'function') window.addScore(500);
                addPickupPopup(cx, cy - 22, 'VIDA LLENA +500 PTS', '#fde047', now);
            }
        }
    }

    function tryAbsorbHitWithForceField() {
        if (!POWERUP_CONFIG.enabled || isLevel2Active() || runtime.shieldCharges <= 0) return false;

        const p = window.player || (typeof player !== 'undefined' ? player : null);
        const canvasH = (typeof canvas !== 'undefined' && canvas && canvas.height) ? canvas.height : 450;
        if (p && typeof p.y === 'number' && p.y > canvasH) return false;

        const now = performance.now();
        runtime.shieldCharges = Math.max(0, runtime.shieldCharges - 1);

        if (p) {
            p.forceFieldCharges = runtime.shieldCharges;
            p.invulnerable = Math.max(p.invulnerable || 0, POWERUP_CONFIG.hitGraceInvulnFrames || 50);
        }

        const cx = p ? p.x + (p.width || 32) * 0.5 : 100;
        const cy = p ? p.y + (p.height || 32) * 0.5 : 320;

        if (runtime.shieldCharges > 0) {
            const color = runtime.shieldCharges === 1 ? POWERUP_CONFIG.warningColor : POWERUP_CONFIG.fieldCoreColor;
            spawnEnergyParticles(cx, cy, 12, color, 2.8);
            addShatterEffect(cx, cy, 30, color, now);
            addPickupPopup(cx, cy - 20, `COBERTURA: ${runtime.shieldCharges} RESTA${runtime.shieldCharges > 1 ? 'N' : ''}`, color, now);
        } else {
            spawnEnergyParticles(cx, cy, 20, '#f87171', 3.6);
            addShatterEffect(cx, cy, 40, '#f87171', now);
            addPickupPopup(cx, cy - 20, 'SIN COBERTURA', '#f87171', now);
        }

        return true;
    }
// ================= PARTE 4 DE 5 =================
    function updatePowerups() {
        if (!POWERUP_CONFIG.enabled || isLevel2Active()) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) {
            runtime.shieldCharges = 0;
            runtime.speedUntil = 0;
            return;
        }

        const now = performance.now();
        const p = window.player || (typeof player !== 'undefined' ? player : null);

        if (runtime.items.length === 0) {
            spawnPowerupsForLevel();
        }

        if (runtime.speedUntil > 0) {
            if (now >= runtime.speedUntil) {
                runtime.speedUntil = 0;
                if (p && runtime.basePlayerSpeed !== null) {
                    p.speed = runtime.basePlayerSpeed;
                    p.jumpPower = runtime.basePlayerJump;
                }
            } else if (p && Math.abs(p.vx || 0) > 0.5 && Math.random() < 0.45) {
                spawnEnergyParticles(p.x + p.width * 0.5, p.y + p.height * 0.75, 1, '#4ade80', 1.1);
            }
        }

        for (let i = runtime.popups.length - 1; i >= 0; i--) {
            if (now >= runtime.popups[i].expiresAt) runtime.popups.splice(i, 1);
        }
        for (let i = runtime.shatters.length - 1; i >= 0; i--) {
            if (now >= runtime.shatters[i].expiresAt) runtime.shatters.splice(i, 1);
        }
        for (let i = runtime.particles.length - 1; i >= 0; i--) {
            const pt = runtime.particles[i];
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.alpha -= pt.decay;
            if (pt.alpha <= 0) runtime.particles.splice(i, 1);
        }

        for (let i = 0; i < runtime.items.length; i++) {
            const item = runtime.items[i];
            if (item.collected) continue;

            item.y = item.baseY + Math.sin(now * POWERUP_CONFIG.bobSpeed + item.phase) * POWERUP_CONFIG.bobAmplitude;

            const hit = p && (typeof checkCollision === 'function'
                ? checkCollision(p, item)
                : (p.x < item.x + item.width && p.x + p.width > item.x && p.y < item.y + item.height && p.y + p.height > item.y));

            if (hit) {
                item.collected = true;
                applyPickedItem(item.type, now);
            }
        }
    }

    function drawSingleItem(targetCtx, item, now) {
        const cx = item.x + item.width * 0.5;
        const cy = item.y + item.height * 0.5;
        const r = Math.min(item.width, item.height) * 0.52;
        const theme = item.type === 'speed' ? '74, 222, 128' : (item.type === 'life' ? '248, 113, 113' : '56, 189, 248');

        targetCtx.save();
        targetCtx.translate(cx, cy);

        targetCtx.fillStyle = `rgba(${theme}, ${0.22 + 0.14 * Math.sin(now * 0.007 + item.phase)})`;
        targetCtx.beginPath();
        targetCtx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
        targetCtx.fill();

        const sp = runtime.sprites[item.type];
        if (sp && sp.loaded && sp.img) {
            targetCtx.drawImage(sp.img, -item.width * 0.5, -item.height * 0.5, item.width, item.height);
        } else {
            targetCtx.fillStyle = `rgba(${theme}, 0.5)`;
            targetCtx.strokeStyle = '#ffffff';
            targetCtx.lineWidth = 2;
            targetCtx.beginPath();
            targetCtx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
            targetCtx.fill();
            targetCtx.stroke();

            targetCtx.fillStyle = '#ffffff';
            targetCtx.font = 'bold 13px sans-serif';
            targetCtx.textAlign = 'center';
            targetCtx.textBaseline = 'middle';
            const symbol = item.type === 'speed' ? '⚡' : (item.type === 'life' ? '♥' : '🛡');
            targetCtx.fillText(symbol, 0, 1);
        }

        targetCtx.restore();
    }

    function drawPlayerForceField(targetCtx, now) {
        if (runtime.shieldCharges <= 0) return;
        const p = window.player || (typeof player !== 'undefined' ? player : null);
        if (!p) return;

        const charges = runtime.shieldCharges;
        const cx = p.x + (p.width || 32) * 0.5;
        const cy = p.y + (p.height || 32) * 0.5;
        const r = Math.max(p.width || 32, p.height || 32) * 0.78 + Math.sin(now * 0.01) * 1.8;

        const isCritical = charges === 1;
        const mainColor = isCritical ? '251, 191, 36' : (charges >= 3 ? '56, 189, 248' : '14, 165, 233');
        const coreHex = isCritical ? '#fef08a' : '#e0f2fe';

        targetCtx.save();

        const grad = targetCtx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
        grad.addColorStop(0, `rgba(${mainColor}, 0.04)`);
        grad.addColorStop(0.7, `rgba(${mainColor}, 0.16)`);
        grad.addColorStop(1, `rgba(${mainColor}, 0.42)`);

        targetCtx.fillStyle = grad;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.strokeStyle = `rgba(${mainColor}, ${isCritical ? (0.55 + 0.35 * Math.sin(now * 0.025)) : 0.85})`;
        targetCtx.lineWidth = charges >= 3 ? 2.6 : 2;
        if (isCritical) targetCtx.setLineDash([6, 4]);
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.setLineDash([]);

        targetCtx.save();
        targetCtx.translate(cx, cy);
        targetCtx.rotate(now * 0.0035);
        targetCtx.strokeStyle = `rgba(${mainColor}, 0.45)`;
        targetCtx.lineWidth = 1.4;
        targetCtx.setLineDash([8, 6]);
        targetCtx.beginPath();
        targetCtx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.restore();

        const orbitRadius = r + 5;
        const baseAngle = now * 0.0045;
        for (let i = 0; i < charges; i++) {
            const angle = baseAngle + (Math.PI * 2 * i) / charges;
            const ox = cx + Math.cos(angle) * orbitRadius;
            const oy = cy + Math.sin(angle) * orbitRadius;

            targetCtx.fillStyle = `rgba(${mainColor}, 0.4)`;
            targetCtx.beginPath();
            targetCtx.arc(ox, oy, 5.5, 0, Math.PI * 2);
            targetCtx.fill();

            targetCtx.fillStyle = coreHex;
            targetCtx.beginPath();
            targetCtx.arc(ox, oy, 2.8, 0, Math.PI * 2);
            targetCtx.fill();
        }

        targetCtx.restore();
    }
// ================= PARTE 5 DE 5 =================
    function drawPowerups(targetCtx) {
        if (!POWERUP_CONFIG.enabled || !targetCtx || isLevel2Active()) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) return;

        const now = performance.now();
        const p = window.player || (typeof player !== 'undefined' ? player : null);

        for (let i = 0; i < runtime.items.length; i++) {
            if (!runtime.items[i].collected) drawSingleItem(targetCtx, runtime.items[i], now);
        }

        drawPlayerForceField(targetCtx, now);

        if (p && runtime.speedUntil > now) {
            const ratio = (runtime.speedUntil - now) / POWERUP_CONFIG.speedDurationMs;
            targetCtx.fillStyle = 'rgba(15, 23, 42, 0.7)';
            targetCtx.fillRect(p.x, p.y - 10, p.width, 4);
            targetCtx.fillStyle = '#4ade80';
            targetCtx.fillRect(p.x, p.y - 10, p.width * ratio, 4);
        }

        for (let i = 0; i < runtime.particles.length; i++) {
            const pt = runtime.particles[i];
            targetCtx.save();
            targetCtx.globalAlpha = Math.max(0, pt.alpha);
            targetCtx.fillStyle = pt.color;
            targetCtx.beginPath();
            targetCtx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            targetCtx.fill();
            targetCtx.restore();
        }

        for (let i = 0; i < runtime.shatters.length; i++) {
            const s = runtime.shatters[i];
            const left = Math.max(0, (s.expiresAt - now) / 340);
            targetCtx.save();
            targetCtx.strokeStyle = s.color || '#bae6fd';
            targetCtx.globalAlpha = left;
            targetCtx.lineWidth = 2.5 * left;
            targetCtx.beginPath();
            targetCtx.arc(s.x, s.y, s.radius * (1.4 - left * 0.4), 0, Math.PI * 2);
            targetCtx.stroke();
            targetCtx.restore();
        }

        for (let i = 0; i < runtime.popups.length; i++) {
            const pop = runtime.popups[i];
            const ratio = Math.max(0, (pop.expiresAt - now) / POWERUP_CONFIG.popupDurationMs);
            targetCtx.save();
            targetCtx.globalAlpha = ratio;
            targetCtx.font = 'bold 12px sans-serif';
            targetCtx.textAlign = 'center';
            targetCtx.fillStyle = pop.color || '#ffffff';
            targetCtx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y - (1 - ratio) * 26));
            targetCtx.restore();
        }
    }

    window.drawPowerups = drawPowerups;
    loadAllPowerupSprites();

    function attachHooks() {
        if (typeof window.loseLife === 'function' && !window.loseLife._forceFieldHooked) {
            const origLoseLife = window.loseLife;
            window.loseLife = function (...args) {
                if (tryAbsorbHitWithForceField()) return;
                return origLoseLife.apply(this, args);
            };
            window.loseLife._forceFieldHooked = true;
        }
        if (typeof window.initLevel === 'function' && !window.initLevel._powerupsHooked) {
            const origInit = window.initLevel;
            window.initLevel = function (...args) {
                const res = origInit.apply(this, args);
                spawnPowerupsForLevel();
                return res;
            };
            window.initLevel._powerupsHooked = true;
        }
        if (typeof window.update === 'function' && !window.update._powerupsHooked) {
            const origUpdate = window.update;
            window.update = function (...args) {
                const res = origUpdate.apply(this, args);
                updatePowerups();
                return res;
            };
            window.update._powerupsHooked = true;
        }
    }

    attachHooks();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', attachHooks, { once: true });
    }
}


  
  