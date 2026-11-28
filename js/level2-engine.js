// ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 1/3 (js/level2-engine.js)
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
            height: 74,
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
        const boost = spCfg.autoFitSmall === false ? 1 : (spCfg.scaleBoost || 1.3);
        if (!mediaEntry || !mediaEntry.ready || !mediaEntry.img || !mediaEntry.img.naturalWidth || !mediaEntry.img.naturalHeight) {
            return { drawW: boxW, drawH: boxH };
        }

        const aspect = mediaEntry.img.naturalWidth / mediaEntry.img.naturalHeight;
        let drawW = boxW * boost;
        let drawH = drawW / aspect;

        const maxW = boxW * (spCfg.maxWidthRatio || 1.5);
        const maxH = boxH * (spCfg.maxHeightRatio || 1.4);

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

    function setupCanvas(canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(360, Math.round(rect.width || canvas.width || 800));
        const height = Math.max(280, Math.round(rect.height || canvas.height || 480));

        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
            canvas.width = width * dpr;
            canvas.height = height * dpr;
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, width, height };
    }

    function getTrackLayout(width) {
        const roadCfg = CFG.road || {};
        const lanes = roadCfg.lanes || 4;
        const sidebarWidth = width >= 640 ? 196 : 148;
        const playableWidth = Math.max(200, width - sidebarWidth - 16);
        const roadWidth = Math.min(playableWidth * (roadCfg.roadWidthRatio || 0.56), roadCfg.maxRoadWidth || 440);
        const roadLeft = Math.max(12, (playableWidth - roadWidth) * 0.5 + 8);
        const laneWidth = roadWidth / lanes;
        const sidebarX = width - sidebarWidth;

        return { roadLeft, roadWidth, laneWidth, lanes, sidebarX, sidebarWidth };
    }

    function setLevel1HudHidden(hidden) {
        const targets = document.querySelectorAll(
            '#lives, #lives-count, #hud-lives, .lives, .lives-counter, [data-hud="lives"]'
        );
        targets.forEach((el) => {
            if (!el || el.closest('#level2-overlay')) return;
            if (hidden) {
                if (el.dataset.l2PrevDisplay === undefined) {
                    el.dataset.l2PrevDisplay = el.style.display || '';
                }
                el.style.display = 'none';
            } else if (el.dataset.l2PrevDisplay !== undefined) {
                el.style.display = el.dataset.l2PrevDisplay;
                delete el.dataset.l2PrevDisplay;
            }
        });
    }

    function removeLevel2Overlay() {
        const ov = document.getElementById('level2-overlay');
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    }

    function returnToMainMenu() {
        window.isLevel2Active = false;
        window.currentGameLevel = 1;
        state.phase = 'idle';
        state.consecutiveLosses = 0;

        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
        removeLevel2Overlay();
        setLevel1HudHidden(false);

        if (typeof window.showMainMenu === 'function') {
            try {
                window.showMainMenu();
            } catch (_) {}
        }

        const menuCfg = CFG.menu || {};
        const fnNames = menuCfg.functionNames || [];
        let calledFn = typeof window.showMainMenu === 'function';
        for (let i = 0; i < fnNames.length; i++) {
            const fnName = fnNames[i];
            if (fnName === 'showMainMenu') continue;
            const fn = window[fnName];
            if (typeof fn === 'function') {
                try {
                    fn.call(window);
                    calledFn = true;
                } catch (_) {}
            }
        }

        const selectors = ['#main-menu-screen'].concat(menuCfg.selectors || ['#start-screen', '.start-screen']);
        let foundDom = false;
        selectors.forEach((sel) => {
            document.querySelectorAll(sel).forEach((el) => {
                foundDom = true;
                el.classList.remove('hidden', 'hide', 'd-none', 'invisible');
                el.style.removeProperty('display');
                el.style.removeProperty('visibility');
                el.style.removeProperty('opacity');
                el.style.removeProperty('z-index');
                el.style.removeProperty('transform');
                el.style.removeProperty('zoom');
            });
        });

        if (typeof window.applyFixedBackground === 'function') {
            try {
                window.applyFixedBackground();
            } catch (_) {}
        }

        if (!calledFn && !foundDom && menuCfg.reloadIfMenuNotFound) {
            window.location.reload();
        }
    }

  // ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 2/3 (js/level2-engine.js)
// ==========================================
    function spawnEnemy(layout) {
        const { roadLeft, roadWidth, laneWidth, lanes } = layout;
        const type = Math.floor(Math.random() * 3); // 0: zigzag, 1: cambio carril, 2: patrulla amplia
        const lane = Math.floor(Math.random() * lanes);
        const carW = Math.min(40, laneWidth * 0.62);
        const carH = Math.round(carW * 1.7);
        const startX = roadLeft + lane * laneWidth + (laneWidth - carW) * 0.5;

        const eCfg = CFG.enemies || {};
        const t1 = eCfg.type1Zigzag || { amplitude: 28, frequency: 3.6, speedFactor: 0.52 };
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
            radius: 14,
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
            y: -70,
            width: Math.min(roadWidth * 0.78, 260),
            height: 44,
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
                const amp = t1.amplitude || 28;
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

    function drawVehicle(ctx, x, y, w, h, mainColor, accentColor, mediaEntry, tilt) {
        ctx.save();
        ctx.translate(x + w * 0.5, y + h * 0.5);
        if (tilt) ctx.rotate(tilt);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.roundRect(-w * 0.5 + 3, -h * 0.5 + 5, w, h, 8);
        ctx.fill();

        if (mediaEntry && mediaEntry.ready && mediaEntry.img) {
            const { drawW, drawH } = getFittedSize(mediaEntry, w, h);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(mediaEntry.img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
            ctx.restore();
            return;
        }

        ctx.fillStyle = '#090d16';
        ctx.fillRect(-w * 0.5 - 3, -h * 0.34, 5, h * 0.22);
        ctx.fillRect(w * 0.5 - 2, -h * 0.34, 5, h * 0.22);
        ctx.fillRect(-w * 0.5 - 3, h * 0.14, 5, h * 0.22);
        ctx.fillRect(w * 0.5 - 2, h * 0.14, 5, h * 0.22);

        const grad = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
        grad.addColorStop(0, accentColor);
        grad.addColorStop(0.4, mainColor);
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 9);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-w * 0.34, -h * 0.22, w * 0.68, h * 0.42, 5);
        ctx.fill();

        ctx.fillStyle = accentColor;
        ctx.fillRect(-2.5, -h * 0.45, 5, h * 0.9);
        ctx.restore();
    }

    function drawTrackAndSigns(ctx, layout, height) {
        const { roadLeft, roadWidth, laneWidth, lanes } = layout;

        if (state.media.grass.ready && state.media.grass.img) {
            if (!state.media.grass.pattern) {
                state.media.grass.pattern = ctx.createPattern(state.media.grass.img, 'repeat');
            }
            ctx.fillStyle = state.media.grass.pattern || '#14532d';
        } else {
            ctx.fillStyle = '#14532d';
        }
        ctx.fillRect(0, 0, layout.sidebarX, height);

        const scroll = ((state.roadScroll % 80) + 80) % 80;
        ctx.fillStyle = '#166534';
        for (let y = -80 + scroll; y < height + 80; y += 80) {
            if (roadLeft > 16) ctx.fillRect(6, y, roadLeft - 14, 36);
            const rightStart = roadLeft + roadWidth + 8;
            const rightW = layout.sidebarX - rightStart - 6;
            if (rightW > 10) ctx.fillRect(rightStart, y, rightW, 36);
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
        ctx.fillRect(roadLeft - 5, 0, 5, height);
        ctx.fillRect(roadLeft + roadWidth, 0, 5, height);

        ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([30, 42]);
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
            s.y += state.speed * (1 / 60);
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
                ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(-s.width * 0.5, -s.height * 0.5, s.width, s.height, 8);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#f8fafc';
                ctx.font = '800 12px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(s.label, 0, 1);
            }
            ctx.restore();
        }
    }

    function drawSideHud(ctx, layout, height) {
        const { sidebarX, sidebarWidth } = layout;
        const maxEnergy = (CFG.road && CFG.road.maxEnergy) || 100;
        const targetDist = (CFG.road && CFG.road.targetDistance) || 4500;
        const maxLosses = CFG.maxConsecutiveLosses || 3;

        const energyPct = Math.max(0, Math.min(1, state.energy / maxEnergy));
        const progressPct = Math.max(0, Math.min(1, state.distance / targetDist));

        ctx.save();
        ctx.fillStyle = '#020617';
        ctx.fillRect(sidebarX, 0, sidebarWidth, height);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sidebarX, 0, 2, height);

        const pad = 12;
        const boxW = sidebarWidth - pad * 2;
        let y = 16;

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(sidebarX + pad, y, boxW, 74, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('SCORE', sidebarX + pad + 10, y + 18);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 17px system-ui, sans-serif';
        ctx.fillText(`${Math.floor(state.score)}`, sidebarX + pad + 10, y + 38);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText(`META: ${Math.round(progressPct * 100)}%`, sidebarX + pad + 10, y + 56);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sidebarX + pad + 10, y + 61, boxW - 20, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sidebarX + pad + 10, y + 61, (boxW - 20) * progressPct, 6);

        y += 88;

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = energyPct < 0.25 ? 'rgba(248, 113, 113, 0.75)' : 'rgba(250, 204, 21, 0.45)';
        ctx.beginPath();
        ctx.roundRect(sidebarX + pad, y, boxW, 62, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = energyPct < 0.25 ? '#f87171' : '#facc15';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.fillText(`ENERGÍA: ${Math.round(energyPct * 100)}%`, sidebarX + pad + 10, y + 20);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sidebarX + pad + 10, y + 32, boxW - 20, 12);
        ctx.fillStyle = energyPct < 0.25 ? '#ef4444' : '#eab308';
        ctx.fillRect(sidebarX + pad + 10, y + 32, (boxW - 20) * energyPct, 12);

        y += 76;

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.beginPath();
        ctx.roundRect(sidebarX + pad, y, boxW, 56, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fca5a5';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.fillText('DERROTAS SEGUIDAS', sidebarX + pad + 10, y + 19);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 16px system-ui, sans-serif';
        ctx.fillText(`${state.consecutiveLosses} / ${maxLosses}`, sidebarX + pad + 10, y + 41);

        ctx.restore();
    }
// ==========================================
// MOTOR NIVEL 2 (ROAD FIGHTER AÉREO) — PARTE 3/3 (js/level2-engine.js)
// ==========================================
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
            title.textContent = 'GAME OVER';
            title.style.color = '#f87171';
        } else {
            title.textContent = `SIN ENERGÍA (${state.consecutiveLosses}/${maxLosses})`;
            title.style.color = '#facc15';
        }
        title.style.cssText += 'font-size:28px;font-weight:900;letter-spacing:0.06em;';

        const desc = document.createElement('div');
        if (won) {
            desc.textContent = `Score final: ${Math.floor(state.score)} pts.`;
        } else if (hitLossLimit) {
            desc.textContent = `Perdiste ${maxLosses} veces seguidas. Volviendo al menú de inicio...`;
        } else {
            desc.textContent = `Te quedan ${maxLosses - state.consecutiveLosses} intento(s) antes de volver al menú.`;
        }
        desc.style.cssText = 'max-width:380px;font-size:15px;color:#e2e8f0;';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = won
            ? 'JUGAR DE NUEVO ↻'
            : (hitLossLimit ? 'IR AL MENÚ DE INICIO ☰' : 'REINTENTAR NIVEL 2 ↻');
        btn.style.cssText = [
            'padding:11px 22px',
            'border-radius:10px',
            'border:1px solid rgba(56,189,248,0.6)',
            `background:${hitLossLimit ? '#dc2626' : '#0284c7'}`,
            'color:#fff',
            'font-size:13px',
            'font-weight:800',
            'cursor:pointer'
        ].join(';');

        let timer = null;
        btn.addEventListener('click', () => {
            if (timer) clearTimeout(timer);
            removeLevel2Overlay();
            if (hitLossLimit) {
                returnToMainMenu();
            } else {
                startLevel2();
            }
        });

        overlay.appendChild(title);
        overlay.appendChild(desc);
        overlay.appendChild(btn);
        container.appendChild(overlay);

        if (hitLossLimit) {
            const delay = (CFG.menu && CFG.menu.autoReturnDelayMs) || 2200;
            timer = setTimeout(returnToMainMenu, delay);
        }
    }

    function finishRound(won) {
        state.phase = won ? 'won' : 'lost';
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

    function tick(now) {
        if (state.phase !== 'playing') return;
        const dt = Math.min(0.05, Math.max(0.004, (now - state.lastTime) / 1000 || 0.016));
        state.lastTime = now;

        const canvas = state.canvas;
        if (!canvas) return;
        const { ctx, width, height } = setupCanvas(canvas);
        const layout = getTrackLayout(width);
        const roadCfg = CFG.road || {};

        const targetSpeed = state.input.boost ? (roadCfg.boostSpeed || 640) : (roadCfg.baseSpeed || 420);
        state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 6);

        let dir = 0;
        if (state.input.left) dir -= 1;
        if (state.input.right) dir += 1;

        const p = state.player;
        p.width = Math.min(42, layout.laneWidth * 0.62);
        p.height = Math.round(p.width * 1.7);
        p.y = height - p.height - 24;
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

        const drain = (roadCfg.energyDrainPerSec || 4.0) * (state.input.boost ? 1.35 : 1);
        state.energy = Math.max(0, state.energy - drain * dt);

        const signEvery = (CFG.assets && CFG.assets.signEveryPx) || 1000;
        if (state.roadScroll >= state.nextSignDistance) {
            spawnRoadSign(layout);
            state.nextSignDistance += signEvery;
        }

        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
            spawnEnemy(layout);
            const eCfg = CFG.enemies || {};
            state.spawnTimer = (eCfg.spawnIntervalMin || 0.45) + Math.random() * ((eCfg.spawnIntervalMax || 0.95) - (eCfg.spawnIntervalMin || 0.45));
        }

        state.pickupTimer -= dt;
        if (state.pickupTimer <= 0) {
            spawnPickup(layout);
            state.pickupTimer = 3.8;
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

        drawTrackAndSigns(ctx, layout, height);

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

        const targetDist = roadCfg.targetDistance || 4500;
        if (state.distance >= targetDist) {
            finishRound(true);
            return;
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

            const clearTouch = () => {
                state.input.left = false;
                state.input.right = false;
                state.input.boost = false;
            };
            canvas.addEventListener('pointerup', clearTouch, { passive: true });
            canvas.addEventListener('pointercancel', clearTouch, { passive: true });
        }
    }

    function startLevel2() {
        if (CFG.enabled === false) return;
        const canvas = document.getElementById('gameCanvas') || document.getElementById('game-canvas') || document.querySelector('canvas');
        if (!canvas) return;

        removeLevel2Overlay();
        setLevel1HudHidden(true);
        preloadMedia();

        window.isLevel2Active = true;
        window.currentGameLevel = 2;

        const hudEl = document.getElementById('hud');
        const touchEl = document.getElementById('touch-controls');
        const endScreenEl = document.getElementById('end-screen');
        if (hudEl) hudEl.classList.add('hidden');
        if (touchEl) touchEl.classList.add('hidden');
        if (endScreenEl) endScreenEl.classList.add('hidden');

        state.canvas = canvas;
        const { width } = setupCanvas(canvas);
        const layout = getTrackLayout(width);

        state.phase = 'playing';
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
        state.player.x = layout.roadLeft + layout.roadWidth * 0.5 - 21;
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
    window.returnToMainMenuFromLevel2 = returnToMainMenu;
}

