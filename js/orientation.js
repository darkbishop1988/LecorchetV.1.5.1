// ==========================================
// AVISO / BLOQUEO DE ORIENTACIÓN HORIZONTAL (js/orientation.js)
// ==========================================
if (!window._orientationGuardSingleton) {
    window._orientationGuardSingleton = true;

    const orientationConfig = {
        enabled: true,
        requireLandscape: true,
        // Solo aplica en pantallas chicas o dispositivos táctiles para no joder en PC de escritorio
        onlyMobileOrTouch: true,
        maxMobileWidth: 950,
        // Si es true, tapa la pantalla hasta que gire; si es false, deja un botón para continuar igual
        strictBlock: true,
        zIndex: 7000,
        title: 'GIRÁ EL CELULAR',
        message: 'Para jugar mejor y ver toda la pista, poné la pantalla en horizontal.',
        dismissLabel: 'JUGAR IGUAL ▶'
    };

    const orientationState = {
        overlayEl: null,
        dismissedTemporarily: false,
        lastOrientation: null
    };

    function isMobileOrTouchDevice() {
        if (!orientationConfig.onlyMobileOrTouch) return true;
        const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        const isSmallViewport = Math.min(window.innerWidth, window.innerHeight) <= orientationConfig.maxMobileWidth;
        return Boolean(hasTouch || isSmallViewport);
    }

    function isPortraitNow() {
        if (window.screen && window.screen.orientation && typeof window.screen.orientation.type === 'string') {
            if (window.screen.orientation.type.startsWith('portrait')) return true;
            if (window.screen.orientation.type.startsWith('landscape')) return false;
        }
        return window.innerHeight > window.innerWidth;
    }

    function tryLockLandscape() {
        try {
            if (
                window.screen &&
                window.screen.orientation &&
                typeof window.screen.orientation.lock === 'function'
            ) {
                window.screen.orientation.lock('landscape').catch(() => {});
            }
        } catch (_) {}
    }

    function createOrientationOverlay() {
        if (orientationState.overlayEl) return orientationState.overlayEl;

        const overlay = document.createElement('div');
        overlay.id = 'orientation-guard-overlay';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            `z-index:${orientationConfig.zIndex}`,
            'display:none',
            'flex-direction:column',
            'align-items:center',
            'justify-content:center',
            'gap:16px',
            'padding:24px',
            'text-align:center',
            'background:rgba(2, 6, 23, 0.94)',
            'backdrop-filter:blur(6px)',
            'color:#f8fafc',
            'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
            'box-sizing:border-box'
        ].join(';');

        const iconBox = document.createElement('div');
        iconBox.textContent = '📱↻';
        iconBox.style.cssText = [
            'font-size:48px',
            'line-height:1',
            'color:#facc15',
            'text-shadow:0 6px 24px rgba(250,204,21,0.25)'
        ].join(';');

        const titleEl = document.createElement('div');
        titleEl.textContent = orientationConfig.title;
        titleEl.style.cssText = [
            'font-size:22px',
            'font-weight:900',
            'letter-spacing:0.08em',
            'color:#fde047'
        ].join(';');

        const msgEl = document.createElement('div');
        msgEl.textContent = orientationConfig.message;
        msgEl.style.cssText = [
            'max-width:340px',
            'font-size:15px',
            'line-height:1.45',
            'color:#e2e8f0'
        ].join(';');

        overlay.appendChild(iconBox);
        overlay.appendChild(titleEl);
        overlay.appendChild(msgEl);

        if (!orientationConfig.strictBlock) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = orientationConfig.dismissLabel;
            btn.style.cssText = [
                'margin-top:6px',
                'padding:10px 20px',
                'border-radius:10px',
                'border:1px solid rgba(250,204,21,0.6)',
                'background:#eab308',
                'color:#0f172a',
                'font-size:13px',
                'font-weight:800',
                'letter-spacing:0.06em',
                'cursor:pointer',
                'touch-action:manipulation'
            ].join(';');
            btn.addEventListener('click', () => {
                orientationState.dismissedTemporarily = true;
                syncOrientationOverlay();
            });
            overlay.appendChild(btn);
        }

        const container = document.querySelector('.game-wrapper') || document.body;
        container.appendChild(overlay);
        orientationState.overlayEl = overlay;
        return overlay;
    }

    function syncOrientationOverlay() {
        const overlay = createOrientationOverlay();
        if (!orientationConfig.enabled || !orientationConfig.requireLandscape) {
            overlay.style.display = 'none';
            return;
        }

        const portrait = isPortraitNow();
        const currentMode = portrait ? 'portrait' : 'landscape';

        // Si el usuario giró a horizontal y volvió a vertical, se resetea el cierre temporal
        if (orientationState.lastOrientation === 'landscape' && currentMode === 'portrait') {
            orientationState.dismissedTemporarily = false;
        }
        orientationState.lastOrientation = currentMode;

        // Solo aparece después de terminar las escenas de intro (window._orientationGuardActive)
        const shouldShow =
            Boolean(window._orientationGuardActive) &&
            isMobileOrTouchDevice() &&
            portrait &&
            (orientationConfig.strictBlock || !orientationState.dismissedTemporarily);

        overlay.style.display = shouldShow ? 'flex' : 'none';
    }

    window.addEventListener('resize', syncOrientationOverlay, { passive: true });
    window.addEventListener('orientationchange', () => {
        setTimeout(syncOrientationOverlay, 120);
    }, { passive: true });

    document.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement) {
            tryLockLandscape();
        }
        syncOrientationOverlay();
    });

    window.addEventListener('pointerdown', () => {
        if (window._orientationGuardActive && isMobileOrTouchDevice() && isPortraitNow()) {
            tryLockLandscape();
        }
    }, { passive: true });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncOrientationOverlay);
    } else {
        syncOrientationOverlay();
    }

    window.gameOrientation = {
        activate: function () {
            window._orientationGuardActive = true;
            syncOrientationOverlay();
        },
        sync: syncOrientationOverlay,
        tryLockLandscape: tryLockLandscape
    };
}
