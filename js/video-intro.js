// ==========================================
// CINEMÁTICA PREVIA A LA PARTIDA (js/video-intro.js)
// ==========================================
if (!window._videoIntroSingleton) {
    window._videoIntroSingleton = true;

    const slidesIntroConfig = {
        enabled: true,
        showOnlyOncePerSession: true, // Se muestra una sola vez por carga de página
        musicTrack: 'intro',        // Pista de intro en js/audio.js ('audio/intr.mp3')
        gameplayTrack: 'game',      // Pista de partida en js/audio.js ('audio/partid.mp3')
        images: [
            'assets/escena1.jpg',
            'assets/escena2.jpg',
            'assets/escena3.gif'
        ],
        subtitles: [
            '¡Le corchet!!! te mande a llamar por que hay que limpiar el Deposito Haedo. Necesito que vayas y pongas orden',
            'Mi primer encargo, el jefe Bitume me dijo que tengo que limpiar todo antes de llegar a Liniers...',
            'Quien sabe... que podremos encontrar ahi...'
        ],
        nextLabel: 'SEGUIR ▶',
        startLabel: 'JUGAR ▶',
        skipLabel: 'SALTAR ⏭',
        allowSkip: true,
        zIndex: 5500
    };

    const slidesIntroRuntime = {
        playing: false,
        alreadyShownThisSession: false,
        overlayEl: null,
        currentIndex: 0,
        lastActionTime: 0
    };

    function playAudioState(trackName) {
        if (!trackName) return;
        try {
            if (window.gameAudio && typeof window.gameAudio.setTrack === 'function') {
                window.gameAudio.setTrack(trackName);
            } else if (typeof setAudioTrack === 'function') {
                setAudioTrack(trackName);
            }
        } catch (_) {}
    }

    function activateOrientationAfterIntro() {
        window._orientationGuardActive = true;
        try {
            if (window.gameOrientation && typeof window.gameOrientation.sync === 'function') {
                window.gameOrientation.sync();
            }
        } catch (_) {}
    }

    function cleanupSlidesIntro() {
        window._introSlidesActive = false;
        if (slidesIntroRuntime.overlayEl && slidesIntroRuntime.overlayEl.parentNode) {
            slidesIntroRuntime.overlayEl.parentNode.removeChild(slidesIntroRuntime.overlayEl);
        }
        slidesIntroRuntime.overlayEl = null;
        slidesIntroRuntime.currentIndex = 0;
        slidesIntroRuntime.playing = false;
    }

    function playThreeImagesIntro(onComplete) {
        if (
            !slidesIntroConfig.enabled ||
            slidesIntroRuntime.playing ||
            (slidesIntroConfig.showOnlyOncePerSession && slidesIntroRuntime.alreadyShownThisSession)
        ) {
            activateOrientationAfterIntro();
            onComplete();
            return;
        }

        const list = Array.isArray(slidesIntroConfig.images) && slidesIntroConfig.images.length > 0
            ? slidesIntroConfig.images
            : ['', '', ''];

        const container = document.querySelector('.game-wrapper') || document.body;
        if (!container) {
            activateOrientationAfterIntro();
            onComplete();
            return;
        }

        slidesIntroRuntime.playing = true;
        slidesIntroRuntime.alreadyShownThisSession = true;
        slidesIntroRuntime.currentIndex = 0;
        slidesIntroRuntime.lastActionTime = Date.now();
        window._introSlidesActive = true;

        // Arranca la música de intro al abrir la secuencia; no se corta al avanzar o saltar
        playAudioState(slidesIntroConfig.musicTrack);

        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            cleanupSlidesIntro();
            activateOrientationAfterIntro();
            playAudioState(slidesIntroConfig.gameplayTrack);
            onComplete();
        };

        const canTriggerAction = () => {
            const now = Date.now();
            if (now - slidesIntroRuntime.lastActionTime < 180) return false;
            slidesIntroRuntime.lastActionTime = now;
            return true;
        };

        const overlay = document.createElement('div');
        overlay.id = 'pregame-slides-intro';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            `z-index:${slidesIntroConfig.zIndex}`,
            'display:flex',
            'flex-direction:column',
            'align-items:center',
            'justify-content:center',
            'gap:24px',
            'padding:24px',
            'background:radial-gradient(circle at center, #1e293b 0%, #020617 100%)',
            'color:#f8fafc',
            'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
            'box-sizing:border-box'
        ].join(';');

        const frameBox = document.createElement('div');
        frameBox.style.cssText = [
            'position:relative',
            'width:min(820px, 94vw)',
            'height:min(460px, 62vh)',
            'border-radius:14px',
            'overflow:hidden',
            'border:1px solid rgba(255,255,255,0.18)',
            'background:#0f172a',
            'box-shadow:0 20px 50px rgba(0,0,0,0.65)',
            'display:flex',
            'align-items:center',
            'justify-content:center'
        ].join(';');

        const imgEl = document.createElement('img');
        imgEl.alt = 'Escena previa al juego';
        imgEl.style.cssText = [
            'width:100%',
            'height:100%',
            'object-fit:cover',
            'display:none'
        ].join(';');

        const fallbackLabel = document.createElement('div');
        fallbackLabel.style.cssText = [
            'padding:16px',
            'text-align:center',
            'font-size:18px',
            'font-weight:800',
            'letter-spacing:0.08em',
            'color:#fde047'
        ].join(';');

        // --- CAJA DE SUBTÍTULOS FLOTANTE ---
        const subtitleBox = document.createElement('div');
        subtitleBox.style.cssText = [
            'position:absolute',
            'bottom:0',
            'left:0',
            'width:100%',
            'padding:20px',
            'background:linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)',
            'color:#fff',
            'font-size:16px',
            'font-weight:600',
            'text-align:center',
            'text-shadow:0 2px 10px rgba(0,0,0,0.7)',
            'box-sizing:border-box',
            'pointer-events:none',
            'opacity:0',
            'transition:opacity 0.3s ease'
        ].join(';');

        frameBox.appendChild(imgEl);
        frameBox.appendChild(fallbackLabel);
        frameBox.appendChild(subtitleBox);
        overlay.appendChild(frameBox);

        const controlsBar = document.createElement('div');
        controlsBar.style.cssText = [
            'display:flex',
            'align-items:center',
            'justify-content:center',
            'gap:12px',
            'flex-wrap:wrap'
        ].join(';');

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.style.cssText = [
            'padding:10px 22px',
            'border-radius:10px',
            'border:1px solid rgba(250,204,21,0.55)',
            'background:#eab308',
            'color:#0f172a',
            'font-size:13px',
            'font-weight:800',
            'letter-spacing:0.07em',
            'cursor:pointer',
            'touch-action:manipulation'
        ].join(';');

        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.textContent = slidesIntroConfig.skipLabel;
        skipBtn.style.cssText = [
            'padding:10px 16px',
            'border-radius:10px',
            'border:1px solid rgba(255,255,255,0.25)',
            'background:rgba(15,23,42,0.85)',
            'color:#f8fafc',
            'font-size:13px',
            'font-weight:700',
            'letter-spacing:0.06em',
            'cursor:pointer',
            'touch-action:manipulation'
        ].join(';');

        function renderSlide(idx) {
            const total = list.length;
            const src = list[idx] || '';
            const sub = (slidesIntroConfig.subtitles && slidesIntroConfig.subtitles[idx])
                ? slidesIntroConfig.subtitles[idx]
                : '';

            subtitleBox.textContent = sub;
            subtitleBox.style.opacity = sub ? '1' : '0';

            if (src) {
                imgEl.style.display = 'none';
                fallbackLabel.style.display = 'none';
                imgEl.onload = () => {
                    fallbackLabel.style.display = 'none';
                    imgEl.style.display = 'block';
                };
                imgEl.onerror = () => {
                    imgEl.style.display = 'none';
                    fallbackLabel.style.display = 'block';
                };
                imgEl.src = '';
                imgEl.src = src;
            } else {
                imgEl.style.display = 'none';
                fallbackLabel.style.display = 'block';
            }

            const isLast = idx >= total - 1;
            nextBtn.textContent = isLast ? slidesIntroConfig.startLabel : slidesIntroConfig.nextLabel;
        }

        nextBtn.addEventListener('click', () => {
            if (!canTriggerAction()) return;
            if (slidesIntroRuntime.currentIndex < list.length - 1) {
                slidesIntroRuntime.currentIndex++;
                renderSlide(slidesIntroRuntime.currentIndex);
            } else {
                finish();
            }
        });

        skipBtn.addEventListener('click', () => {
            if (!canTriggerAction()) return;
            finish();
        });

        controlsBar.appendChild(nextBtn);
        if (slidesIntroConfig.allowSkip) {
            controlsBar.appendChild(skipBtn);
        }
        overlay.appendChild(controlsBar);

        container.appendChild(overlay);
        slidesIntroRuntime.overlayEl = overlay;
        renderSlide(0);
    }

    (function hookStartGameForSlides() {
        function attach() {
            if (typeof startGame === 'function' && !startGame._videoIntroHooked) {
                const origStartGame = startGame;
                window.startGame = function () {
                    const self = this;
                    const args = arguments;

                    if (slidesIntroConfig.showOnlyOncePerSession && slidesIntroRuntime.alreadyShownThisSession) {
                        activateOrientationAfterIntro();
                        return origStartGame.apply(self, args);
                    }

                    const startScreen = document.getElementById('start-screen');
                    if (startScreen) startScreen.classList.add('hidden');

                    playThreeImagesIntro(() => {
                        origStartGame.apply(self, args);
                    });
                };
                window.startGame._videoIntroHooked = true;
            }
        }

        attach();
        const timer = setInterval(() => {
            attach();
            if (typeof startGame === 'function' && startGame._videoIntroHooked) {
                clearInterval(timer);
            }
        }, 100);
        setTimeout(() => clearInterval(timer), 6000);
    })();
}
