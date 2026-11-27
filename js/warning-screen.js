if (!window._warningScreenSingleton) {
    window._warningScreenSingleton = true;

    const warningScreenConfig = {
        enabled: true,
        badge: 'ADVERTENCIA',
        title: 'AVISO IMPORTANTE',
        message: 'Este juego fue creado sin malas intenciones.Los sprites y el personaje son ficticios,no asemejan realidad.Puede jugar libremente,pero al hacerlo acepta terminos y condiciones,caso contrario ,toque salir',
        buttonText: 'ENTENDIDO, CONTINUAR',
        leaveButtonText: 'NO SALIR',
        redirectUrl: 'https://homers-webpage.vercel.app/',
        openInNewTab: false,
        allowClickBackdrop: false,
        allowEnterKey: true,
        fadeOutMs: 220,
        zIndex: 9999
    };

    const warningRuntime = {
        dismissed: false,
        overlayEl: null,
        hiddenIntroEl: null,
        prevIntroDisplay: '',
        keyHandler: null
    };

    function getIntroElement() {
        return document.getElementById('intro-screen');
    }

    function hideIntroTemporarily() {
        const intro = getIntroElement();
        if (!intro || warningRuntime.dismissed) return;
        if (!warningRuntime.hiddenIntroEl) {
            warningRuntime.hiddenIntroEl = intro;
            warningRuntime.prevIntroDisplay = intro.style.display || '';
        }
        intro.style.display = 'none';
    }

    function revealIntroNow() {
        const intro = warningRuntime.hiddenIntroEl || getIntroElement();
        if (intro) {
            intro.style.display = warningRuntime.prevIntroDisplay || '';
        }
        if (typeof showIntro === 'function') {
            try { showIntro(); } catch (e) {}
        }
    }

    function goToRedirectPage() {
        const url = (warningScreenConfig.redirectUrl || '').trim();
        if (!url) return;
        if (warningScreenConfig.openInNewTab) {
            window.open(url, '_blank', 'noopener,noreferrer');
        } else {
            window.location.href = url;
        }
    }

    function dismissWarningScreen() {
        if (warningRuntime.dismissed) return;
        warningRuntime.dismissed = true;

        if (warningRuntime.keyHandler) {
            window.removeEventListener('keydown', warningRuntime.keyHandler);
        }

        const el = warningRuntime.overlayEl;
        revealIntroNow();

        if (!el) return;
        el.style.transition = `opacity ${warningScreenConfig.fadeOutMs}ms ease`;
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';

        setTimeout(() => {
            if (el && el.parentNode) {
                el.parentNode.removeChild(el);
            }
        }, warningScreenConfig.fadeOutMs + 40);
    }

    function buildWarningOverlay() {
        if (!warningScreenConfig.enabled || warningRuntime.dismissed || warningRuntime.overlayEl) {
            return;
        }

        hideIntroTemporarily();

        const container = document.querySelector('.game-wrapper') || document.body;
        if (!container) return;

        const overlay = document.createElement('div');
        overlay.id = 'pre-intro-warning-screen';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            `z-index:${warningScreenConfig.zIndex}`,
            'display:flex',
            'align-items:center',
            'justify-content:center',
            'padding:24px',
            'background:radial-gradient(circle at center, rgba(15, 23, 42, 0.96) 0%, rgba(2, 6, 23, 0.99) 100%)',
            'color:#f8fafc',
            'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
            'text-align:center',
            'opacity:1',
            'user-select:none',
            '-webkit-tap-highlight-color:transparent'
        ].join(';');

        const card = document.createElement('div');
        card.style.cssText = [
            'max-width:460px',
            'width:100%',
            'padding:28px 24px',
            'border-radius:16px',
            'background:rgba(15, 23, 42, 0.88)',
            'border:1px solid rgba(248, 113, 113, 0.35)',
            'box-shadow:0 20px 50px rgba(0, 0, 0, 0.65)',
            'display:flex',
            'flex-direction:column',
            'align-items:center',
            'gap:14px'
        ].join(';');

        if (warningScreenConfig.badge) {
            const badge = document.createElement('span');
            badge.textContent = warningScreenConfig.badge;
            badge.style.cssText = [
                'font-size:11px',
                'font-weight:700',
                'letter-spacing:0.14em',
                'padding:4px 10px',
                'border-radius:999px',
                'background:rgba(239, 68, 68, 0.16)',
                'color:#fca5a5',
                'border:1px solid rgba(248, 113, 113, 0.35)'
            ].join(';');
            card.appendChild(badge);
        }

        const title = document.createElement('h2');
        title.textContent = warningScreenConfig.title;
        title.style.cssText = [
            'margin:0',
            'font-size:22px',
            'font-weight:800',
            'letter-spacing:0.04em',
            'color:#ffffff'
        ].join(';');
        card.appendChild(title);

        const msg = document.createElement('p');
        msg.textContent = warningScreenConfig.message;
        msg.style.cssText = [
            'margin:0',
            'font-size:14px',
            'line-height:1.55',
            'color:#cbd5e1'
        ].join(';');
        card.appendChild(msg);

        const actions = document.createElement('div');
        actions.style.cssText = [
            'margin-top:8px',
            'display:flex',
            'flex-wrap:wrap',
            'gap:10px',
            'justify-content:center'
        ].join(';');

        const btnContinue = document.createElement('button');
        btnContinue.type = 'button';
        btnContinue.textContent = warningScreenConfig.buttonText;
        btnContinue.style.cssText = [
            'padding:11px 20px',
            'border-radius:10px',
            'border:1px solid rgba(255, 255, 255, 0.2)',
            'background:#ef4444',
            'color:#ffffff',
            'font-size:13px',
            'font-weight:700',
            'letter-spacing:0.06em',
            'cursor:pointer',
            'transition:transform 0.12s ease, background 0.15s ease'
        ].join(';');

        btnContinue.addEventListener('pointerenter', () => {
            btnContinue.style.background = '#dc2626';
            btnContinue.style.transform = 'scale(1.02)';
        });
        btnContinue.addEventListener('pointerleave', () => {
            btnContinue.style.background = '#ef4444';
            btnContinue.style.transform = 'scale(1)';
        });
        btnContinue.addEventListener('click', (e) => {
            e.stopPropagation();
            dismissWarningScreen();
        });

        const btnLeave = document.createElement('button');
        btnLeave.type = 'button';
        btnLeave.textContent = warningScreenConfig.leaveButtonText || 'NO SALIR';
        btnLeave.style.cssText = [
            'padding:11px 20px',
            'border-radius:10px',
            'border:1px solid rgba(148, 163, 184, 0.35)',
            'background:rgba(30, 41, 59, 0.85)',
            'color:#e2e8f0',
            'font-size:13px',
            'font-weight:700',
            'letter-spacing:0.06em',
            'cursor:pointer',
            'transition:transform 0.12s ease, background 0.15s ease'
        ].join(';');

        btnLeave.addEventListener('pointerenter', () => {
            btnLeave.style.background = 'rgba(51, 65, 85, 0.95)';
            btnLeave.style.transform = 'scale(1.02)';
        });
        btnLeave.addEventListener('pointerleave', () => {
            btnLeave.style.background = 'rgba(30, 41, 59, 0.85)';
            btnLeave.style.transform = 'scale(1)';
        });
        btnLeave.addEventListener('click', (e) => {
            e.stopPropagation();
            goToRedirectPage();
        });

        actions.appendChild(btnContinue);
        actions.appendChild(btnLeave);
        card.appendChild(actions);
        overlay.appendChild(card);

        if (warningScreenConfig.allowClickBackdrop) {
            overlay.addEventListener('click', () => dismissWarningScreen());
        }

        if (warningScreenConfig.allowEnterKey) {
            warningRuntime.keyHandler = (e) => {
                if (warningRuntime.dismissed) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    dismissWarningScreen();
                }
            };
            window.addEventListener('keydown', warningRuntime.keyHandler);
        }

        container.appendChild(overlay);
        warningRuntime.overlayEl = overlay;
    }

    function initWarningBeforeIntro() {
        if (!warningScreenConfig.enabled) return;
        buildWarningOverlay();
        hideIntroTemporarily();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initWarningBeforeIntro();
            setTimeout(hideIntroTemporarily, 50);
        }, { once: true });
    } else {
        initWarningBeforeIntro();
        setTimeout(hideIntroTemporarily, 50);
    }
}
