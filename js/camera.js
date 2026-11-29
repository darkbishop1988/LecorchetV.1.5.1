// ==========================================
// CÁMARA, ZOOM Y FONDO CONTINUO SIN VIBRACIÓN (js/camera.js)
// ==========================================
if (!window._cameraModuleSingleton) {
    window._cameraModuleSingleton = true;

    const cameraConfig = {
        zoom: 1.95,          // Aumentá o bajá este número para acercar/alejar
        followPlayerY: false, // false = evita cabezazos verticales al saltar
        smoothness: 1.0,      // 1.0 = sigue firme sin vibrar al avanzar (bajá solo si querés lag suave)
        pixelArt: true        // true = nítido pixelado | false = suavizado HD
    };

    const cameraScrollBgConfig = {
        enabled: true,
        // Ruta a la imagen que va a ir pasando (ej: './assets/fondo.png')
        imageSrc: '',
        // Velocidad en píxeles por segundo (ej: 45 = suave y constante en cualquier tasa de Hz)
        scrollSpeedPxPerSec: 45,
        // Dirección: -1 va de derecha a izquierda | 1 va de izquierda a derecha
        direction: -1,
        // Color base si no hay imagen o mientras carga
        baseColor: '#0f172a'
    };

    let camSmoothX = null;
    let camSmoothY = null;

    const cameraScrollBgState = {
        img: new Image(),
        loaded: false,
        scrollOffset: 0,
        lastTimeMs: null
    };

    function loadCameraScrollBg() {
        cameraScrollBgState.loaded = false;
        const src = (cameraScrollBgConfig.imageSrc || '').trim();
        if (!src) return;

        const img = new Image();
        img.onload = () => {
            cameraScrollBgState.img = img;
            cameraScrollBgState.loaded = true;
        };
        img.onerror = () => {
            cameraScrollBgState.loaded = false;
        };
        img.src = src;
    }

    function updateCameraScrollBg(nowMs) {
        if (!cameraScrollBgConfig.enabled) return;
        if (typeof gameRunning !== 'undefined' && !gameRunning) {
            cameraScrollBgState.lastTimeMs = nowMs;
            return;
        }

        if (cameraScrollBgState.lastTimeMs === null) {
            cameraScrollBgState.lastTimeMs = nowMs;
            return;
        }

        const dtSec = Math.min(0.05, Math.max(0, (nowMs - cameraScrollBgState.lastTimeMs) / 1000));
        cameraScrollBgState.lastTimeMs = nowMs;

        cameraScrollBgState.scrollOffset +=
            cameraScrollBgConfig.direction * cameraScrollBgConfig.scrollSpeedPxPerSec * dtSec;
    }

    function drawCameraScrollBg(targetCtx, targetCanvas, nowMs) {
        if (!cameraScrollBgConfig.enabled || !targetCtx || !targetCanvas) return;

        updateCameraScrollBg(nowMs);

        const viewW = Math.floor(targetCanvas.width || 800);
        const viewH = Math.floor(targetCanvas.height || 450);

        targetCtx.save();
        targetCtx.setTransform(1, 0, 0, 1, 0, 0);
        targetCtx.imageSmoothingEnabled = !cameraConfig.pixelArt;

        if (cameraScrollBgConfig.baseColor) {
            targetCtx.fillStyle = cameraScrollBgConfig.baseColor;
            targetCtx.fillRect(0, 0, viewW, viewH);
        }

        if (
            cameraScrollBgState.loaded &&
            cameraScrollBgState.img &&
            cameraScrollBgState.img.complete &&
            cameraScrollBgState.img.naturalWidth > 0 &&
            viewW > 0
        ) {
            const tileW = viewW;
            const rawMod = cameraScrollBgState.scrollOffset % tileW;
            const wrapped = ((rawMod % tileW) + tileW) % tileW;
            const startX = Math.floor(wrapped - tileW);

            for (let x = startX; x < viewW + tileW; x += tileW) {
                targetCtx.drawImage(cameraScrollBgState.img, Math.floor(x), 0, tileW, viewH);
            }
        }

        targetCtx.restore();
    }

    window.setCameraScrollBackground = function (src, options = {}) {
        cameraScrollBgConfig.imageSrc = src || '';
        if (typeof options.scrollSpeedPxPerSec === 'number') {
            cameraScrollBgConfig.scrollSpeedPxPerSec = options.scrollSpeedPxPerSec;
        }
        if (typeof options.direction === 'number') {
            cameraScrollBgConfig.direction = options.direction >= 0 ? 1 : -1;
        }
        if (typeof options.pixelArt === 'boolean') {
            cameraConfig.pixelArt = options.pixelArt;
        }
        if (options.baseColor) {
            cameraScrollBgConfig.baseColor = options.baseColor;
        }
        loadCameraScrollBg();
    };

    loadCameraScrollBg();

    function initCameraWrapper() {
        if (typeof draw !== 'function' || typeof canvas === 'undefined' || !canvas || !ctx) {
            return false;
        }
        if (draw._unifiedCameraHooked) return true;

        const originalDraw = draw;

        window.draw = function () {
            const nowMs = performance.now();
            const isPlaying = typeof gameRunning === 'undefined' ? true : Boolean(gameRunning);
            const z = isPlaying ? (cameraConfig.zoom || 1) : 1;
            const viewW = canvas.width / z;
            const viewH = canvas.height / z;
            const internalCamX = typeof cameraX !== 'undefined' ? cameraX : 0;

            drawCameraScrollBg(ctx, canvas, nowMs);

            if (!isPlaying || z === 1) {
                camSmoothX = null;
                camSmoothY = null;

                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.imageSmoothingEnabled = !cameraConfig.pixelArt;
                originalDraw();
                ctx.restore();
                return;
            }

            const desiredWorldX = typeof player !== 'undefined' && player
                ? Math.max(0, player.x - viewW * 0.28)
                : internalCamX;

            const desiredWorldY = typeof player !== 'undefined' && player && cameraConfig.followPlayerY
                ? player.y + (player.height || 32) * 0.5
                : 315;

            const factor = Math.max(0.01, Math.min(1, cameraConfig.smoothness));
            if (camSmoothX === null || factor >= 1) {
                camSmoothX = desiredWorldX;
            } else {
                camSmoothX += (desiredWorldX - camSmoothX) * factor;
            }

            if (camSmoothY === null || factor >= 1) {
                camSmoothY = desiredWorldY;
            } else {
                camSmoothY += (desiredWorldY - camSmoothY) * factor;
            }

            const minCenterY = viewH * 0.5;
            const maxCenterY = Math.max(minCenterY, (canvas.height || 450) - viewH * 0.5);
            const clampedCenterY = Math.min(maxCenterY, Math.max(minCenterY, camSmoothY));

            ctx.save();
            ctx.imageSmoothingEnabled = !cameraConfig.pixelArt;
            ctx.scale(z, z);
            ctx.translate(
                -Math.round(camSmoothX - internalCamX),
                -Math.round(clampedCenterY - viewH * 0.5)
            );

            originalDraw();
            ctx.restore();
        };

        window.draw._unifiedCameraHooked = true;
        return true;
    }

    function bootCamera() {
        if (!initCameraWrapper()) {
            const timer = setInterval(() => {
                if (initCameraWrapper()) clearInterval(timer);
            }, 100);
            setTimeout(() => clearInterval(timer), 5000);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootCamera, { once: true });
    } else {
        bootCamera();
    }
}
