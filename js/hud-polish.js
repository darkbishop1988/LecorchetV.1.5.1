// ==========================================
// HUD SIN BACKGROUNDS DE SCORE, VIDAS Y MONEDAS (js/hud-polish.js)
// ==========================================
if (!window._hudPolishSingleton) {
    window._hudPolishSingleton = true;

    const hudPolishConfig = {
        enabled: true
    };

    const hudPolishState = {
        prevScore: null,
        prevCoins: null,
        prevLives: null
    };

    function injectHudStyles() {
        if (document.getElementById('hud-polish-style')) return;

        const style = document.createElement('style');
        style.id = 'hud-polish-style';
        style.textContent = `
            #hud.hud-polished {
                display: flex !important;
                align-items: center;
                justify-content: space-between;
                gap: 18px;
                flex-wrap: wrap;
                padding: 8px 14px !important;
                background: transparent !important;
                background-color: transparent !important;
                border: none !important;
                border-radius: 0 !important;
                backdrop-filter: none !important;
                box-shadow: none !important;
                font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
            }

            #hud.hud-polished .hud-pill {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 2px 4px;
                background: transparent !important;
                background-color: transparent !important;
                border: none !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                color: #ffffff;
                font-size: 14px;
                font-weight: 800;
                letter-spacing: 0.3px;
                text-shadow: 0 2px 6px rgba(2, 6, 23, 0.85), 0 1px 2px rgba(0, 0, 0, 0.95);
                transition: transform 0.16s ease;
            }

            #hud.hud-polished .hud-icon-coin {
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: radial-gradient(circle at 30% 30%, #fef08a, #f59e0b 70%, #b45309);
                border: 1.5px solid #fef3c7;
                box-shadow: 0 2px 5px rgba(0, 0, 0, 0.65);
                flex-shrink: 0;
            }

            #hud.hud-polished .hud-icon-heart {
                position: relative;
                width: 11px;
                height: 11px;
                background: #fb7185;
                transform: rotate(-45deg);
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.7));
                flex-shrink: 0;
                margin: 2px 4px 0 2px;
            }

            #hud.hud-polished .hud-icon-heart::before,
            #hud.hud-polished .hud-icon-heart::after {
                content: '';
                position: absolute;
                width: 11px;
                height: 11px;
                border-radius: 50%;
                background: #fb7185;
            }

            #hud.hud-polished .hud-icon-heart::before {
                top: -5.5px;
                left: 0;
            }

            #hud.hud-polished .hud-icon-heart::after {
                top: 0;
                left: 5.5px;
            }

            #hud.hud-polished .hud-icon-star {
                width: 11px;
                height: 11px;
                border-radius: 2px;
                transform: rotate(45deg);
                background: linear-gradient(135deg, #bae6fd, #38bdf8);
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.7));
                flex-shrink: 0;
                margin: 0 2px;
            }

            #hud.hud-polished .hud-label {
                font-size: 11px;
                text-transform: uppercase;
                opacity: 0.92;
                letter-spacing: 0.7px;
            }

            #hud.hud-polished .hud-pill-coins .hud-label {
                color: #fde68a;
            }

            #hud.hud-polished .hud-pill-lives .hud-label {
                color: #fecdd3;
            }

            #hud.hud-polished .hud-pill-score .hud-label {
                color: #bae6fd;
            }

            #hud.hud-polished .hud-val {
                font-variant-numeric: tabular-nums;
                font-size: 16px;
                color: #ffffff;
                background: transparent !important;
            }

            @keyframes hudPop {
                0% { transform: scale(1); }
                45% { transform: scale(1.16); }
                100% { transform: scale(1); }
            }

            @keyframes hudShake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-4px); }
                75% { transform: translateX(4px); }
            }

            #hud.hud-polished .hud-pop {
                animation: hudPop 0.26s ease;
            }

            #hud.hud-polished .hud-shake {
                animation: hudShake 0.28s ease;
            }
        `;
        document.head.appendChild(style);
    }

    function wrapCounterWithPill(el, pillClass, iconClass, labelText) {
        if (!el || el.dataset.hudWrapped === 'true') return;

        const parent = el.parentElement;
        if (!parent) return;

        const pill = document.createElement('div');
        pill.className = `hud-pill ${pillClass}`;

        const icon = document.createElement('span');
        icon.className = iconClass;

        const label = document.createElement('span');
        label.className = 'hud-label';
        label.textContent = labelText;

        el.classList.add('hud-val');

        const cleanNum = (el.textContent || '').replace(/[^\d-]/g, '');
        if (cleanNum !== '') {
            el.textContent = cleanNum;
        }

        parent.insertBefore(pill, el);
        pill.appendChild(icon);
        pill.appendChild(label);
        pill.appendChild(el);

        el.dataset.hudWrapped = 'true';
        el.dataset.hudPillEl = 'true';
    }

    function decorateHud() {
        if (!hudPolishConfig.enabled) return;
        const hudEl = document.getElementById('hud');
        if (!hudEl) return;

        injectHudStyles();
        hudEl.classList.add('hud-polished');

        const coinsEl = document.getElementById('coins-display');
        const livesEl = document.getElementById('lives-display');
        const scoreEl = document.getElementById('score-display');

        wrapCounterWithPill(coinsEl, 'hud-pill-coins', 'hud-icon-coin', 'Monedas');
        wrapCounterWithPill(livesEl, 'hud-pill-lives', 'hud-icon-heart', 'Vidas');
        wrapCounterWithPill(scoreEl, 'hud-pill-score', 'hud-icon-star', 'Score');
    }

    function triggerAnim(displayEl, animClass) {
        if (!displayEl) return;
        const pill = displayEl.closest('.hud-pill') || displayEl;
        pill.classList.remove('hud-pop', 'hud-shake');
        void pill.offsetWidth;
        pill.classList.add(animClass);
    }

    function syncHudChanges() {
        if (!hudPolishConfig.enabled) return;
        decorateHud();

        const scoreEl = document.getElementById('score-display');
        const coinsEl = document.getElementById('coins-display');
        const livesEl = document.getElementById('lives-display');

        const curScore = typeof score !== 'undefined' ? score : Number(scoreEl?.textContent || 0);
        const curCoins = typeof coinsCount !== 'undefined' ? coinsCount : Number(coinsEl?.textContent || 0);
        const curLives = typeof lives !== 'undefined' ? lives : Number(livesEl?.textContent || 0);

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
            triggerAnim(scoreEl, 'hud-pop');
        }
        if (hudPolishState.prevCoins !== null && curCoins > hudPolishState.prevCoins) {
            triggerAnim(coinsEl, 'hud-pop');
        }
        if (hudPolishState.prevLives !== null && curLives < hudPolishState.prevLives) {
            triggerAnim(livesEl, 'hud-shake');
        } else if (hudPolishState.prevLives !== null && curLives > hudPolishState.prevLives) {
            triggerAnim(livesEl, 'hud-pop');
        }

        hudPolishState.prevScore = curScore;
        hudPolishState.prevCoins = curCoins;
        hudPolishState.prevLives = curLives;
    }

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
