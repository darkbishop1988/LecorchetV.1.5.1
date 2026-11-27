// ==========================================
// FONDO ESTABLE SIN CABECEO (js/steady-background.js)
// ==========================================
if (!window._steadyBackgroundSingleton) {
    window._steadyBackgroundSingleton = true;

    const steadyBgConfig = {
        enabled: true,
        // Ruta a imagen de fondo en partida (ej: './assets/fondo-juego.png'). Dejá '' para usar color/degradado
        imageSrc: '',
        // Color o degradado base si no usás imagen o mientras carga
        fallbackColor: '#0f172a',
        // 0 = fondo totalmente fijo | 0.15 - 0.35 = parallax suave sin vibración
        parallaxFactor: '0,30',
        // 'stretch' = ajusta al tamaño del canvas | 'repeat' = repite horizontalmente
        mode: 'stretch'
    };

    const steadyBgState = {
        img: new Image(),
        loaded: false,
        lastDrawAt: 0
    };

    function loadSteadyBackgroundImage() {
        steadyBgState.loaded = false;
        const src = (steadyBgConfig.imageSrc || '').trim();
        if (!src) return;

        const img = new Image();
        img.onload = () => {
            steadyBgState.img = img;
            steadyBgState.loaded = true;
        };
        img.onerror = () => {
            steadyBgState.loaded = false;
        };
        img.src = src;
    }

    function drawSteadyBackground(targetCtx, targetCanvas) {
        if (!steadyBgConfig.enabled || !targetCtx || !targetCanvas) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) return;

        const now = performance.now();
        if (now - steadyBgState.lastDrawAt < 2) return;
        steadyBgState.lastDrawAt = now;

        const w = targetCanvas.width || 800;
        const h = targetCanvas.height || 450;
        const cam = typeof cameraX === 'number' ? Math.round(cameraX) : 0;

        targetCtx.save();
        targetCtx.setTransform(1, 0, 0, 1, 0, 0);

        // Base sólida limpia para evitar cualquier rastro o parpadeo
        targetCtx.fillStyle = steadyBgConfig.fallbackColor || '#0f172a';
        targetCtx.fillRect(0, 0, w, h);

        if (steadyBgState.loaded && steadyBgState.img.complete && steadyBgState.img.naturalWidth > 0) {
            const offset = Math.round(-(cam * steadyBgConfig.parallaxFactor));

            if (steadyBgConfig.mode === 'repeat') {
                const tileW = Math.max(1, Math.round(w));
                const startX = ((offset % tileW) + tileW) % tileW - tileW;
                for (let x = startX; x < w + tileW; x += tileW) {
                    targetCtx.drawImage(steadyBgState.img, Math.round(x), 0, tileW, h);
                }
            } else {
                // Fondo fijo o desplazado con redondeo exacto
                targetCtx.drawImage(steadyBgState.img, offset, 0, w, h);
            }
        }

        targetCtx.restore();
    }

    window.setGameBackground = function (src, options = {}) {
        steadyBgConfig.imageSrc = src || '';
        if (typeof options.parallaxFactor === 'number') {
            steadyBgConfig.parallaxFactor = options.parallaxFactor;
        }
        if (options.mode) {
            steadyBgConfig.mode = options.mode;
        }
        if (options.fallbackColor) {
            steadyBgConfig.fallbackColor = options.fallbackColor;
        }
        loadSteadyBackgroundImage();
    };

    loadSteadyBackgroundImage();

    (function hookSteadyBackground() {
        function tryHook() {
            if (typeof draw === 'function' && !draw._steadyBgHooked) {
                const origDraw = draw;
                window.draw = function () {
                    if (typeof ctx !== 'undefined' && ctx && typeof canvas !== 'undefined' && canvas) {
                        drawSteadyBackground(ctx, canvas);
                    }
                    return origDraw.apply(this, arguments);
                };
                window.draw._steadyBgHooked = true;
            }
        }

        tryHook();
        const id = setInterval(() => {
            tryHook();
            if (typeof draw === 'function' && draw._steadyBgHooked) {
                clearInterval(id);
            }
        }, 100);
        setTimeout(() => clearInterval(id), 5000);
    })();
}

