// ==========================================
// PANTALLA INICIAL: TOCA LA PANTALLA PARA JUGAR (js/cinematic-menu.js)
// ==========================================
if (!window._cinematicMenuSingleton) {
    window._cinematicMenuSingleton = true;

    const cinematicMenuConfig = {
        enabled: true,
        titleText: '',
        subtitleText: '' ,
        tapPromptText: 'Toca la pantalla para jugar',
        footerText: ' De poronga studio - since 2026',
        // Ruta a imagen personalizada (ej: './assets/menu-fondo.jpg'). Dejá '' para fondo limpio
        bgImageSrc: 'assets/portada.jpg',
        fallbackBackground: 'transparent',
        // Color detrás de la imagen si sobran márgenes con "contain"
        backdropFillColor: '#090d16',
        // 'contain' = se ve entera sin agrandar/recortar | 'cover' = llena toda la pantalla
        bgFitMode: 'contain',
        particleCount: 28
    };

    const cinematicState = {
        particles: [],
        rafId: null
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
                z-index: 9990;
                display: flex;
                align-items: center;
                justify-content: flex-start;
                cursor: pointer;
                background-color: ${cinematicMenuConfig.backdropFillColor || 'transparent'};
                background-size: ${cinematicMenuConfig.bgFitMode || 'contain'};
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

            #cinematic-bg-canvas {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 1;
            }

            #cinematic-vignette {
                display: none;
            }

            .cine-content {
                position: relative;
                z-index: 3;
                padding: 40px 6vw;
                max-width: 660px;
                width: 100%;
            }

            .cine-brand {
                margin-bottom: 36px;
            }

            .cine-title {
                margin: 0;
                font-size: clamp(2.55rem, 5.4vw, 4rem);
                font-weight: 900;
                letter-spacing: 0.2em;
                text-transform: uppercase;
                color: #ffffff;
                line-height: 1.02;
                -webkit-text-stroke: 1.2px rgba(15, 23, 42, 0.65);
                text-shadow:
                    0 3px 0 rgba(15, 23, 42, 0.65),
                    0 6px 18px rgba(0, 0, 0, 0.78),
                    0 0 28px rgba(255, 255, 255, 0.28);
            }

            .cine-title-accent {
                width: 84px;
                height: 3px;
                margin-top: 14px;
                border-radius: 999px;
                background: linear-gradient(90deg, #ffffff 0%, rgba(255, 255, 255, 0.12) 100%);
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.75);
            }

            .cine-subtitle {
                margin: 10px 0 0;
                font-size: 0.92rem;
                font-weight: 800;
                letter-spacing: 0.34em;
                color: #f8fafc;
                text-transform: uppercase;
                text-shadow: 0 2px 8px rgba(0, 0, 0, 0.88);
            }

            .cine-tap-prompt {
                display: inline-flex;
                align-items: center;
                gap: 10px;
                padding: 10px 22px;
                border-radius: 999px;
                border: 1.5px solid rgba(255, 255, 255, 0.85);
                background: rgba(15, 23, 42, 0.25);
                font-size: clamp(1rem, 2.1vw, 1.25rem);
                font-weight: 800;
                letter-spacing: 0.14em;
                text-transform: uppercase;
                color: #ffffff;
                text-shadow:
                    0 2px 2px rgba(0, 0, 0, 0.95),
                    0 4px 12px rgba(0, 0, 0, 0.85);
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
                animation: cinePulse 1.8s ease-in-out infinite;
            }

            @keyframes cinePulse {
                0%, 100% {
                    opacity: 1;
                    transform: scale(1);
                }
                50% {
                    opacity: 0.72;
                    transform: scale(1.03);
                }
            }

            .cine-bottom-legend {
                position: fixed;
                left: 50%;
                bottom: 18px;
                transform: translateX(-50%);
                z-index: 4;
                margin: 0;
                padding: 6px 20px;
                border-radius: 999px;
                border: 1.5px solid rgba(255, 255, 255, 0.72);
                background: rgba(15, 23, 42, 0.28);
                font-size: 16px;
                font-weight: 700;
                letter-spacing: 0.08em;
                color: #ffffff;
                text-align: center;
                white-space: nowrap;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
                text-shadow:
                    0 1px 2px rgba(0, 0, 0, 0.95),
                    0 3px 10px rgba(0, 0, 0, 0.85);
                pointer-events: none;
            }

            @media (max-width: 600px) {
                .cine-content {
                    padding: 28px 24px;
                }
                .cine-bottom-legend {
                    bottom: 14px;
                    max-width: 94vw;
                    padding: 6px 16px;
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
        screenEl.style.backgroundSize = cinematicMenuConfig.bgFitMode || 'contain';
        screenEl.style.backgroundPosition = 'center center';
        screenEl.style.backgroundRepeat = 'no-repeat';
        if (src) {
            screenEl.style.backgroundImage = `url("${src}")`;
        } else {
            screenEl.style.backgroundImage = cinematicMenuConfig.fallbackBackground || 'none';
        }
    }

    function initAmbientParticles(bgCanvas) {
        if (!bgCanvas) return;
        const count = cinematicMenuConfig.particleCount || 28;
        cinematicState.particles = [];
        for (let i = 0; i < count; i++) {
            cinematicState.particles.push({
                x: Math.random() * (window.innerWidth || 1280),
                y: Math.random() * (window.innerHeight || 720),
                size: 1.2 + Math.random() * 2,
                vx: 0.4 + Math.random() * 0.9,
                vy: 0.15 + Math.random() * 0.45,
                alpha: 0.25 + Math.random() * 0.45
            });
        }

        function resizeBg() {
            bgCanvas.width = window.innerWidth || 1280;
            bgCanvas.height = window.innerHeight || 720;
        }
        resizeBg();
        window.addEventListener('resize', resizeBg);

        const bctx = bgCanvas.getContext('2d');
        function renderParticles() {
            const screenEl = document.getElementById('cinematic-title-screen');
            if (!screenEl || screenEl.classList.contains('hidden-cine')) {
                cinematicState.rafId = null;
                return;
            }
            if (bctx) {
                bctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
                for (const p of cinematicState.particles) {
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.x > bgCanvas.width + 10) p.x = -10;
                    if (p.y > bgCanvas.height + 10) p.y = -10;

                    bctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
                    bctx.beginPath();
                    bctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    bctx.fill();
                }
            }
            cinematicState.rafId = requestAnimationFrame(renderParticles);
        }

        if (!cinematicState.rafId) {
            cinematicState.rafId = requestAnimationFrame(renderParticles);
        }
    }

    function launchNewGame() {
        const screenEl = document.getElementById('cinematic-title-screen');
        if (screenEl) {
            screenEl.classList.add('hidden-cine');
        }
        if (cinematicState.rafId) {
            cancelAnimationFrame(cinematicState.rafId);
            cinematicState.rafId = null;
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
                <canvas id="cinematic-bg-canvas"></canvas>
                <div id="cinematic-vignette"></div>
                <div class="cine-content">
                    <div class="cine-brand">
                        <h1 class="cine-title">${cinematicMenuConfig.titleText}</h1>
                        <div class="cine-title-accent"></div>
                        <p class="cine-subtitle">${cinematicMenuConfig.subtitleText}</p>
                    </div>
                    <div class="cine-tap-prompt">${cinematicMenuConfig.tapPromptText}</div>
                </div>
                <p class="cine-bottom-legend">${cinematicMenuConfig.footerText}</p>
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
        initAmbientParticles(document.getElementById('cinematic-bg-canvas'));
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

    window.setCinematicMenuBackground = function (imgUrl, fitMode = 'contain') {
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
