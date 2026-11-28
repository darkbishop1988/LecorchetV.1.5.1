// ==========================================
// RETORNO LIMPIO AL MENÚ PRINCIPAL — NIVEL 2 (js/level2-menu.js)
// ==========================================
if (!window._level2MenuSingleton) {
    window._level2MenuSingleton = true;

    function resetMenuScaleAndVisibility(el) {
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
        el.style.setProperty('transform', 'none');
        el.style.setProperty('zoom', '1');
    }

    function hideLevel1Hud() {
        const level1Hud = document.querySelectorAll(
            '#hud, .hud, #top-hud, .top-hud, #score, #coins, #lives, .score, .coins, .lives'
        );
        level1Hud.forEach((el) => {
            if (el && !el.closest('#main-menu-screen')) {
                el.style.setProperty('display', 'none', 'important');
            }
        });
    }

    function resetCanvasAfterLevel2() {
        const canvas =
            document.getElementById('gameCanvas') ||
            document.getElementById('game-canvas') ||
            document.querySelector('canvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
        }

        canvas.width = 0;
        canvas.height = 0;
        canvas.removeAttribute('width');
        canvas.removeAttribute('height');
        canvas.style.removeProperty('transform');
        canvas.style.removeProperty('zoom');
        canvas.style.removeProperty('width');
        canvas.style.removeProperty('height');
        canvas.style.setProperty('width', '100%', 'important');
        canvas.style.setProperty('height', 'auto', 'important');
        canvas.style.setProperty('max-height', '100%', 'important');
        canvas.style.setProperty('transform', 'none', 'important');
        canvas.style.setProperty('zoom', '1', 'important');
    }

    function applyMenuPass() {
        const wrapper = document.querySelector('.game-wrapper');
        if (wrapper) {
            wrapper.style.removeProperty('transform');
            wrapper.style.removeProperty('zoom');
            wrapper.style.setProperty('transform', 'none');
            wrapper.style.setProperty('zoom', '1');
        }

        resetCanvasAfterLevel2();

        const selectors = [
            '#main-menu-screen',
            '#start-screen',
            '.start-screen',
            '#menu-screen',
            '.menu-screen',
            '#main-menu',
            '.main-menu'
        ];

        selectors.forEach((sel) => {
            document.querySelectorAll(sel).forEach((el) => {
                resetMenuScaleAndVisibility(el);
            });
        });

        hideLevel1Hud();
    }

    function restoreMainMenuNormalScale() {
        applyMenuPass();

        if (typeof window.showMainMenu === 'function') {
            try {
                window.showMainMenu();
            } catch (_) {}
        }

        applyMenuPass();
        window.dispatchEvent(new Event('resize'));

        setTimeout(() => {
            applyMenuPass();
            window.dispatchEvent(new Event('resize'));
            if (typeof window.applyFixedBackground === 'function') {
                try {
                    window.applyFixedBackground();
                } catch (_) {}
            }
        }, 60);
    }

    window.restoreMainMenuNormalScale = restoreMainMenuNormalScale;
}
