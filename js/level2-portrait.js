// ==========================================
// TRANSICIÓN A VERTICAL ANTES DEL NIVEL 2 (js/level2-portrait.js)
// ==========================================
(function () {
    function isMobileDevice() {
        return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window && window.innerWidth <= 1024);
    }

    function isLandscape() {
        return window.innerWidth > window.innerHeight;
    }

    function tryLockPortrait() {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
            screen.orientation.lock('portrait').catch(() => {});
        }
    }

    function showRotateToPortraitPrompt(onReadyCallback) {
        window._forcePortraitForLevel2 = true;
        tryLockPortrait();

        // Si está en PC o ya está en vertical, arranca directo
        if (!isMobileDevice() || !isLandscape()) {
            onReadyCallback();
            return;
        }

        let overlay = document.getElementById('portrait-prompt-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'portrait-prompt-overlay';
            overlay.style.cssText = `
                position: fixed; inset: 0; z-index: 99999;
                background: rgba(6, 9, 19, 0.96);
                color: #ffffff;
                display: flex; flex-direction: column;
                align-items: center; justify-content: center;
                text-align: center; padding: 24px;
                font-family: system-ui, -apple-system, sans-serif;
            `;
            overlay.innerHTML = `
                <div style="font-size: 54px; margin-bottom: 16px; animation: spinToPortrait 1.6s ease-in-out infinite;">📱</div>
                <h2 style="margin: 0 0 10px; font-size: 22px; color: #facc15; text-transform: uppercase; letter-spacing: 0.08em;">
                    ¡Enderezá el celular!
                </h2>
                <p style="margin: 0 0 22px; font-size: 15px; color: #cbd5e1; max-width: 300px;">
                    El Nivel 2 se juega en <b>vertical</b>. Girá el teléfono para salir a Autopista del Oeste.
                </p>
                <button id="skip-portrait-btn" style="
                    padding: 10px 18px; border-radius: 8px; border: 1px solid #475569;
                    background: #1e293b; color: #94a3b8; font-size: 13px; cursor: pointer;
                ">Continuar igual</button>
                <style>
                    @keyframes spinToPortrait {
                        0%, 20% { transform: rotate(-90deg); }
                        60%, 100% { transform: rotate(0deg); }
                    }
                </style>
            `;
            document.body.appendChild(overlay);
        }

        overlay.style.display = 'flex';

        let finished = false;
        const finishTransition = () => {
            if (finished) return;
            finished = true;
            window.removeEventListener('resize', checkOrientation);
            window.removeEventListener('orientationchange', checkOrientation);
            overlay.style.display = 'none';
            setTimeout(onReadyCallback, 120); // Pequeña pausa para que el navegador recalcule el ancho/alto
        };

        const checkOrientation = () => {
            if (!isLandscape()) {
                finishTransition();
            }
        };

        window.addEventListener('resize', checkOrientation);
        window.addEventListener('orientationchange', checkOrientation);

        const skipBtn = document.getElementById('skip-portrait-btn');
        if (skipBtn) {
            skipBtn.onclick = finishTransition;
        }
    }

    function hookLevel2Start() {
        const fnName = typeof window.startLevel2Sequence === 'function'
            ? 'startLevel2Sequence'
            : (typeof window.startRoadFighterLevel2 === 'function' ? 'startRoadFighterLevel2' : null);

        if (fnName && !window[fnName]._portraitHooked) {
            const origFn = window[fnName];
            window[fnName] = function (...args) {
                showRotateToPortraitPrompt(() => {
                    origFn.apply(this, args);
                });
            };
            window[fnName]._portraitHooked = true;
        }
    }

    hookLevel2Start();
    const timer = setInterval(hookLevel2Start, 200);
    setTimeout(() => clearInterval(timer), 6000);
})();
