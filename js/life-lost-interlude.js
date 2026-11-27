if (!window._lifeLostInterludeSingleton) {
    window._lifeLostInterludeSingleton = true;

    const lifeLostConfig = {
        enabled: true,
        durationMs: 2000,
        titleText: 'PERDISTE UNA VIDA',
        subtitlePrefix: 'Vidas restantes: ',
        postResumeInvulnFrames: 50,
        playSound: true,
        customSoundSrc: 'audio/pierdevida.mp3',
        zIndex: 4500
    };

    const lifeLostRuntime = {
        active: false,
        timerId: null,
        overlayEl: null,
        customAudio: null
    };

    function playLifeLostSound() {
        if (!lifeLostConfig.playSound) return;

        if (lifeLostConfig.customSoundSrc) {
            try {
                if (!lifeLostRuntime.customAudio) {
                    lifeLostRuntime.customAudio = new Audio(lifeLostConfig.customSoundSrc);
                }
                lifeLostRuntime.customAudio.currentTime = 0;
                lifeLostRuntime.customAudio.play().catch(() => {});
                return;
            } catch (e) {}
        }

        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;

            const notes = [
                { freq: 330, start: 0, dur: 0.14 },
                { freq: 247, start: 0.14, dur: 0.18 },
                { freq: 185, start: 0.32, dur: 0.26 }
            ];

            for (const n of notes) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(n.freq, now + n.start);

                gain.gain.setValueAtTime(0.001, now + n.start);
                gain.gain.exponentialRampToValueAtTime(0.14, now + n.start + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + n.start);
                osc.stop(now + n.start + n.dur + 0.02);
            }

            setTimeout(() => {
                ctx.close().catch(() => {});
            }, 800);
        } catch (e) {}
    }

    function getCurrentLives() {
        if (typeof lives === 'number') return lives;
        if (typeof window.lives === 'number') return window.lives;
        if (typeof player !== 'undefined' && player && typeof player.lives === 'number') return player.lives;
        return null;
    }

    function hideInterludeBanner() {
        if (lifeLostRuntime.overlayEl && lifeLostRuntime.overlayEl.parentNode) {
            lifeLostRuntime.overlayEl.parentNode.removeChild(lifeLostRuntime.overlayEl);
        }
        lifeLostRuntime.overlayEl = null;
    }

    function showInterludeBanner(remainingLives) {
        hideInterludeBanner();
        const container = document.querySelector('.game-wrapper') || document.body;
        if (!container) return;

        const box = document.createElement('div');
        box.id = 'life-lost-interlude';
        box.style.cssText = [
            'position:absolute',
            'inset:0',
            `z-index:${lifeLostConfig.zIndex}`,
            'display:flex',
            'align-items:center',
            'justify-content:center',
            'pointer-events:none',
            'background:rgba(2, 6, 23, 0.45)',
            'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif'
        ].join(';');

        const card = document.createElement('div');
        card.style.cssText = [
            'padding:18px 28px',
            'border-radius:14px',
            'background:rgba(15, 23, 42, 0.92)',
            'border:1px solid rgba(248, 113, 113, 0.45)',
            'box-shadow:0 14px 36px rgba(0, 0, 0, 0.6)',
            'text-align:center',
            'color:#f8fafc'
        ].join(';');

        const title = document.createElement('div');
        title.textContent = lifeLostConfig.titleText;
        title.style.cssText = [
            'font-size:18px',
            'font-weight:800',
            'letter-spacing:0.08em',
            'color:#fca5a5'
        ].join(';');

        card.appendChild(title);

        if (typeof remainingLives === 'number') {
            const sub = document.createElement('div');
            sub.textContent = `${lifeLostConfig.subtitlePrefix}${Math.max(0, remainingLives)}`;
            sub.style.cssText = [
                'margin-top:6px',
                'font-size:13px',
                'font-weight:600',
                'color:#e2e8f0'
            ].join(';');
            card.appendChild(sub);
        }

        box.appendChild(card);
        container.appendChild(box);
        lifeLostRuntime.overlayEl = box;
    }

    function resumeAfterLifeLost() {
        lifeLostRuntime.active = false;
        if (lifeLostRuntime.timerId) {
            clearTimeout(lifeLostRuntime.timerId);
            lifeLostRuntime.timerId = null;
        }
        hideInterludeBanner();

        if (typeof player !== 'undefined' && player && typeof player === 'object') {
            const curInv = typeof player.invulnerable === 'number' ? player.invulnerable : 0;
            player.invulnerable = Math.max(curInv, lifeLostConfig.postResumeInvulnFrames || 50);
        }
    }

    function triggerLifeLostInterlude() {
        if (!lifeLostConfig.enabled) return;

        const rem = getCurrentLives();
        if (typeof rem === 'number' && rem <= 0) {
            return;
        }

        if (lifeLostRuntime.timerId) {
            clearTimeout(lifeLostRuntime.timerId);
        }

        lifeLostRuntime.active = true;
        showInterludeBanner(rem);
        playLifeLostSound();

        lifeLostRuntime.timerId = setTimeout(() => {
            resumeAfterLifeLost();
        }, Math.max(300, lifeLostConfig.durationMs || 1350));
    }

    (function hookLifeLostInterlude() {
        function tryHook() {
            if (typeof loseLife === 'function' && !loseLife._lifeLostInterludeHooked) {
                const origLoseLife = loseLife;
                window.loseLife = function () {
                    const beforeLives = getCurrentLives();
                    const res = origLoseLife.apply(this, arguments);
                    const afterLives = getCurrentLives();

                    const lostOneLife =
                        (typeof beforeLives === 'number' && typeof afterLives === 'number' && afterLives < beforeLives) ||
                        beforeLives === null;

                    if (lostOneLife && (typeof afterLives !== 'number' || afterLives > 0)) {
                        triggerLifeLostInterlude();
                    }

                    return res;
                };
                window.loseLife._lifeLostInterludeHooked = true;
            }

            if (typeof update === 'function' && !update._lifeLostInterludeHooked) {
                const origUpdate = update;
                window.update = function () {
                    if (lifeLostRuntime.active) {
                        return;
                    }
                    return origUpdate.apply(this, arguments);
                };
                window.update._lifeLostInterludeHooked = true;
            }

            if (typeof initLevel === 'function' && !initLevel._lifeLostInterludeHooked) {
                const origInit = initLevel;
                window.initLevel = function () {
                    lifeLostRuntime.active = false;
                    if (lifeLostRuntime.timerId) {
                        clearTimeout(lifeLostRuntime.timerId);
                        lifeLostRuntime.timerId = null;
                    }
                    hideInterludeBanner();
                    return origInit.apply(this, arguments);
                };
                window.initLevel._lifeLostInterludeHooked = true;
            }
        }

        tryHook();
        const timer = setInterval(() => {
            tryHook();
            if (
                (!typeof loseLife === 'function' || loseLife._lifeLostInterludeHooked) &&
                typeof update === 'function' && update._lifeLostInterludeHooked &&
                typeof initLevel === 'function' && initLevel._lifeLostInterludeHooked
            ) {
                clearInterval(timer);
            }
        }, 100);
        setTimeout(() => clearInterval(timer), 5000);
    })();
}
