if (!window._powerupsSingleton) {
    window._powerupsSingleton = true;

    const powerupConfig = {
        enabled: true,
        spawnCount: 2,
        shieldChargesOnPickup: 2,
        hitGraceInvulnFrames: 45,
        itemWidth: 24,
        itemHeight: 24,
        bobAmplitude: 4,
        bobSpeed: 0.004,
        groundY: 400,
        shieldSpriteSrc: 'assets/objeto2.png',
        externalConfigUrl: '',
        fieldColor: '#38bdf8',
        fieldCoreColor: '#bae6fd',
        itemColor: '#38bdf8',
        showPickupPopup: true,
        popupDurationMs: 850
    };

    const powerupRuntime = {
        items: [],
        popups: [],
        shatters: [],
        shieldCharges: 0,
        shieldSprite: { img: new Image(), loaded: false },
        lastUpdateAt: 0,
        lastDrawAt: 0
    };

    function loadShieldSprite() {
        powerupRuntime.shieldSprite.loaded = false;
        const src = (powerupConfig.shieldSpriteSrc || '').trim();
        if (!src) return;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            powerupRuntime.shieldSprite.img = img;
            powerupRuntime.shieldSprite.loaded = true;
        };
        img.onerror = () => {
            powerupRuntime.shieldSprite.loaded = false;
        };
        img.src = src;
    }

    function applyExternalObjectConfig(ext) {
        if (!ext || typeof ext !== 'object') return;
        for (const k of Object.keys(ext)) {
            if (Object.prototype.hasOwnProperty.call(powerupConfig, k)) {
                powerupConfig[k] = ext[k];
            }
        }
        loadShieldSprite();
    }

    function loadExternalConfigIfNeeded() {
        if (window.POWERUP_EXTERNAL_CONFIG) {
            applyExternalObjectConfig(window.POWERUP_EXTERNAL_CONFIG);
        }

        const url = (powerupConfig.externalConfigUrl || '').trim();
        if (!url || typeof fetch !== 'function') return;

        fetch(url)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data) applyExternalObjectConfig(data);
            })
            .catch(() => {});
    }

    function getGroundAtX(x) {
        if (typeof controlledWorldConfig !== 'undefined' && controlledWorldConfig && typeof controlledWorldConfig.groundY === 'number') {
            return controlledWorldConfig.groundY;
        }
        return powerupConfig.groundY;
    }

    function spawnPowerupsForLevel() {
        powerupRuntime.items = [];
        powerupRuntime.popups = [];
        powerupRuntime.shatters = [];
        powerupRuntime.shieldCharges = 0;

        if (!powerupConfig.enabled) return;

        const lw = typeof levelWidth === 'number' && levelWidth > 800 ? levelWidth : 3600;
        const startX = 650;
        const endX = Math.max(startX + 600, lw - 600);
        const maxAllowed = Math.max(1, Math.min(2, powerupConfig.spawnCount || 2));
        const count = Math.random() < 0.5 ? 1 : maxAllowed;
        const step = (endX - startX) / (count + 1);

        for (let i = 0; i < count; i++) {
            const jitter = (Math.random() - 0.5) * Math.min(240, step * 0.45);
            const x = Math.round(startX + step * (i + 1) + jitter);
            let y = getGroundAtX(x) - powerupConfig.itemHeight - 14;

            if (typeof platforms !== 'undefined' && Array.isArray(platforms)) {
                const candidate = platforms.find(
                    (p) =>
                        p &&
                        typeof p.x === 'number' &&
                        typeof p.y === 'number' &&
                        typeof p.width === 'number' &&
                        x + powerupConfig.itemWidth > p.x &&
                        x < p.x + p.width &&
                        p.y < getGroundAtX(x) - 20
                );
                if (candidate) {
                    y = candidate.y - powerupConfig.itemHeight - 12;
                }
            }

            powerupRuntime.items.push({
                id: `shield_pw_${i}`,
                type: 'shield',
                x,
                baseY: y,
                y,
                width: powerupConfig.itemWidth,
                height: powerupConfig.itemHeight,
                collected: false,
                phase: i * 1.25
            });
        }
    }

    function addPickupPopup(x, y, text, color, now) {
        if (!powerupConfig.showPickupPopup) return;
        powerupRuntime.popups.push({
            x,
            y,
            text,
            color,
            createdAt: now,
            expiresAt: now + powerupConfig.popupDurationMs
        });
    }

    function addShatterEffect(x, y, radius, now) {
        powerupRuntime.shatters.push({
            x,
            y,
            radius,
            expiresAt: now + 320
        });
    }

    function activateForceField(now) {
        powerupRuntime.shieldCharges = Math.max(1, powerupConfig.shieldChargesOnPickup || 2);
        if (typeof player !== 'undefined' && player && typeof player === 'object') {
            player.forceFieldCharges = powerupRuntime.shieldCharges;
        }
        const px = typeof player !== 'undefined' && player && typeof player.x === 'number'
            ? player.x + (player.width || 32) / 2
            : 100;
        const py = typeof player !== 'undefined' && player && typeof player.y === 'number'
            ? player.y
            : 300;
        addPickupPopup(px, py - 10, `FUERO GREMIAL ${powerupRuntime.shieldCharges}`, powerupConfig.fieldColor, now);
    }

    function tryAbsorbHitWithForceField() {
        if (!powerupConfig.enabled) return false;
        if (powerupRuntime.shieldCharges <= 0) return false;

        const now = performance.now();
        powerupRuntime.shieldCharges = Math.max(0, powerupRuntime.shieldCharges - 1);

        if (typeof player !== 'undefined' && player && typeof player === 'object') {
            player.forceFieldCharges = powerupRuntime.shieldCharges;
            const currentInv = typeof player.invulnerable === 'number' ? player.invulnerable : 0;
            player.invulnerable = Math.max(currentInv, powerupConfig.hitGraceInvulnFrames || 45);
        }

        const cx = typeof player !== 'undefined' && player && typeof player.x === 'number'
            ? player.x + (player.width || 32) / 2
            : 100;
        const cy = typeof player !== 'undefined' && player && typeof player.y === 'number'
            ? player.y + (player.height || 32) / 2
            : 320;

        if (powerupRuntime.shieldCharges > 0) {
            addPickupPopup(cx, cy - 18, `FUERO GREMIAL (${powerupRuntime.shieldCharges} RESTA)`, powerupConfig.fieldCoreColor, now);
        } else {
            addShatterEffect(cx, cy, 34, now);
            addPickupPopup(cx, cy - 18, 'ANO SIN COBERTURA', '#f87171', now);
        }

        return true;
    }

    function overlapsPlayer(item) {
        if (typeof player === 'undefined' || !player) return false;
        if (typeof checkCollision === 'function') {
            try {
                if (checkCollision(player, item)) return true;
            } catch (e) {}
        }

        const px = typeof player.x === 'number' ? player.x : 0;
        const py = typeof player.y === 'number' ? player.y : 0;
        const pw = typeof player.width === 'number' ? player.width : 32;
        const ph = typeof player.height === 'number' ? player.height : 32;

        return (
            px < item.x + item.width &&
            px + pw > item.x &&
            py < item.y + item.height &&
            py + ph > item.y
        );
    }

    function updatePowerups() {
        if (!powerupConfig.enabled) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) {
            powerupRuntime.shieldCharges = 0;
            return;
        }

        const now = performance.now();
        if (now - powerupRuntime.lastUpdateAt < 2) return;
        powerupRuntime.lastUpdateAt = now;

        if (!powerupRuntime.items.length) {
            spawnPowerupsForLevel();
        }

        powerupRuntime.popups = powerupRuntime.popups.filter((p) => now < p.expiresAt);
        powerupRuntime.shatters = powerupRuntime.shatters.filter((s) => now < s.expiresAt);

        for (const item of powerupRuntime.items) {
            if (item.collected) continue;

            item.y = item.baseY + Math.sin(now * powerupConfig.bobSpeed + item.phase) * powerupConfig.bobAmplitude;

            if (overlapsPlayer(item)) {
                item.collected = true;
                activateForceField(now);
            }
        }
    }

    function drawShieldItemFallback(c, item, now) {
        const cx = item.x + item.width / 2;
        const cy = item.y + item.height / 2;
        const r = Math.min(item.width, item.height) * 0.45;
        const pulse = 0.25 + 0.12 * Math.sin(now * 0.008 + item.phase);

        c.save();
        c.translate(cx, cy);

        c.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        c.beginPath();
        c.arc(0, 0, r * 1.35, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = 'rgba(14, 165, 233, 0.35)';
        c.strokeStyle = powerupConfig.fieldCoreColor;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(-r * 0.18, -r * 0.18, r * 0.52, Math.PI * 0.9, Math.PI * 1.75);
        c.stroke();

        c.restore();
    }

    function drawPlayerForceField(targetCtx, now) {
        if (powerupRuntime.shieldCharges <= 0) return;
        if (typeof player === 'undefined' || !player) return;

        const px = typeof player.x === 'number' ? player.x : 0;
        const py = typeof player.y === 'number' ? player.y : 0;
        const pw = typeof player.width === 'number' ? player.width : 32;
        const ph = typeof player.height === 'number' ? player.height : 32;

        const cx = px + pw / 2;
        const cy = py + ph / 2;
        const baseRadius = Math.max(pw, ph) * 0.72;
        const breathe = Math.sin(now * 0.012) * 1.5;
        const r = baseRadius + breathe;

        targetCtx.save();

        const grad = targetCtx.createRadialGradient(
            cx - r * 0.25,
            cy - r * 0.25,
            r * 0.15,
            cx,
            cy,
            r
        );
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.08)');
        grad.addColorStop(0.75, 'rgba(56, 189, 248, 0.18)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.42)');

        targetCtx.fillStyle = grad;
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.strokeStyle = powerupRuntime.shieldCharges >= 2
            ? powerupConfig.fieldCoreColor
            : 'rgba(125, 211, 252, 0.75)';
        targetCtx.lineWidth = powerupRuntime.shieldCharges >= 2 ? 2.4 : 1.6;
        targetCtx.setLineDash(powerupRuntime.shieldCharges === 1 ? [6, 4] : []);
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.setLineDash([]);

        targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        targetCtx.lineWidth = 1.5;
        targetCtx.lineCap = 'round';
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r * 0.82, -Math.PI * 0.85, -Math.PI * 0.35);
        targetCtx.stroke();

        targetCtx.restore();
    }

    function drawPowerups(targetCtx) {
        if (!powerupConfig.enabled || !targetCtx) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) return;

        const now = performance.now();
        if (now - powerupRuntime.lastDrawAt < 2) return;
        powerupRuntime.lastDrawAt = now;

        const sp = powerupRuntime.shieldSprite;
        const hasPng = sp.loaded && sp.img && sp.img.complete && sp.img.naturalWidth > 0;

        for (const item of powerupRuntime.items) {
            if (item.collected) continue;

            if (hasPng) {
                targetCtx.save();
                targetCtx.drawImage(
                    sp.img,
                    Math.round(item.x),
                    Math.round(item.y),
                    item.width,
                    item.height
                );
                targetCtx.restore();
            } else {
                drawShieldItemFallback(targetCtx, item, now);
            }
        }

        drawPlayerForceField(targetCtx, now);

        for (const s of powerupRuntime.shatters) {
            const left = Math.max(0, (s.expiresAt - now) / 320);
            targetCtx.save();
            targetCtx.strokeStyle = `rgba(186, 230, 253, ${left})`;
            targetCtx.lineWidth = 2.5;
            targetCtx.beginPath();
            targetCtx.arc(s.x, s.y, s.radius * (1.35 - left * 0.35), 0, Math.PI * 2);
            targetCtx.stroke();
            targetCtx.restore();
        }

        for (const p of powerupRuntime.popups) {
            const ratio = Math.max(0, (p.expiresAt - now) / powerupConfig.popupDurationMs);
            const rise = (1 - ratio) * 24;
            targetCtx.save();
            targetCtx.globalAlpha = ratio;
            targetCtx.font = 'bold 12px sans-serif';
            targetCtx.textAlign = 'center';
            targetCtx.fillStyle = p.color || '#ffffff';
            targetCtx.fillText(p.text, Math.round(p.x), Math.round(p.y - rise));
            targetCtx.restore();
        }
    }

    window.setPowerupSources = function (opts = {}) {
        if (typeof opts.shieldSpriteSrc === 'string') {
            powerupConfig.shieldSpriteSrc = opts.shieldSpriteSrc;
        }
        if (typeof opts.externalConfigUrl === 'string') {
            powerupConfig.externalConfigUrl = opts.externalConfigUrl;
        }
        if (typeof opts.spawnCount === 'number') {
            powerupConfig.spawnCount = opts.spawnCount;
        }
        if (typeof opts.shieldChargesOnPickup === 'number') {
            powerupConfig.shieldChargesOnPickup = opts.shieldChargesOnPickup;
        }
        loadShieldSprite();
        loadExternalConfigIfNeeded();
    };

    loadExternalConfigIfNeeded();
    loadShieldSprite();

    (function hookPowerups() {
        function tryHook() {
            if (typeof loseLife === 'function' && !loseLife._forceFieldHooked) {
                const origLoseLife = loseLife;
                window.loseLife = function () {
                    if (tryAbsorbHitWithForceField()) {
                        return;
                    }
                    return origLoseLife.apply(this, arguments);
                };
                window.loseLife._forceFieldHooked = true;
            }

            if (typeof initLevel === 'function' && !initLevel._powerupsHooked) {
                const origInit = initLevel;
                window.initLevel = function () {
                    const res = origInit.apply(this, arguments);
                    spawnPowerupsForLevel();
                    return res;
                };
                window.initLevel._powerupsHooked = true;
            }

            if (typeof update === 'function' && !update._powerupsHooked) {
                const origUpdate = update;
                window.update = function () {
                    const res = origUpdate.apply(this, arguments);
                    updatePowerups();
                    return res;
                };
                window.update._powerupsHooked = true;
            }

            if (typeof draw === 'function' && !draw._powerupsHooked) {
                const origDraw = draw;
                window.draw = function () {
                    const res = origDraw.apply(this, arguments);
                    if (typeof ctx !== 'undefined' && ctx && typeof cameraX !== 'undefined') {
                        ctx.save();
                        ctx.translate(-cameraX, 0);
                        drawPowerups(ctx);
                        ctx.restore();
                    }
                    return res;
                };
                window.draw._powerupsHooked = true;
            }
        }

        tryHook();
        const id = setInterval(() => {
            tryHook();
            if (
                (!typeof loseLife === 'function' || loseLife._forceFieldHooked) &&
                typeof initLevel === 'function' && initLevel._powerupsHooked &&
                typeof update === 'function' && update._powerupsHooked &&
                typeof draw === 'function' && draw._powerupsHooked
            ) {
                clearInterval(id);
            }
        }, 100);
        setTimeout(() => clearInterval(id), 5000);
    })();
}
