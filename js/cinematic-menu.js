// ==========================================
// PANTALLA INICIAL: TOCA LA PANTALLA PARA JUGAR (js/cinematic-menu.js)
// ==========================================
if (!window._cinematicMenuSingleton) {
    window._cinematicMenuSingleton = true;

    const cinematicMenuConfig = {
        enabled: true,
        titleText: '',
        subtitleText: '',
        tapPromptText: 'JUGAR',
        footerText: 'Poronga Games · since 2026',
        bgImageSrc: 'assets/portada2.jpg',
        fallbackBackground: '#060913',
        backdropFillColor: '#060913',
        // '100% 100%' = ocupa toda la pantalla completa sin bordes negros | 'contain' = se ve entera sin deformar
        bgFitMode: '100% 100%'
    };

    function injectCinematicMenuStyles() {
        const oldStyle = document.getElementById('cinematic-menu-style');
        if (oldStyle) oldStyle.remove();

        const style = document.createElement('style');
        style.id = 'cinematic-menu-style';
        style.textContent = `
            #cinematic-title-screen {
                position: fixed;
                inset: 0;
                width: 100%;
                height: 100%;
                z-index: 9990;
                display: flex;
                align-items: center;
                justify-content: flex-start;
                cursor: pointer;
                background-color: ${cinematicMenuConfig.backdropFillColor || '#060913'};
                background-size: ${cinematicMenuConfig.bgFitMode || '100% 100%'};
                background-position: center center;
                background-repeat: no-repeat;
                overflow: hidden;
                font-family: 'Trebuchet MS', 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
                user-select: none;
                -webkit-tap-highlight-color: transparent;
            }

            #cinematic-title-screen.hidden-cine {
                display: none !important;
            }

            #cinematic-title-screen::before {
                content: '';
                position: absolute;
                inset: 0;
                pointer-events: none;
                z-index: 1;
                background:
                    linear-gradient(180deg, rgba(6, 9, 19, 0.36) 0%, transparent 22%, transparent 85%, rgba(6, 9, 19, 0.25) 100%);
            }

            .cine-content {
                position: relative;
                z-index: 3;
                padding: 0 0 0 clamp(24px, 6vw, 76px);
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                justify-content: center;
            }

            .cine-tap-prompt {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 12px;
                padding: 8px 14px;
                border: none;
                border-radius: 0;
                background: transparent;
                backdrop-filter: none;
                -webkit-backdrop-filter: none;
                box-shadow: none;
                font-size: clamp(1.25rem, 2.7vw, 1.75rem);
                font-weight: 900;
                letter-spacing: 0.22em;
                text-transform: uppercase;
                color: #ffffff;
                -webkit-text-stroke: 1px rgba(0, 0, 0, 0.75);
                text-shadow:
                    0 2px 0 rgba(0, 0, 0, 0.95),
                    0 4px 12px rgba(0, 0, 0, 0.95),
                    0 0 18px rgba(250, 204, 21, 0.45);
                transition: transform 0.14s ease, color 0.14s ease, text-shadow 0.14s ease;
                animation: cineGhostPulse 2s ease-in-out infinite;
            }

            .cine-play-icon {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                color: #facc15;
                font-size: 0.95em;
                background: transparent;
                box-shadow: none;
                text-shadow:
                    0 2px 0 rgba(0, 0, 0, 0.95),
                    0 0 14px rgba(250, 204, 21, 0.75);
                flex-shrink: 0;
            }

            #cinematic-title-screen:hover .cine-tap-prompt {
                color: #fef08a;
                transform: translateX(4px) scale(1.04);
                text-shadow:
                    0 2px 0 rgba(0, 0, 0, 0.95),
                    0 6px 16px rgba(0, 0, 0, 1),
                    0 0 24px rgba(250, 204, 21, 0.75);
            }

            #cinematic-title-screen:active .cine-tap-prompt {
                transform: translateX(2px) scale(0.98);
            }

            @keyframes cineGhostPulse {
                0%, 100% {
                    opacity: 1;
                    transform: scale(1);
                }
                50% {
                    opacity: 0.78;
                    transform: scale(1.03);
                }
            }

            /* Leyenda arriba al centro */
            .cine-top-legend {
                position: fixed;
                left: 50%;
                top: 18px;
                transform: translateX(-50%);
                z-index: 4;
                margin: 0;
                padding: 7px 24px;
                border-radius: 999px;
                border: 1.5px solid rgba(250, 204, 21, 0.55);
                background: rgba(2, 6, 23, 0.58);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                font-size: clamp(13px, 1.8vw, 16px);
                font-weight: 900;
                letter-spacing: 0.16em;
                text-transform: uppercase;
                color: #fef08a;
                text-align: center;
                white-space: nowrap;
                text-shadow: 0 2px 6px rgba(0, 0, 0, 0.95);
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
                pointer-events: none;
            }

            @media (max-width: 640px) {
                .cine-content {
                    padding-left: 20px;
                }
                .cine-tap-prompt {
                    padding: 6px 10px;
                    gap: 9px;
                }
                .cine-top-legend {
                    top: 14px;
                    max-width: 92vw;
                    padding: 6px 16px;
                    font-size: 12px;
                    white-space: normal;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function hideLegacyMenus() {
        const legacyIds = ['intro-screen', 'main-menu-screen'];
        for (const id of legacyIds) {
            const el = document.getElementById(id);
            if (el) {
                el.classList.add('hidden');
                el.style.display = 'none';
            }
        }
    }

    function applyCustomBackground(screenEl) {
        if (!screenEl) return;
        const src = (cinematicMenuConfig.bgImageSrc || '').trim();
        screenEl.style.backgroundSize = cinematicMenuConfig.bgFitMode || '100% 100%';
        screenEl.style.backgroundPosition = 'center center';
        screenEl.style.backgroundRepeat = 'no-repeat';
        if (src) {
            screenEl.style.backgroundImage = `url("${src}")`;
        } else {
            screenEl.style.backgroundImage = cinematicMenuConfig.fallbackBackground || '#060913';
        }
    }

    function launchNewGame() {
        const screenEl = document.getElementById('cinematic-title-screen');
        if (screenEl) {
            screenEl.classList.add('hidden-cine');
        }
        hideLegacyMenus();

        if (typeof window.startGame === 'function') {
            window.startGame();
        } else {
            const legacyBtn = document.getElementById('newgame-btn');
            if (legacyBtn) legacyBtn.click();
        }
    }

    function showCinematicMenu() {
        if (!cinematicMenuConfig.enabled) return;
        injectCinematicMenuStyles();
        hideLegacyMenus();

        let screenEl = document.getElementById('cinematic-title-screen');
        if (!screenEl) {
            screenEl = document.createElement('div');
            screenEl.id = 'cinematic-title-screen';
            screenEl.innerHTML = `
                <p class="cine-top-legend">${cinematicMenuConfig.footerText}</p>
                <div class="cine-content">
                    <div class="cine-tap-prompt">
                        <span class="cine-play-icon">▶</span>
                        <span>${cinematicMenuConfig.tapPromptText}</span>
                    </div>
                </div>
            `;
            document.body.appendChild(screenEl);

            screenEl.addEventListener('click', launchNewGame);

            window.addEventListener('keydown', (e) => {
                const curScreen = document.getElementById('cinematic-title-screen');
                if (!curScreen || curScreen.classList.contains('hidden-cine')) return;

                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    launchNewGame();
                }
            });
        }

        applyCustomBackground(screenEl);
        screenEl.classList.remove('hidden-cine');
        setTimeout(() => hideLegacyMenus(), 60);
    }

    function hookMenuFlow() {
        if (typeof window.showMainMenu === 'function' && !window.showMainMenu._cineHooked) {
            const origShowMainMenu = window.showMainMenu;
            window.showMainMenu = function () {
                origShowMainMenu.apply(this, arguments);
                showCinematicMenu();
            };
            window.showMainMenu._cineHooked = true;
        }
    }

    window.setCinematicMenuBackground = function (imgUrl, fitMode = '100% 100%') {
        cinematicMenuConfig.bgImageSrc = imgUrl || '';
        if (fitMode) cinematicMenuConfig.bgFitMode = fitMode;
        applyCustomBackground(document.getElementById('cinematic-title-screen'));
    };

    function bootCinematicMenu() {
        showCinematicMenu();
        hookMenuFlow();
        setTimeout(() => {
            hideLegacyMenus();
            hookMenuFlow();
        }, 120);
        setTimeout(() => {
            hideLegacyMenus();
            hookMenuFlow();
        }, 500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootCinematicMenu, { once: true });
    } else {
        bootCinematicMenu();
    }
}
