// ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 1/10 (js/level2-engine.js)
// ==========================================
if (!window._level2EngineSingleton) {
    window._level2EngineSingleton = true;

    const CFG = window.LEVEL2_CONFIG || {};

    const state = {
        phase: 'idle', // 'idle' | 'playing' | 'won' | 'lost'
        rafId: null,
        lastTime: 0,
        canvas: null,
        consecutiveLosses: 0,
        lastSpawnLane: -1,
        distance: 0,
        score: 0,
        energy: (CFG.road && CFG.road.maxEnergy) || 100,
        speed: (CFG.road && CFG.road.baseSpeed) || 420,
        roadScroll: 0,
        nextSignDistance: (CFG.assets && CFG.assets.signEveryPx) || 1000,
        signCounter: 0,
        spawnTimer: 0.6,
        pickupTimer: 2.6,
        player: {
            x: 0,
            y: 0,
            width: 42,
            height: 66,
            tilt: 0,
            invulnTimer: 0
        },
        enemies: [],
        pickups: [],
        roadSigns: [],
        particles: [],
        input: {
            left: false,
            right: false,
            boost: false
        },
        media: {
            player: { img: null, ready: false, pattern: null },
            enemies: [],
            road: { img: null, ready: false, pattern: null },
            grass: { img: null, ready: false, pattern: null },
            signs: []
        }
    };

    function resetInputs() {
        state.input.left = false;
        state.input.right = false;
        state.input.boost = false;
    }
// ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 2/10 (js/level2-engine.js)
// ==========================================
    function loadExternalImage(src) {
        const entry = { img: null, ready: false, pattern: null };
        if (!src || typeof src !== 'string' || !src.trim()) return entry;

        const img = new Image();
        img.onload = () => {
            entry.img = img;
            entry.ready = img.naturalWidth > 0;
            entry.pattern = null;
        };
        img.onerror = () => {
            entry.ready = false;
            entry.pattern = null;
        };
        img.src = src.trim();
        entry.img = img;
        return entry;
    }

    function preloadMedia() {
        const assets = CFG.assets || {};
        state.media.player = loadExternalImage(assets.playerSrc);
        state.media.road = loadExternalImage(assets.roadSrc);
        state.media.grass = loadExternalImage(assets.grassSrc);

        const enemySrcs = Array.isArray(assets.enemiesSrc) ? assets.enemiesSrc : [];
        state.media.enemies = [0, 1, 2].map((idx) => loadExternalImage(enemySrcs[idx] || ''));

        const signSrcs = Array.isArray(assets.signSrcs) ? assets.signSrcs : [];
        state.media.signs = signSrcs.map((src) => loadExternalImage(src || ''));
    }

    function getFittedSize(mediaEntry, boxW, boxH) {
        const spCfg = CFG.sprites || {};
        const boost = spCfg.autoFitSmall === false ? 1 : (spCfg.scaleBoost || 1.08);
        if (!mediaEntry || !mediaEntry.ready || !mediaEntry.img || !mediaEntry.img.naturalWidth || !mediaEntry.img.naturalHeight) {
            return { drawW: boxW, drawH: boxH };
        }

        const aspect = mediaEntry.img.naturalWidth / mediaEntry.img.naturalHeight;
        let drawW = boxW * boost;
        let drawH = drawW / aspect;

        const maxW = boxW * (spCfg.maxWidthRatio || 1.25);
        const maxH = boxH * (spCfg.maxHeightRatio || 1.2);

        if (drawH > maxH) {
            drawH = maxH;
            drawW = drawH * aspect;
        }
        if (drawW > maxW) {
            drawW = maxW;
            drawH = drawW / aspect;
        }
        return { drawW, drawH };
    }
// ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 3/10 (js/level2-engine.js)
// ==========================================
    function saveOriginalCanvasMetrics(canvas) {
        if (!canvas || canvas.dataset.l2Saved === '1') return;
        canvas.dataset.l2Saved = '1';
        canvas.dataset.l2OrigW = String(canvas.getAttribute('width') || canvas.width || 800);
        canvas.dataset.l2OrigH = String(canvas.getAttribute('height') || canvas.height || 450);
        canvas.dataset.l2OrigStyleW = canvas.style.width || '';
        canvas.dataset.l2OrigStyleH = canvas.style.height || '';
    }

    function setupCanvas(canvas) {
        saveOriginalCanvasMetrics(canvas);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(320, Math.round(rect.width || canvas.width || 800));
        const height = Math.max(280, Math.round(rect.height || canvas.height || 480));

        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
            canvas.width = width * dpr;
            canvas.height = height * dpr;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, width, height };
    }

    function getTrackLayout(width, height = 600) {
        const roadCfg = CFG.road || {};
        const lanes = roadCfg.lanes || 4;
        const isPortrait = height > width;

        const sidebarWidth = width >= 640 ? 196 : (isPortrait ? 106 : 138);
        const playableWidth = Math.max(190, width - sidebarWidth - 10);
        const defaultRatio = isPortrait ? 0.80 : 0.60;
        const roadWidth = Math.min(playableWidth * (roadCfg.roadWidthRatio || defaultRatio), roadCfg.maxRoadWidth || 440);
        const roadLeft = Math.max(8, (playableWidth - roadWidth) * 0.5 + 5);
        const laneWidth = roadWidth / lanes;
        const sidebarX = width - sidebarWidth;

        return { roadLeft, roadWidth, laneWidth, lanes, sidebarX, sidebarWidth, isPortrait };
    }

    function setLevel1HudHidden(hidden) {
        const targets = document.querySelectorAll(
            '#hud, .hud, #top-hud, .top-hud, #score, #coins, #lives, #lives-count, #hud-lives, .score, .coins, .lives, .lives-counter, [data-hud="lives"]'
        );
        targets.forEach((el) => {
            if (!el || el.closest('#level2-overlay') || el.closest('#main-menu-screen')) return;
            if (hidden) {
                if (el.dataset.l2PrevDisplay === undefined) {
                    el.dataset.l2PrevDisplay = el.style.display || '';
                }
                el.style.setProperty('display', 'none', 'important');
            } else if (el.dataset.l2PrevDisplay !== undefined) {
                if (el.dataset.l2PrevDisplay) {
                    el.style.display = el.dataset.l2PrevDisplay;
                } else {
                    el.style.removeProperty('display');
                }
                delete el.dataset.l2PrevDisplay;
            }
        });
    }

    function removeLevel2Overlay() {
        const ov = document.getElementById('level2-overlay');
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 4/10 (js/level2-engine.js)
// ==========================================
    function resetCanvasAfterLevel2() {
        const canvas =
            state.canvas ||
            document.getElementById('gameCanvas') ||
            document.getElementById('game-canvas') ||
            document.querySelector('canvas');
        if (!canvas) return;

        const origW = parseInt(canvas.dataset.l2OrigW || '800', 10) || 800;
        const origH = parseInt(canvas.dataset.l2OrigH || '450', 10) || 450;

        canvas.width = origW;
        canvas.height = origH;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, origW, origH);
            ctx.restore();
        }

        canvas.style.removeProperty('transform');
        canvas.style.removeProperty('zoom');
        if (canvas.dataset.l2OrigStyleW) {
            canvas.style.width = canvas.dataset.l2OrigStyleW;
        } else {
            canvas.style.removeProperty('width');
        }
        if (canvas.dataset.l2OrigStyleH) {
            canvas.style.height = canvas.dataset.l2OrigStyleH;
        } else {
            canvas.style.removeProperty('height');
        }
        delete canvas.dataset.l2Saved;
    }

    function resetMenuElementScale(el) {
        if (!el) return;
        el.classList.remove('hidden', 'hide', 'd-none', 'invisible');
        el.style.removeProperty('display');
        el.style.removeProperty('visibility');
        el.style.removeProperty('opacity');
        el.style.removeProperty('z-index');
        el.style.removeProperty('transform');
        el.style.removeProperty('zoom');
        el.style.removeProperty('width');
        el.style.removeProperty('height');
    }

    function restoreMainMenuNormalScale() {
        const wrapper = document.querySelector('.game-wrapper');
        if (wrapper) {
            wrapper.style.removeProperty('transform');
            wrapper.style.removeProperty('zoom');
        }

        resetCanvasAfterLevel2();

        const menuCfg = CFG.menu || {};
        const selectors = ['#main-menu-screen'].concat(
            menuCfg.selectors || ['#start-screen', '.start-screen', '#menu-screen', '.menu-screen', '#main-menu', '.main-menu']
        );

        let foundDom = false;
        selectors.forEach((sel) => {
            document.querySelectorAll(sel).forEach((el) => {
                foundDom = true;
                resetMenuElementScale(el);
            });
        });
        return foundDom;
    }

    function returnToMainMenu() {
        window.isLevel2Active = false;
        window.currentGameLevel = 1;
        window.gameRunning = false;
        state.phase = 'idle';
        state.consecutiveLosses = 0;
        resetInputs();

        if (window.Level2Boss) window.Level2Boss.reset(false);

        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }

        removeLevel2Overlay();
        const foundDom = restoreMainMenuNormalScale();
        setLevel1HudHidden(true);

        const menuCfg = CFG.menu || {};
        const fnNames = menuCfg.functionNames || ['showMainMenu'];
        let calledFn = false;

        for (let i = 0; i < fnNames.length; i++) {
            const fn = window[fnNames[i]];
            if (typeof fn === 'function') {
                try {
                    fn.call(window);
                    calledFn = true;
                } catch (_) {}
            }
        }

        restoreMainMenuNormalScale();
        window.dispatchEvent(new Event('resize'));

        setTimeout(() => {
            restoreMainMenuNormalScale();
            if (typeof window.applyFixedBackground === 'function') {
                try {
                    window.applyFixedBackground();
                } catch (_) {}
            }
        }, 50);

        if (!calledFn && !foundDom && menuCfg.reloadIfMenuNotFound) {
            window.location.reload();
        }
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 5/10 (js/level2-engine.js)
// ==========================================
    function spawnEnemy(layout) {
        const { roadLeft, laneWidth, lanes } = layout;

        const blockedLanes = new Set();
        for (let i = 0; i < state.enemies.length; i++) {
            const en = state.enemies[i];
            if (en.y < 130) {
                blockedLanes.add(en.lane);
            }
        }
        if (blockedLanes.size >= Math.max(1, lanes - 1)) {
            state.spawnTimer = 0.22;
            return;
        }

        const availableLanes = [];
        for (let l = 0; l < lanes; l++) {
            if (!blockedLanes.has(l) && (l !== state.lastSpawnLane || lanes <= 2)) {
                availableLanes.push(l);
            }
        }
        const pool = availableLanes.length > 0 ? availableLanes : [Math.floor(Math.random() * lanes)];
        const lane = pool[Math.floor(Math.random() * pool.length)];
        state.lastSpawnLane = lane;

        const type = Math.floor(Math.random() * 3);
        const carW = Math.min(38, laneWidth * 0.60);
        const carH = Math.round(carW * 1.55);
        const startX = roadLeft + lane * laneWidth + (laneWidth - carW) * 0.5;

        const eCfg = CFG.enemies || {};
        const t1 = eCfg.type1Zigzag || { amplitude: 24, frequency: 3.6, speedFactor: 0.52 };
        const t2 = eCfg.type2LaneShift || { lateralSpeed: 135, shiftChancePerSec: 1.35, speedFactor: 0.62 };
        const t3 = eCfg.type3WidePatrol || { lateralSpeed: 120, speedFactor: 0.46 };

        const palette = [
            { main: '#ef4444', accent: '#fecaca', speedFactor: t1.speedFactor },
            { main: '#f59e0b', accent: '#fef08a', speedFactor: t2.speedFactor },
            { main: '#a855f7', accent: '#e9d5ff', speedFactor: t3.speedFactor }
        ][type];

        state.enemies.push({
            type,
            x: startX,
            y: -carH - 24,
            width: carW,
            height: carH,
            baseX: startX,
            lane,
            targetLane: lane,
            phase: Math.random() * Math.PI * 2,
            dir: Math.random() < 0.5 ? -1 : 1,
            shiftCooldown: 0.7 + Math.random() * 0.9,
            speedFactor: palette.speedFactor,
            mainColor: palette.main,
            accentColor: palette.accent
        });
    }

    function spawnPickup(layout) {
        const { roadLeft, laneWidth, lanes } = layout;
        const lane = Math.floor(Math.random() * lanes);
        state.pickups.push({
            x: roadLeft + lane * laneWidth + laneWidth * 0.5,
            y: -28,
            radius: 13,
            pulse: 0
        });
    }

    function spawnRoadSign(layout) {
        const { roadLeft, roadWidth } = layout;
        const assets = CFG.assets || {};
        const labels = Array.isArray(assets.signLabels) && assets.signLabels.length > 0
            ? assets.signLabels
            : ['TRAMO 1000 PX'];

        const signIndex = state.signCounter++;
        const customEntry = state.media.signs[signIndex % Math.max(1, state.media.signs.length || 1)];
        const label = labels[signIndex % labels.length] || `TRAMO ${(signIndex + 1) * 1000} PX`;

        state.roadSigns.push({
            x: roadLeft + roadWidth * 0.5,
            y: -48,
            width: Math.min(roadWidth * 0.64, 190),
            height: 28,
            label,
            customEntry
        });
    }

    function addSparks(x, y, color) {
        for (let i = 0; i < 14; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 75 + Math.random() * 185;
            state.particles.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.35 + Math.random() * 0.25,
                maxLife: 0.6,
                color
            });
        }
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 6/10 (js/level2-engine.js)
// ==========================================
    function updateEnemiesLateral(dt, layout, height) {
        const { roadLeft, roadWidth, laneWidth, lanes } = layout;
        const minX = roadLeft + 6;
        const maxX = roadLeft + roadWidth - 6;
        const eCfg = CFG.enemies || {};

        for (let i = state.enemies.length - 1; i >= 0; i--) {
            const en = state.enemies[i];
            const relSpeed = state.speed - ((CFG.road && CFG.road.baseSpeed) || 420) * en.speedFactor;
            en.y += relSpeed * dt;

            if (en.type === 0) {
                const t1 = eCfg.type1Zigzag || {};
                en.phase += dt * (t1.frequency || 3.6);
                const amp = Math.min(t1.amplitude || 24, laneWidth * 0.45);
                en.x = Math.max(minX, Math.min(maxX - en.width, en.baseX + Math.sin(en.phase) * amp));
            } else if (en.type === 1) {
                const t2 = eCfg.type2LaneShift || {};
                en.shiftCooldown -= dt;
                if (en.y > 20 && en.y < height * 0.72 && en.lane === en.targetLane && en.shiftCooldown <= 0) {
                    en.shiftCooldown = 0.8 + Math.random() * 1.1;
                    if (Math.random() < Math.min(0.95, (t2.shiftChancePerSec || 1.35) * dt * 4)) {
                        const dir = Math.random() < 0.5 ? -1 : 1;
                        const next = en.lane + dir;
                        if (next >= 0 && next < lanes) en.targetLane = next;
                    }
                }
                const targetCenterX = roadLeft + en.targetLane * laneWidth + laneWidth * 0.5;
                const targetX = Math.max(minX, Math.min(maxX - en.width, targetCenterX - en.width * 0.5));
                const diff = targetX - en.x;
                const latSpd = t2.lateralSpeed || 135;
                if (Math.abs(diff) > 1.5) {
                    en.x += Math.sign(diff) * Math.min(Math.abs(diff), latSpd * dt);
                } else {
                    en.x = targetX;
                    en.lane = en.targetLane;
                }
            } else {
                const t3 = eCfg.type3WidePatrol || {};
                const latSpd = t3.lateralSpeed || 120;
                en.x += en.dir * latSpd * dt;
                if (en.x <= minX) {
                    en.x = minX;
                    en.dir = 1;
                } else if (en.x + en.width >= maxX) {
                    en.x = maxX - en.width;
                    en.dir = -1;
                }
            }

            const p = state.player;
            const hit =
                p.x < en.x + en.width - 5 &&
                p.x + p.width > en.x + 5 &&
                p.y < en.y + en.height - 5 &&
                p.y + p.height > en.y + 5;

            if (hit && p.invulnTimer <= 0) {
                p.invulnTimer = (CFG.road && CFG.road.invulnDuration) || 1.05;
                state.energy = Math.max(0, state.energy - ((CFG.road && CFG.road.hitEnergyPenalty) || 25));
                state.speed = ((CFG.road && CFG.road.baseSpeed) || 420) * 0.55;
                addSparks(p.x + p.width * 0.5, p.y + p.height * 0.35, '#facc15');
                state.enemies.splice(i, 1);
                continue;
            }

            if (en.y > height + 110) {
                state.score += 50;
                state.enemies.splice(i, 1);
            }
        }
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 7/10 (js/level2-engine.js)
// ==========================================
    function drawVehicle(ctx, x, y, w, h, mainColor, accentColor, mediaEntry, tilt) {
        ctx.save();
        ctx.translate(x + w * 0.5, y + h * 0.5);
        if (tilt) ctx.rotate(tilt);

        if (mediaEntry && mediaEntry.ready && mediaEntry.img) {
            const { drawW, drawH } = getFittedSize(mediaEntry, w, h);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(mediaEntry.img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
            ctx.restore();
            return;
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.beginPath();
        ctx.roundRect(-w * 0.5 + 2, -h * 0.5 + 4, w, h, 8);
        ctx.fill();

        ctx.fillStyle = '#090d16';
        ctx.fillRect(-w * 0.5 - 2.5, -h * 0.34, 4.5, h * 0.22);
        ctx.fillRect(w * 0.5 - 2, -h * 0.34, 4.5, h * 0.22);
        ctx.fillRect(-w * 0.5 - 2.5, h * 0.14, 4.5, h * 0.22);
        ctx.fillRect(w * 0.5 - 2, h * 0.14, 4.5, h * 0.22);

        const grad = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
        grad.addColorStop(0, accentColor);
        grad.addColorStop(0.4, mainColor);
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 8);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-w * 0.32, -h * 0.20, w * 0.64, h * 0.38, 4);
        ctx.fill();

        ctx.fillStyle = accentColor;
        ctx.fillRect(-2, -h * 0.44, 4, h * 0.88);
        ctx.restore();
    }

    function drawTrackAndSigns(ctx, layout, height, dt) {
        const { roadLeft, roadWidth, laneWidth, lanes } = layout;

        if (state.media.grass.ready && state.media.grass.img) {
            if (!state.media.grass.pattern) {
                state.media.grass.pattern = ctx.createPattern(state.media.grass.img, 'repeat');
            }
            ctx.fillStyle = state.media.grass.pattern || '#14532d';
        } else {
            ctx.fillStyle = '#134e2a';
        }
        ctx.fillRect(0, 0, layout.sidebarX, height);

        const scroll = ((state.roadScroll % 80) + 80) % 80;
        ctx.fillStyle = 'rgba(22, 101, 52, 0.55)';
        for (let y = -80 + scroll; y < height + 80; y += 80) {
            if (roadLeft > 14) ctx.fillRect(4, y, roadLeft - 11, 32);
            const rightStart = roadLeft + roadWidth + 7;
            const rightW = layout.sidebarX - rightStart - 4;
            if (rightW > 8) ctx.fillRect(rightStart, y, rightW, 32);
        }

        if (state.media.road.ready && state.media.road.img) {
            if (!state.media.road.pattern) {
                state.media.road.pattern = ctx.createPattern(state.media.road.img, 'repeat');
            }
            ctx.fillStyle = state.media.road.pattern || '#1e293b';
        } else {
            ctx.fillStyle = '#1e293b';
        }
        ctx.fillRect(roadLeft, 0, roadWidth, height);

        ctx.fillStyle = '#22c55e';
        ctx.fillRect(roadLeft - 4, 0, 4, height);
        ctx.fillRect(roadLeft + roadWidth, 0, 4, height);

        ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
        ctx.lineWidth = 2;
        ctx.setLineDash([26, 38]);
        ctx.lineDashOffset = -scroll;
        for (let l = 1; l < lanes; l++) {
            const lx = roadLeft + l * laneWidth;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, height);
            ctx.stroke();
        }
        ctx.setLineDash([]);

        for (let i = state.roadSigns.length - 1; i >= 0; i--) {
            const s = state.roadSigns[i];
            s.y += state.speed * dt;
            if (s.y > height + 80) {
                state.roadSigns.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.translate(s.x, s.y);
            if (s.customEntry && s.customEntry.ready && s.customEntry.img) {
                const { drawW, drawH } = getFittedSize(s.customEntry, s.width, s.height);
                ctx.drawImage(s.customEntry.img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
            } else {
                ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-s.width * 0.5, -s.height * 0.5, s.width, s.height, 6);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#f8fafc';
                ctx.font = '800 10px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(s.label, 0, 0.5);
            }
            ctx.restore();
        }
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 8/10 (js/level2-engine.js)
// ==========================================
    function drawSideHud(ctx, layout, height) {
        const { sidebarX, sidebarWidth } = layout;
        const compact = sidebarWidth < 130;
        const maxEnergy = (CFG.road && CFG.road.maxEnergy) || 100;
        const bossCfg = window.LEVEL2_BOSS_CONFIG || {};
        const bossEnabled = bossCfg.enabled !== false && Boolean(window.Level2Boss);
        const targetDist = (bossEnabled && bossCfg.spawnDistance) || (CFG.road && CFG.road.targetDistance) || 4500;
        const maxLosses = CFG.maxConsecutiveLosses || 3;

        const energyPct = Math.max(0, Math.min(1, state.energy / maxEnergy));
        const progressPct = Math.max(0, Math.min(1, state.distance / targetDist));

        ctx.save();
        ctx.fillStyle = '#020617';
        ctx.fillRect(sidebarX, 0, sidebarWidth, height);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sidebarX, 0, 2, height);

        const pad = compact ? 7 : 12;
        const innerPad = compact ? 7 : 10;
        const boxW = sidebarWidth - pad * 2;
        let y = compact ? 12 : 16;

        const scoreBoxH = compact ? 64 : 74;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(sidebarX + pad, y, boxW, scoreBoxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = compact ? '800 9px system-ui, sans-serif' : '800 11px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('SCORE', sidebarX + pad + innerPad, y + (compact ? 15 : 18));

        ctx.fillStyle = '#f8fafc';
        ctx.font = compact ? '900 14px system-ui, sans-serif' : '900 17px system-ui, sans-serif';
        ctx.fillText(`${Math.floor(state.score)}`, sidebarX + pad + innerPad, y + (compact ? 31 : 38));

        ctx.fillStyle = '#94a3b8';
        ctx.font = compact ? '700 9px system-ui, sans-serif' : '700 11px system-ui, sans-serif';
        ctx.fillText(`META: ${Math.round(progressPct * 100)}%`, sidebarX + pad + innerPad, y + (compact ? 46 : 56));

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sidebarX + pad + innerPad, y + (compact ? 51 : 61), boxW - innerPad * 2, 5);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sidebarX + pad + innerPad, y + (compact ? 51 : 61), (boxW - innerPad * 2) * progressPct, 5);

        y += scoreBoxH + (compact ? 10 : 14);

        const energyBoxH = compact ? 52 : 62;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = energyPct < 0.25 ? 'rgba(248, 113, 113, 0.75)' : 'rgba(250, 204, 21, 0.45)';
        ctx.beginPath();
        ctx.roundRect(sidebarX + pad, y, boxW, energyBoxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = energyPct < 0.25 ? '#f87171' : '#facc15';
        ctx.font = compact ? '800 9px system-ui, sans-serif' : '800 11px system-ui, sans-serif';
        ctx.fillText(`ENERGÍA: ${Math.round(energyPct * 100)}%`, sidebarX + pad + innerPad, y + (compact ? 17 : 20));

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sidebarX + pad + innerPad, y + (compact ? 26 : 32), boxW - innerPad * 2, compact ? 10 : 12);
        ctx.fillStyle = energyPct < 0.25 ? '#ef4444' : '#eab308';
        ctx.fillRect(sidebarX + pad + innerPad, y + (compact ? 26 : 32), (boxW - innerPad * 2) * energyPct, compact ? 10 : 12);

        y += energyBoxH + (compact ? 10 : 14);

        const lossBoxH = compact ? 48 : 56;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.beginPath();
        ctx.roundRect(sidebarX + pad, y, boxW, lossBoxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fca5a5';
        ctx.font = compact ? '800 8.5px system-ui, sans-serif' : '800 11px system-ui, sans-serif';
        ctx.fillText(compact ? 'DERROTAS' : 'DERROTAS SEGUIDAS', sidebarX + pad + innerPad, y + (compact ? 16 : 19));

        ctx.fillStyle = '#f8fafc';
        ctx.font = compact ? '900 14px system-ui, sans-serif' : '900 16px system-ui, sans-serif';
        ctx.fillText(`${state.consecutiveLosses} / ${maxLosses}`, sidebarX + pad + innerPad, y + (compact ? 35 : 41));

        ctx.restore();
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 9/10 (js/level2-engine.js)
// ==========================================
    function handleVictoryContinue() {
        removeLevel2Overlay();
        if (window.Level2Boss) window.Level2Boss.reset(false);

        const finalScore = Math.floor(state.score);
        if (typeof CFG.onContinue === 'function') {
            CFG.onContinue(finalScore);
            return;
        }
        if (typeof window.onLevel2Complete === 'function') {
            window.onLevel2Complete(finalScore);
            return;
        }
        if (typeof window.startLevel3 === 'function') {
            window.isLevel2Active = false;
            window.currentGameLevel = 3;
            window.startLevel3(finalScore);
            return;
        }
        returnToMainMenu();
    }

    function showResultModal(won, hitLossLimit) {
        removeLevel2Overlay();
        const maxLosses = CFG.maxConsecutiveLosses || 3;
        const container = document.querySelector('.game-wrapper') || document.body;

        const overlay = document.createElement('div');
        overlay.id = 'level2-overlay';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            'z-index:6500',
            'display:flex',
            'flex-direction:column',
            'align-items:center',
            'justify-content:center',
            'gap:14px',
            'padding:24px',
            'text-align:center',
            'background:rgba(2,6,23,0.92)',
            'color:#f8fafc',
            'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif'
        ].join(';');

        const title = document.createElement('div');
        if (won) {
            title.textContent = '¡NIVEL 2 COMPLETADO!';
            title.style.color = '#38bdf8';
        } else if (hitLossLimit) {
            title.textContent = `GAME OVER (${maxLosses}/${maxLosses})`;
            title.style.color = '#f87171';
        } else {
            title.textContent = `SIN ENERGÍA (${state.consecutiveLosses}/${maxLosses})`;
            title.style.color = '#facc15';
        }
        title.style.cssText += 'font-size:26px;font-weight:900;letter-spacing:0.06em;';

        const desc = document.createElement('div');
        if (won) {
            desc.textContent = `Score final: ${Math.floor(state.score)} pts.`;
        } else if (hitLossLimit) {
            desc.textContent = `Perdiste las ${maxLosses} vidas. Podés empezar el Nivel 2 desde el principio o volver al menú principal.`;
        } else {
            desc.textContent = `Te quedan ${maxLosses - state.consecutiveLosses} intento(s).`;
        }
        desc.style.cssText = 'max-width:380px;font-size:15px;color:#e2e8f0;';

        const btnGroup = document.createElement('div');
        btnGroup.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:6px;';

        const baseBtnStyle = [
            'padding:12px 20px',
            'border-radius:10px',
            'color:#fff',
            'font-size:13px',
            'font-weight:800',
            'cursor:pointer',
            'letter-spacing:0.04em'
        ].join(';');

        const primaryBtn = document.createElement('button');
        primaryBtn.type = 'button';

        if (won) {
            primaryBtn.textContent = 'CONTINUAR ➔';
            primaryBtn.style.cssText = `${baseBtnStyle};border:1px solid rgba(56,189,248,0.7);background:#0284c7;`;
            primaryBtn.addEventListener('click', handleVictoryContinue);
        } else if (hitLossLimit) {
            primaryBtn.textContent = 'REINTENTAR NIVEL 2 ↻';
            primaryBtn.style.cssText = `${baseBtnStyle};border:1px solid rgba(56,189,248,0.7);background:#0284c7;`;
            primaryBtn.addEventListener('click', () => {
                removeLevel2Overlay();
                state.consecutiveLosses = 0;
                startLevel2();
            });
        } else {
            primaryBtn.textContent = 'REINTENTAR ↻';
            primaryBtn.style.cssText = `${baseBtnStyle};border:1px solid rgba(56,189,248,0.7);background:#0284c7;`;
            primaryBtn.addEventListener('click', () => {
                removeLevel2Overlay();
                startLevel2();
            });
        }
        btnGroup.appendChild(primaryBtn);

        if (won || hitLossLimit) {
            const menuBtn = document.createElement('button');
            menuBtn.type = 'button';
            menuBtn.textContent = 'VOLVER AL MENÚ PRINCIPAL ☰';
            menuBtn.style.cssText = `${baseBtnStyle};border:1px solid rgba(148,163,184,0.5);background:${hitLossLimit ? '#dc2626' : '#1e293b'};`;
            menuBtn.addEventListener('click', () => {
                removeLevel2Overlay();
                returnToMainMenu();
            });
            btnGroup.appendChild(menuBtn);
        }

        overlay.appendChild(title);
        overlay.appendChild(desc);
        overlay.appendChild(btnGroup);
        container.appendChild(overlay);
    }

    function finishRound(won) {
        state.phase = won ? 'won' : 'lost';
        resetInputs();

        if (window.Level2Boss) window.Level2Boss.reset(false);

        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
        if (state.canvas) {
            const ctx = state.canvas.getContext('2d');
            if (ctx) {
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.fillStyle = '#020617';
                ctx.fillRect(0, 0, state.canvas.width, state.canvas.height);
                ctx.restore();
            }
        }

        const maxLosses = CFG.maxConsecutiveLosses || 3;
        let hitLossLimit = false;

        if (won) {
            state.consecutiveLosses = 0;
        } else {
            state.consecutiveLosses += 1;
            if (state.consecutiveLosses >= maxLosses) {
                hitLossLimit = true;
            }
        }

        showResultModal(won, hitLossLimit);
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 10/10 (js/level2-engine.js)
// ==========================================
    function tick(now) {
        if (state.phase !== 'playing') return;
        const dt = Math.min(0.05, Math.max(0.004, (now - state.lastTime) / 1000 || 0.016));
        state.lastTime = now;

        const canvas = state.canvas;
        if (!canvas) return;
        const { ctx, width, height } = setupCanvas(canvas);
        const layout = getTrackLayout(width, height);
        const roadCfg = CFG.road || {};

        const bossModule = window.Level2Boss;
        const bossCfg = window.LEVEL2_BOSS_CONFIG || {};
        const bossActive = bossModule && bossModule.isActive();

        const targetSpeed = state.input.boost ? (roadCfg.boostSpeed || 640) : (roadCfg.baseSpeed || 420);
        state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 6);

        let dir = 0;
        if (state.input.left) dir -= 1;
        if (state.input.right) dir += 1;

        const p = state.player;
        p.width = Math.min(40, layout.laneWidth * 0.62);
        p.height = Math.round(p.width * 1.55);
        p.y = height - p.height - 20;
        p.x += dir * (roadCfg.lateralSpeed || 360) * dt;
        p.tilt += ((dir * 0.14) - p.tilt) * Math.min(1, dt * 12);

        const minX = layout.roadLeft + 6;
        const maxX = layout.roadLeft + layout.roadWidth - p.width - 6;
        if (p.x < minX) p.x = minX;
        if (p.x > maxX) p.x = maxX;

        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

        const movedPx = state.speed * dt;
        state.distance += movedPx * 0.25;
        state.score += movedPx * 0.04;
        state.roadScroll += movedPx;

        const drainMult = bossActive ? 0.35 : (state.input.boost ? 1.35 : 1);
        const drain = (roadCfg.energyDrainPerSec || 4.0) * drainMult;
        state.energy = Math.max(0, state.energy - drain * dt);

        const signEvery = (CFG.assets && CFG.assets.signEveryPx) || 1000;
        if (state.roadScroll >= state.nextSignDistance) {
            spawnRoadSign(layout);
            state.nextSignDistance += signEvery;
        }

        if (!bossActive) {
            state.spawnTimer -= dt;
            if (state.spawnTimer <= 0) {
                spawnEnemy(layout);
                const eCfg = CFG.enemies || {};
                state.spawnTimer = (eCfg.spawnIntervalMin || 0.45) + Math.random() * ((eCfg.spawnIntervalMax || 0.95) - (eCfg.spawnIntervalMin || 0.45));
            }
        }

        state.pickupTimer -= dt;
        if (state.pickupTimer <= 0) {
            spawnPickup(layout);
            state.pickupTimer = bossActive ? 4.5 : 3.8;
        }

        updateEnemiesLateral(dt, layout, height);

        for (let i = state.pickups.length - 1; i >= 0; i--) {
            const pk = state.pickups[i];
            pk.y += state.speed * 0.85 * dt;
            pk.pulse += dt * 6;
            const grabbed =
                p.x < pk.x + pk.radius &&
                p.x + p.width > pk.x - pk.radius &&
                p.y < pk.y + pk.radius &&
                p.y + p.height > pk.y - pk.radius;
            if (grabbed) {
                state.energy = Math.min(roadCfg.maxEnergy || 100, state.energy + (roadCfg.pickupEnergyBonus || 26));
                state.score += 100;
                addSparks(pk.x, pk.y, '#38bdf8');
                state.pickups.splice(i, 1);
                continue;
            }
            if (pk.y > height + 50) state.pickups.splice(i, 1);
        }

        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) state.particles.splice(i, 1);
        }

        drawTrackAndSigns(ctx, layout, height, dt);

        state.pickups.forEach((pk) => {
            const r = pk.radius + Math.sin(pk.pulse) * 2;
            ctx.save();
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath();
            ctx.arc(pk.x, pk.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡', pk.x, pk.y + 1);
            ctx.restore();
        });

        state.enemies.forEach((en) => {
            drawVehicle(ctx, en.x, en.y, en.width, en.height, en.mainColor, en.accentColor, state.media.enemies[en.type], 0);
        });

        if (p.invulnTimer <= 0 || Math.floor(p.invulnTimer * 16) % 2 === 0) {
            drawVehicle(ctx, p.x, p.y, p.width, p.height, '#0284c7', '#7dd3fc', state.media.player, p.tilt);
        }

        state.particles.forEach((pt) => {
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
        });
        ctx.globalAlpha = 1;

        drawSideHud(ctx, layout, height);

        const bossSpawnDist = bossCfg.spawnDistance || roadCfg.targetDistance || 4500;
        const bossEnabled = bossCfg.enabled !== false && Boolean(bossModule);

        if (bossActive) {
            const bossRes = bossModule.update(dt, layout, height, state, { addSparks });
            bossModule.draw(ctx, layout);
            if (bossRes.defeated) {
                state.score += bossCfg.scoreReward || 1500;
                finishRound(true);
                return;
            }
        } else if (state.distance >= bossSpawnDist) {
            if (bossEnabled) {
                state.enemies = [];
                bossModule.spawn(layout);
            } else {
                finishRound(true);
                return;
            }
        }

        if (state.energy <= 0) {
            finishRound(false);
            return;
        }

        state.rafId = requestAnimationFrame(tick);
    }

    function bindControls(canvas) {
        if (window._level2EngineControlsBound) return;
        window._level2EngineControlsBound = true;

        window.addEventListener('keydown', (e) => {
            if (state.phase !== 'playing') return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.input.left = true;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') state.input.right = true;
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') state.input.boost = true;
        });

        window.addEventListener('keyup', (e) => {
            if (state.phase !== 'playing') return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.input.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') state.input.right = false;
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') state.input.boost = false;
        });

        window.addEventListener('blur', resetInputs);

        if (canvas) {
            canvas.addEventListener('pointerdown', (e) => {
                if (state.phase !== 'playing') return;
                const rect = canvas.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
                if (relX < 0.45) {
                    state.input.left = true;
                    state.input.right = false;
                } else if (relX < 0.82) {
                    state.input.right = true;
                    state.input.left = false;
                } else {
                    state.input.boost = true;
                }
            }, { passive: true });

            canvas.addEventListener('pointerup', resetInputs, { passive: true });
            canvas.addEventListener('pointercancel', resetInputs, { passive: true });
        }
    }

    function startLevel2() {
        if (CFG.enabled === false) return;
        const canvas = document.getElementById('gameCanvas') || document.getElementById('game-canvas') || document.querySelector('canvas');
        if (!canvas) return;

        window.gameRunning = false;
        window.isLevel2Active = true;
        window.currentGameLevel = 2;

        removeLevel2Overlay();
        setLevel1HudHidden(true);
        resetInputs();

        if (window.Level2Boss) window.Level2Boss.reset(false);

        const hudEl = document.getElementById('hud');
        const touchEl = document.getElementById('touch-controls');
        const endScreenEl = document.getElementById('end-screen');
        if (hudEl) hudEl.classList.add('hidden');
        if (touchEl) touchEl.classList.add('hidden');
        if (endScreenEl) endScreenEl.classList.add('hidden');

        state.canvas = canvas;
        const { width, height } = setupCanvas(canvas);
        const layout = getTrackLayout(width, height);

        state.phase = 'playing';
        state.lastSpawnLane = -1;
        state.distance = 0;
        state.score = 0;
        state.energy = (CFG.road && CFG.road.maxEnergy) || 100;
        state.speed = (CFG.road && CFG.road.baseSpeed) || 420;
        state.roadScroll = 0;
        state.nextSignDistance = (CFG.assets && CFG.assets.signEveryPx) || 1000;
        state.signCounter = 0;
        state.spawnTimer = 0.5;
        state.pickupTimer = 2.4;
        state.enemies = [];
        state.pickups = [];
        state.roadSigns = [];
        state.particles = [];
        state.player.x = layout.roadLeft + layout.roadWidth * 0.5 - 20;
        state.player.tilt = 0;
        state.player.invulnTimer = 0;

        bindControls(canvas);
        if (state.rafId) cancelAnimationFrame(state.rafId);
        state.lastTime = performance.now();
        state.rafId = requestAnimationFrame(tick);
    }

    preloadMedia();

    window.startLevel2 = startLevel2;
    window.startRoadFighterLevel2 = startLevel2;

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 10/10 (js/level2-engine.js)
// ==========================================
    function tick(now) {
        if (state.phase !== 'playing') return;
        const dt = Math.min(0.05, Math.max(0.004, (now - state.lastTime) / 1000 || 0.016));
        state.lastTime = now;

        const canvas = state.canvas;
        if (!canvas) return;
        const { ctx, width, height } = setupCanvas(canvas);
        const layout = getTrackLayout(width, height);
        const roadCfg = CFG.road || {};

        const bossModule = window.Level2Boss;
        const bossCfg = window.LEVEL2_BOSS_CONFIG || {};
        const bossActive = bossModule && bossModule.isActive();

        const targetSpeed = state.input.boost ? (roadCfg.boostSpeed || 640) : (roadCfg.baseSpeed || 420);
        state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 6);

        let dir = 0;
        if (state.input.left) dir -= 1;
        if (state.input.right) dir += 1;

        const p = state.player;
        p.width = Math.min(40, layout.laneWidth * 0.62);
        p.height = Math.round(p.width * 1.55);
        p.y = height - p.height - 20;
        p.x += dir * (roadCfg.lateralSpeed || 360) * dt;
        p.tilt += ((dir * 0.14) - p.tilt) * Math.min(1, dt * 12);

        const minX = layout.roadLeft + 6;
        const maxX = layout.roadLeft + layout.roadWidth - p.width - 6;
        if (p.x < minX) p.x = minX;
        if (p.x > maxX) p.x = maxX;

        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

        const movedPx = state.speed * dt;
        state.distance += movedPx * 0.25;
        state.score += movedPx * 0.04;
        state.roadScroll += movedPx;

        const drainMult = bossActive ? 0.35 : (state.input.boost ? 1.35 : 1);
        const drain = (roadCfg.energyDrainPerSec || 4.0) * drainMult;
        state.energy = Math.max(0, state.energy - drain * dt);

        const signEvery = (CFG.assets && CFG.assets.signEveryPx) || 1000;
        if (state.roadScroll >= state.nextSignDistance) {
            spawnRoadSign(layout);
            state.nextSignDistance += signEvery;
        }

        if (!bossActive) {
            state.spawnTimer -= dt;
            if (state.spawnTimer <= 0) {
                spawnEnemy(layout);
                const eCfg = CFG.enemies || {};
                state.spawnTimer = (eCfg.spawnIntervalMin || 0.45) + Math.random() * ((eCfg.spawnIntervalMax || 0.95) - (eCfg.spawnIntervalMin || 0.45));
            }
        }

        state.pickupTimer -= dt;
        if (state.pickupTimer <= 0) {
            spawnPickup(layout);
            state.pickupTimer = bossActive ? 4.5 : 3.8;
        }

        updateEnemiesLateral(dt, layout, height);

        for (let i = state.pickups.length - 1; i >= 0; i--) {
            const pk = state.pickups[i];
            pk.y += state.speed * 0.85 * dt;
            pk.pulse += dt * 6;
            const grabbed =
                p.x < pk.x + pk.radius &&
                p.x + p.width > pk.x - pk.radius &&
                p.y < pk.y + pk.radius &&
                p.y + p.height > pk.y - pk.radius;
            if (grabbed) {
                state.energy = Math.min(roadCfg.maxEnergy || 100, state.energy + (roadCfg.pickupEnergyBonus || 26));
                state.score += 100;
                addSparks(pk.x, pk.y, '#38bdf8');
                state.pickups.splice(i, 1);
                continue;
            }
            if (pk.y > height + 50) state.pickups.splice(i, 1);
        }

        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) state.particles.splice(i, 1);
        }

        drawTrackAndSigns(ctx, layout, height, dt);

        state.pickups.forEach((pk) => {
            const r = pk.radius + Math.sin(pk.pulse) * 2;
            ctx.save();
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath();
            ctx.arc(pk.x, pk.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡', pk.x, pk.y + 1);
            ctx.restore();
        });

        state.enemies.forEach((en) => {
            drawVehicle(ctx, en.x, en.y, en.width, en.height, en.mainColor, en.accentColor, state.media.enemies[en.type], 0);
        });

        if (p.invulnTimer <= 0 || Math.floor(p.invulnTimer * 16) % 2 === 0) {
            drawVehicle(ctx, p.x, p.y, p.width, p.height, '#0284c7', '#7dd3fc', state.media.player, p.tilt);
        }

        state.particles.forEach((pt) => {
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
        });
        ctx.globalAlpha = 1;

        drawSideHud(ctx, layout, height);

        const bossSpawnDist = bossCfg.spawnDistance || roadCfg.targetDistance || 4500;
        const bossEnabled = bossCfg.enabled !== false && Boolean(bossModule);

        if (bossActive) {
            const bossRes = bossModule.update(dt, layout, height, state, { addSparks });
            bossModule.draw(ctx, layout);
            if (bossRes.defeated) {
                state.score += bossCfg.scoreReward || 1500;
                finishRound(true);
                return;
            }
        } else if (state.distance >= bossSpawnDist) {
            if (bossEnabled) {
                state.enemies = [];
                bossModule.spawn(layout);
            } else {
                finishRound(true);
                return;
            }
        }

        if (state.energy <= 0) {
            finishRound(false);
            return;
        }

        state.rafId = requestAnimationFrame(tick);
    }

    function bindControls(canvas) {
        if (window._level2EngineControlsBound) return;
        window._level2EngineControlsBound = true;

        window.addEventListener('keydown', (e) => {
            if (state.phase !== 'playing') return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.input.left = true;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') state.input.right = true;
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') state.input.boost = true;
        });

        window.addEventListener('keyup', (e) => {
            if (state.phase !== 'playing') return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.input.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') state.input.right = false;
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') state.input.boost = false;
        });

        window.addEventListener('blur', resetInputs);

        if (canvas) {
            canvas.addEventListener('pointerdown', (e) => {
                if (state.phase !== 'playing') return;
                const rect = canvas.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
                if (relX < 0.45) {
                    state.input.left = true;
                    state.input.right = false;
                } else if (relX < 0.82) {
                    state.input.right = true;
                    state.input.left = false;
                } else {
                    state.input.boost = true;
                }
            }, { passive: true });

            canvas.addEventListener('pointerup', resetInputs, { passive: true });
            canvas.addEventListener('pointercancel', resetInputs, { passive: true });
        }
    }

    function startLevel2() {
        if (CFG.enabled === false) return;
        const canvas = document.getElementById('gameCanvas') || document.getElementById('game-canvas') || document.querySelector('canvas');
        if (!canvas) return;

        window.gameRunning = false;
        window.isLevel2Active = true;
        window.currentGameLevel = 2;

        removeLevel2Overlay();
        setLevel1HudHidden(true);
        resetInputs();

        if (window.Level2Boss) window.Level2Boss.reset(false);

        const hudEl = document.getElementById('hud');
        const touchEl = document.getElementById('touch-controls');
        const endScreenEl = document.getElementById('end-screen');
        if (hudEl) hudEl.classList.add('hidden');
        if (touchEl) touchEl.classList.add('hidden');
        if (endScreenEl) endScreenEl.classList.add('hidden');

        state.canvas = canvas;
        const { width, height } = setupCanvas(canvas);
        const layout = getTrackLayout(width, height);

        state.phase = 'playing';
        state.lastSpawnLane = -1;
        state.distance = 0;
        state.score = 0;
        state.energy = (CFG.road && CFG.road.maxEnergy) || 100;
        state.speed = (CFG.road && CFG.road.baseSpeed) || 420;
        state.roadScroll = 0;
        state.nextSignDistance = (CFG.assets && CFG.assets.signEveryPx) || 1000;
        state.signCounter = 0;
        state.spawnTimer = 0.5;
        state.pickupTimer = 2.4;
        state.enemies = [];
        state.pickups = [];
        state.roadSigns = [];
        state.particles = [];
        state.player.x = layout.roadLeft + layout.roadWidth * 0.5 - 20;
        state.player.tilt = 0;
        state.player.invulnTimer = 0;

        bindControls(canvas);
        if (state.rafId) cancelAnimationFrame(state.rafId);
        state.lastTime = performance.now();
        state.rafId = requestAnimationFrame(tick);
    }

    preloadMedia();

    window.startLevel2 = startLevel2;
    window.startRoadFighterLevel2 = startLevel2;
}
  