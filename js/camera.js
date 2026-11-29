// ==========================================
// CÁMARA, ZOOM Y ARENA BLOQUEADA — PARTE 1/2 (js/camera.js)
// ==========================================
if (!window._cameraModuleSingleton) {
    window._cameraModuleSingleton = true;

    const cameraConfig = {
        zoom: 1.62,           // Vista más alejada (antes estaba en 1.95)
        bossArenaZoom: 1.28,  // Aleja un poco más al entrar con el jefe para ver toda la arena
        followPlayerY: false,
        smoothness: 0.14,     // Transición suave al encuadrar la arena
        pixelArt: true
    };

    const cameraScrollBgConfig = {
        enabled: true,
        imageSrc: '',
        scrollSpeedPxPerSec: 45,
        direction: -1,
        baseColor: '#0f172a'
    };

    let camSmoothX = null;
    let camSmoothY = null;
    let currentDynamicZoom = cameraConfig.zoom;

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

  // ==========================================
// CÁMARA, ZOOM Y ARENA BLOQUEADA — PARTE 2/2 (js/camera.js)
// ==========================================
    // ==========================================
// CÁMARA Y ZOOM LIBRE — PARTE 2/2 (js/camera.js)
// ==========================================
    function initCameraWrapper() {
        if (typeof draw !== 'function' || typeof canvas === 'undefined' || !canvas || !ctx) {
            return false;
        }
        if (draw._unifiedCameraHooked) return true;

        const originalDraw = draw;

        window.draw = function () {
            const nowMs = performance.now();
            const isPlaying = typeof gameRunning === 'undefined' ? true : Boolean(gameRunning);
            const internalCamX = typeof cameraX !== 'undefined' ? cameraX : 0;
            const maxLevelW = typeof window.levelWidth === 'number' ? window.levelWidth : 6000;

            drawCameraScrollBg(ctx, canvas, nowMs);

            if (!isPlaying) {
                camSmoothX = null;
                camSmoothY = null;
                currentDynamicZoom = cameraConfig.zoom;

                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.imageSmoothingEnabled = !cameraConfig.pixelArt;
                originalDraw();
                ctx.restore();
                return;
            }

            // Aleja suavemente solo cuando estás peleando cerca del jefe
            const nearBoss =
                typeof boss !== 'undefined' &&
                boss &&
                boss.alive &&
                typeof player !== 'undefined' &&
                player &&
                player.x >= boss.minX - 180;

            const targetZ = nearBoss ? cameraConfig.bossArenaZoom : cameraConfig.zoom;
            currentDynamicZoom += (targetZ - currentDynamicZoom) * 0.08;
            const z = currentDynamicZoom;

            const viewW = canvas.width / z;
            const viewH = canvas.height / z;

            const desiredWorldX = typeof player !== 'undefined' && player
                ? player.x - viewW * 0.32
                : internalCamX;

            const maxCamX = Math.max(0, maxLevelW - viewW);
            const clampedWorldX = Math.max(0, Math.min(maxCamX, desiredWorldX));

            const desiredWorldY = typeof player !== 'undefined' && player && cameraConfig.followPlayerY
                ? player.y + (player.height || 32) * 0.5
                : 335;

            if (camSmoothX === null) {
                camSmoothX = clampedWorldX;
            } else {
                camSmoothX += (clampedWorldX - camSmoothX) * 0.35;
            }

            if (camSmoothY === null) {
                camSmoothY = desiredWorldY;
            } else {
                camSmoothY += (desiredWorldY - camSmoothY) * cameraConfig.smoothness;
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
