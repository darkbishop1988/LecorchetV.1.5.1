// ================= PARTE 1 DE 6 (js/hud-polish.js) =================
if (!window._hudPolishSingleton) {
    window._hudPolishSingleton = true;

    const hudPolishConfig = {
        enabled: true,
        showFloatingPopups: true,
        lowLifeWarning: true
    };

    const hudPolishState = {
        prevScore: null,
        prevCoins: null,
        prevLives: null
    };

    const HUD_ICONS_SVG = {
        coins: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <defs>
                <radialGradient id="hudCoinGrad" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#fef9c3"/>
                    <stop offset="45%" stop-color="#facc15"/>
                    <stop offset="100%" stop-color="#b45309"/>
                </radialGradient>
            </defs>
            <circle cx="12" cy="12" r="10" fill="url(#hudCoinGrad)" stroke="#fef08a" stroke-width="1.6"/>
            <ellipse cx="12" cy="12" rx="5.5" ry="6.5" fill="none" stroke="#92400e" stroke-width="1.4" opacity="0.65"/>
            <rect x="11" y="8" width="2" height="8" rx="1" fill="#fef9c3"/>
        </svg>`,
        lives: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <defs>
                <linearGradient id="hudHeartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#fda4af"/>
                    <stop offset="40%" stop-color="#f43f5e"/>
                    <stop offset="100%" stop-color="#9f1239"/>
                </linearGradient>
            </defs>
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  fill="url(#hudHeartGrad)" stroke="#ffe4e6" stroke-width="1.2"/>
            <ellipse cx="7.8" cy="7.5" rx="2" ry="1.1" transform="rotate(-30 7.8 7.5)" fill="#ffffff" opacity="0.7"/>
        </svg>`,
        score: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <defs>
                <linearGradient id="hudStarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#e0f2fe"/>
                    <stop offset="50%" stop-color="#38bdf8"/>
                    <stop offset="100%" stop-color="#0284c7"/>
                </linearGradient>
            </defs>
            <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                     fill="url(#hudStarGrad)" stroke="#bae6fd" stroke-width="1.3" stroke-linejoin="round"/>
        </svg>`
    };

  // ================= PARTE 2 DE 6 (js/hud-polish.js) =================
    function injectHudStyles() {
        const old = document.getElementById('hud-polish-style');
        if (old) old.remove();

        const style = document.createElement('style');
        style.id = 'hud-polish-style';
        style.textContent = `
            .game-wrapper #hud.hud-polished.hidden,
            #hud.hud-polished.hidden {
                display: none !important;
            }

            .game-wrapper #hud.hud-polished,
            #hud.hud-polished {
                position: absolute !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                z-index: 50 !important;
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                gap: 12px !important;
                padding: 10px 16px !important;
                background: linear-gradient(180deg, rgba(2, 6, 23, 0.52) 0%, rgba(2, 6, 23, 0) 100%) !important;
                border: none !important;
                border-radius: 0 !important;
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                box-shadow: none !important;
                pointer-events: none !important;
                user-select: none !important;
                font-family: 'Trebuchet MS', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;
            }

            .game-wrapper #hud.hud-polished > div,
            #hud.hud-polished > div {
                position: relative !important;
                display: flex !important;
                align-items: center !important;
                background: transparent !important;
                background-color: transparent !important;
                border: none !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
            }

            .game-wrapper #hud.hud-polished .hud-pill,
            #hud.hud-polished .hud-pill {
                position: relative !important;
                display: inline-flex !important;
                align-items: center !important;
                gap: 7px !important;
                padding: 3px 6px !important;
                background: transparent !important;
                background-color: transparent !important;
                border: none !important;
                box-shadow: none !important;
                transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1) !important;
            }

            #hud.hud-polished .hud-svg-icon {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.9)) !important;
                flex-shrink: 0 !important;
            }

// ================= PARTE 3 DE 6 (js/hud-polish.js) =================
            #hud.hud-polished .hud-meta {
                display: flex !important;
                flex-direction: column !important;
                line-height: 1.05 !important;
            }

            #hud.hud-polished .hud-label {
                font-size: 9.5px !important;
                font-weight: 900 !important;
                text-transform: uppercase !important;
                letter-spacing: 0.11em !important;
                text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95), 0 0 6px rgba(0, 0, 0, 0.8) !important;
            }

            #hud.hud-polished .hud-pill-score .hud-label {
                color: #7dd3fc !important;
            }

            #hud.hud-polished .hud-pill-coins .hud-label {
                color: #fde047 !important;
            }

            #hud.hud-polished .hud-pill-lives .hud-label {
                color: #fda4af !important;
            }

            #hud.hud-polished .hud-val {
                font-variant-numeric: tabular-nums !important;
                font-size: 18px !important;
                font-weight: 900 !important;
                color: #ffffff !important;
                background: transparent !important;
                -webkit-text-stroke: 0.6px rgba(0, 0, 0, 0.65);
                text-shadow:
                    0 2px 0 rgba(0, 0, 0, 0.95),
                    0 3px 8px rgba(0, 0, 0, 0.9) !important;
            }

            #hud.hud-polished .hud-float-delta {
                position: absolute !important;
                left: 50% !important;
                top: 100% !important;
                transform: translateX(-50%) !important;
                font-size: 13px !important;
                font-weight: 900 !important;
                letter-spacing: 0.04em !important;
                white-space: nowrap !important;
                pointer-events: none !important;
                text-shadow: 0 2px 0 #000, 0 3px 8px rgba(0, 0, 0, 0.95) !important;
                animation: hudFloatDelta 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
            }

            @keyframes hudFloatDelta {
                0% { opacity: 0; transform: translate(-50%, -2px) scale(0.8); }
                25% { opacity: 1; transform: translate(-50%, 4px) scale(1.12); }
                100% { opacity: 0; transform: translate(-50%, 18px) scale(0.95); }
            }

            @keyframes hudPop {
                0% { transform: scale(1); }
                45% { transform: scale(1.22); }
                100% { transform: scale(1); }
            }

            @keyframes hudShake {
                0%, 100% { transform: translateX(0); }
                20% { transform: translateX(-5px); }
                45% { transform: translateX(5px); }
                70% { transform: translateX(-3px); }
            }

            @keyframes hudLowLifePulse {
                0%, 100% { transform: scale(1); filter: brightness(1); }
                50% { transform: scale(1.08); filter: brightness(1.3) drop-shadow(0 0 8px rgba(244, 63, 94, 0.85)); }
            }

            #hud.hud-polished .hud-pop { animation: hudPop 0.28s ease !important; }
            #hud.hud-polished .hud-shake { animation: hudShake 0.32s ease !important; }
            #hud.hud-polished .hud-low-life { animation: hudLowLifePulse 0.95s ease-in-out infinite !important; }
            #hud.hud-polished .hud-low-life .hud-val { color: #fda4af !important; }

            @media (max-width: 540px) {
                .game-wrapper #hud.hud-polished,
                #hud.hud-polished { padding: 8px 10px !important; gap: 8px !important; }
                #hud.hud-polished .hud-val { font-size: 16px !important; }
                #hud.hud-polished .hud-label { font-size: 8.5px !important; }
            }
        `;
        document.head.appendChild(style);
    }

  // ================= PARTE 4 DE 6 (js/hud-polish.js) =================
    function wrapCounterWithPill(el, typeKey, labelText) {
        if (!el || el.dataset.hudWrapped === 'true') return;

        const parent = el.parentElement;
        if (!parent) return;

        const pill = document.createElement('div');
        pill.className = `hud-pill hud-pill-${typeKey}`;

        const iconWrap = document.createElement('span');
        iconWrap.className = 'hud-svg-icon';
        iconWrap.innerHTML = HUD_ICONS_SVG[typeKey] || '';

        const meta = document.createElement('div');
        meta.className = 'hud-meta';

        const label = document.createElement('span');
        label.className = 'hud-label';
        label.textContent = labelText;

        el.classList.add('hud-val');

        const cleanNum = (el.textContent || '').replace(/[^\d-]/g, '');
        if (cleanNum !== '') {
            el.textContent = cleanNum;
        }

        parent.insertBefore(pill, el);
        meta.appendChild(label);
        meta.appendChild(el);
        pill.appendChild(iconWrap);
        pill.appendChild(meta);

        el.dataset.hudWrapped = 'true';
    }

    function decorateHud() {
        if (!hudPolishConfig.enabled) return;
        const hudEl = document.getElementById('hud');
        if (!hudEl) return;

        injectHudStyles();
        hudEl.classList.add('hud-polished');

        const scoreEl = document.getElementById('score-display');
        const coinsEl = document.getElementById('coins-display');
        const livesEl = document.getElementById('lives-display');

        wrapCounterWithPill(scoreEl, 'score', 'Score');
        wrapCounterWithPill(coinsEl, 'coins', 'Monedas');
        wrapCounterWithPill(livesEl, 'lives', 'Vidas');
    }

    function spawnDeltaPopup(displayEl, deltaText, color) {
        if (!hudPolishConfig.showFloatingPopups || !displayEl) return;
        const pill = displayEl.closest('.hud-pill') || displayEl.parentElement;
        if (!pill) return;

        const tag = document.createElement('span');
        tag.className = 'hud-float-delta';
        tag.textContent = deltaText;
        tag.style.color = color;
        pill.appendChild(tag);

        setTimeout(() => {
            if (tag.parentNode) tag.parentNode.removeChild(tag);
        }, 760);
    }

    function triggerAnim(displayEl, animClass) {
        if (!displayEl) return;
        const pill = displayEl.closest('.hud-pill') || displayEl;
        pill.classList.remove('hud-pop', 'hud-shake');
        void pill.offsetWidth;
        pill.classList.add(animClass);
    }
// ================= PARTE 5 DE 6 (js/hud-polish.js) =================
    function syncHudChanges() {
        if (!hudPolishConfig.enabled) return;
        decorateHud();

        const scoreEl = document.getElementById('score-display');
        const coinsEl = document.getElementById('coins-display');
        const livesEl = document.getElementById('lives-display');

        const curScore = typeof score === 'number' ? score : Number(scoreEl?.textContent || 0);
        const curCoins = typeof coinsCount === 'number' ? coinsCount : Number(coinsEl?.textContent || 0);
        const curLives = typeof lives === 'number' ? lives : Number(livesEl?.textContent || 0);

        if (scoreEl && String(scoreEl.textContent).trim() !== String(curScore)) {
            scoreEl.textContent = curScore;
        }
        if (coinsEl && String(coinsEl.textContent).trim() !== String(curCoins)) {
            coinsEl.textContent = curCoins;
        }
        if (livesEl && String(livesEl.textContent).trim() !== String(curLives)) {
            livesEl.textContent = curLives;
        }

        if (hudPolishState.prevScore !== null && curScore > hudPolishState.prevScore) {
            const diff = curScore - hudPolishState.prevScore;
            triggerAnim(scoreEl, 'hud-pop');
            spawnDeltaPopup(scoreEl, `+${diff}`, '#7dd3fc');
        }

        if (hudPolishState.prevCoins !== null && curCoins > hudPolishState.prevCoins) {
            const diff = curCoins - hudPolishState.prevCoins;
            triggerAnim(coinsEl, 'hud-pop');
            spawnDeltaPopup(coinsEl, `+${diff}`, '#fde047');
        }

        if (hudPolishState.prevLives !== null && curLives < hudPolishState.prevLives) {
            const diff = hudPolishState.prevLives - curLives;
            triggerAnim(livesEl, 'hud-shake');
            spawnDeltaPopup(livesEl, `-${diff}`, '#fb7185');
        } else if (hudPolishState.prevLives !== null && curLives > hudPolishState.prevLives) {
            const diff = curLives - hudPolishState.prevLives;
            triggerAnim(livesEl, 'hud-pop');
            spawnDeltaPopup(livesEl, `+${diff}`, '#86efac');
        }

        if (livesEl) {
            const livesPill = livesEl.closest('.hud-pill');
            if (livesPill) {
                if (hudPolishConfig.lowLifeWarning && curLives === 1) {
                    livesPill.classList.add('hud-low-life');
                } else {
                    livesPill.classList.remove('hud-low-life');
                }
            }
        }

        hudPolishState.prevScore = curScore;
        hudPolishState.prevCoins = curCoins;
        hudPolishState.prevLives = curLives;
    }

  // ================= PARTE 6 DE 6 (js/hud-polish.js) =================
    function hookUpdateHud() {
        if (typeof updateHUD === 'function' && !updateHUD._hudPolishedHooked) {
            const origUpdateHud = updateHUD;
            window.updateHUD = function () {
                const res = origUpdateHud.apply(this, arguments);
                syncHudChanges();
                return res;
            };
            window.updateHUD._hudPolishedHooked = true;
        }
    }

    function initHudPolish() {
        decorateHud();
        hookUpdateHud();

        const observer = new MutationObserver(() => {
            syncHudChanges();
        });
        const hudTarget = document.getElementById('hud') || document.body;
        if (hudTarget) {
            observer.observe(hudTarget, { childList: true, subtree: true, characterData: true });
        }

        const hookInterval = setInterval(() => {
            decorateHud();
            hookUpdateHud();
            if (typeof updateHUD === 'function' && updateHUD._hudPolishedHooked) {
                clearInterval(hookInterval);
            }
        }, 150);
        setTimeout(() => clearInterval(hookInterval), 6000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHudPolish, { once: true });
    } else {
        initHudPolish();
    }
}

