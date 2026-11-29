// ==========================================
// ESTILO VISUAL DEL MUNDO GENERADO — PARTE 1/3 (js/world-theme.js)
// ==========================================
if (!window._worldThemeSingleton) {
    window._worldThemeSingleton = true;

    const WORLD_THEME_CONFIG = {
        enabled: true,
        preset: 'industrial',
        // Recorta automáticamente los espacios transparentes vacíos alrededor de tus PNG
        autoTrimTransparency: true,
        // Expande unos píxeles el dibujo para tapar por completo los bordes negros de abajo
        coverBleedPx: 2,

        textures: {
            groundSrc: '', // Ej: 'assets/suelo.png'
            brickSrc: '',  // Ej: 'assets/viga.png'
            pipeSrc: ''    // Ej: 'assets/tuberia.png'
        }
    };

    const themeTextures = {
        ground: { source: null, w: 0, h: 0, loaded: false },
        brick:  { source: null, w: 0, h: 0, loaded: false },
        pipe:   { source: null, w: 0, h: 0, loaded: false }
    };

    // Elimina los bordes transparentes del PNG para que ocupe el 100% del bloque
    function trimTransparentBorders(img) {
        try {
            const w = img.naturalWidth;
            const h = img.naturalHeight;
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = w;
            tempCanvas.height = h;
            const tCtx = tempCanvas.getContext('2d');
            tCtx.drawImage(img, 0, 0);

            const data = tCtx.getImageData(0, 0, w, h).data;
            let minX = w, minY = h, maxX = -1, maxY = -1;

            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const alpha = data[(y * w + x) * 4 + 3];
                    if (alpha > 12) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }

            if (maxX < minX || maxY < minY) {
                return { source: img, w, h };
            }

            const cropW = maxX - minX + 1;
            const cropH = maxY - minY + 1;
            const cropped = document.createElement('canvas');
            cropped.width = cropW;
            cropped.height = cropH;
            cropped.getContext('2d').drawImage(img, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

            return { source: cropped, w: cropW, h: cropH };
        } catch (_) {
            // Fallback si se abre en local (file://) sin servidor web
            return { source: img, w: img.naturalWidth, h: img.naturalHeight };
        }
    }

    function loadThemeTexture(slot, src) {
        const clean = (src || '').trim();
        if (!clean) return;
        const img = new Image();
        img.onload = () => {
            if (img.naturalWidth <= 0) return;
            const processed = WORLD_THEME_CONFIG.autoTrimTransparency
                ? trimTransparentBorders(img)
                : { source: img, w: img.naturalWidth, h: img.naturalHeight };

            slot.source = processed.source;
            slot.w = processed.w;
            slot.h = processed.h;
            slot.loaded = true;
        };
        img.onerror = () => {
            slot.source = null;
            slot.loaded = false;
        };
        img.src = clean;
    }

    function initThemeTextures() {
        loadThemeTexture(themeTextures.ground, WORLD_THEME_CONFIG.textures.groundSrc);
        loadThemeTexture(themeTextures.brick, WORLD_THEME_CONFIG.textures.brickSrc);
        loadThemeTexture(themeTextures.pipe, WORLD_THEME_CONFIG.textures.pipeSrc);
    }

    function drawTiledCover(ctx, slot, x, y, w, h, tileW) {
        const b = WORLD_THEME_CONFIG.coverBleedPx || 0;
        const dx = x - b;
        const dy = y - b;
        const dwTotal = w + b * 2;
        const dhTotal = h + b * 2;

        const stepW = Math.max(12, tileW || dwTotal);
        for (let ox = 0; ox < dwTotal; ox += stepW) {
            const sliceW = Math.min(stepW, dwTotal - ox);
            const srcW = (sliceW / stepW) * slot.w;
            ctx.drawImage(
                slot.source,
                0, 0, srcW, slot.h,
                Math.round(dx + ox), Math.round(dy), Math.round(sliceW), Math.round(dhTotal)
            );
        }
    }

    // ------------------------------------------
    // 1. SUELO (PNG o Vías ferroviarias)
    // ------------------------------------------
    function drawStyledGround(ctx, p) {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        const w = Math.round(p.width);
        const h = Math.round(p.height);

        if (themeTextures.ground.loaded && themeTextures.ground.source) {
            drawTiledCover(ctx, themeTextures.ground, x, y, w, h, 64);
            return;
        }

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x, y + 6, w, 12);

        ctx.fillStyle = '#334155';
        for (let gx = x + 6; gx < x + w - 8; gx += 18) {
            ctx.fillRect(gx, y + 8, 8, 4);
            ctx.fillRect(gx + 7, y + 13, 6, 3);
        }

        ctx.fillStyle = '#5c3a21';
        for (let dx = x + 6; dx < x + w - 14; dx += 28) {
            ctx.fillRect(dx, y + 3, 14, 7);
            ctx.fillStyle = '#3e2412';
            ctx.fillRect(dx, y + 8, 14, 2);
            ctx.fillStyle = '#5c3a21';
        }

        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x, y, w, 4);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x, y, w, 1.5);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, y + 18, w, 3);
    }

  // ==========================================
// ESTILO VISUAL DEL MUNDO GENERADO — PARTE 2/3 (js/world-theme.js)
// ==========================================
    // ------------------------------------------
    // 2. VIGAS Y ESCALONES (PNG o Vigas de acero)
    // ------------------------------------------
    function drawStyledBeam(ctx, p) {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        const w = Math.round(p.width);
        const h = Math.round(p.height);

        if (themeTextures.brick.loaded && themeTextures.brick.source) {
            // Si es escalón alto (h > 30), apila el bloque vertical y horizontalmente sin deformarlo
            if (h > 30) {
                const tileSize = 32;
                const b = WORLD_THEME_CONFIG.coverBleedPx || 0;
                for (let oy = 0; oy < h + b * 2; oy += tileSize) {
                    const sliceH = Math.min(tileSize, (h + b * 2) - oy);
                    const srcH = (sliceH / tileSize) * themeTextures.brick.h;
                    for (let ox = 0; ox < w + b * 2; ox += tileSize) {
                        const sliceW = Math.min(tileSize, (w + b * 2) - ox);
                        const srcW = (sliceW / tileSize) * themeTextures.brick.w;
                        ctx.drawImage(
                            themeTextures.brick.source,
                            0, 0, srcW, srcH,
                            Math.round(x - b + ox), Math.round(y - b + oy), Math.round(sliceW), Math.round(sliceH)
                        );
                    }
                }
            } else {
                drawTiledCover(ctx, themeTextures.brick, x, y, w, h, 32);
            }
            return;
        }

        if (h > 30) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(x + 2, y + 2, w - 4, 6);
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, w, h);

            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(x + 5, y + 5, 3, 3);
            ctx.fillRect(x + w - 8, y + 5, 3, 3);
            return;
        }

        const flangeH = Math.max(4, Math.round(h * 0.24));
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(x + 2, y + flangeH, w - 4, h - flangeH * 2);

        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let tx = x + 6; tx < x + w - 12; tx += 22) {
            ctx.moveTo(tx, y + h - flangeH);
            ctx.lineTo(tx + 11, y + flangeH);
            ctx.lineTo(tx + 22, y + h - flangeH);
        }
        ctx.stroke();

        ctx.fillStyle = '#b45309';
        ctx.fillRect(x, y, w, flangeH);
        ctx.fillRect(x, y + h - flangeH, w, flangeH);

        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 1, y + 1, w - 2, 1.5);

        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);

        ctx.fillStyle = '#fde68a';
        for (let rx = x + 8; rx < x + w - 6; rx += 24) {
            ctx.fillRect(rx, y + 2, 2, 2);
            ctx.fillRect(rx, y + h - 4, 2, 2);
        }
    }

  // ==========================================
// ESTILO VISUAL DEL MUNDO GENERADO — PARTE 3/3 (js/world-theme.js)
// ==========================================
    // ------------------------------------------
    // 3. TUBERÍAS (PNG o Caños industriales)
    // ------------------------------------------
    function drawStyledPipe(ctx, p) {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        const w = Math.round(p.width);
        const h = Math.round(p.height);

        if (themeTextures.pipe.loaded && themeTextures.pipe.source) {
            const b = WORLD_THEME_CONFIG.coverBleedPx || 0;
            ctx.drawImage(
                themeTextures.pipe.source,
                x - b, y - b, w + b * 2, h + b * 2
            );
            return;
        }

        const rimH = 18;
        const bodyX = x + 4;
        const bodyW = w - 8;

        const bodyGrad = ctx.createLinearGradient(bodyX, y, bodyX + bodyW, y);
        bodyGrad.addColorStop(0, '#1e293b');
        bodyGrad.addColorStop(0.28, '#64748b');
        bodyGrad.addColorStop(0.5, '#94a3b8');
        bodyGrad.addColorStop(0.85, '#334155');
        bodyGrad.addColorStop(1, '#0f172a');

        ctx.fillStyle = bodyGrad;
        ctx.fillRect(bodyX, y + rimH, bodyW, h - rimH);

        const rimGrad = ctx.createLinearGradient(x, y, x + w, y);
        rimGrad.addColorStop(0, '#1e293b');
        rimGrad.addColorStop(0.25, '#94a3b8');
        rimGrad.addColorStop(0.48, '#cbd5e1');
        rimGrad.addColorStop(0.85, '#475569');
        rimGrad.addColorStop(1, '#0f172a');

        ctx.fillStyle = rimGrad;
        ctx.fillRect(x, y, w, rimH);

        ctx.fillStyle = '#eab308';
        ctx.fillRect(x + 2, y + rimH - 5, w - 4, 3);

        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.strokeRect(bodyX, y + rimH, bodyW, h - rimH);
        ctx.strokeRect(x, y, w, rimH);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 5, y + 5, 3, 3);
        ctx.fillRect(x + w - 8, y + 5, 3, 3);
    }

    // ------------------------------------------
    // RENDERIZADO EN EL BUCLE PRINCIPAL
    // ------------------------------------------
    function renderWorldTheme(targetCtx) {
        if (!WORLD_THEME_CONFIG.enabled || !targetCtx) return;
        if (typeof isLevel2Active !== 'undefined' && isLevel2Active) return;

        const plats = window.platforms || (typeof platforms !== 'undefined' ? platforms : null);
        if (!Array.isArray(plats) || plats.length === 0) return;

        const camX = typeof window.cameraX === 'number'
            ? window.cameraX
            : (typeof cameraX === 'number' ? cameraX : 0);
        const viewW = (typeof canvas !== 'undefined' && canvas) ? canvas.width : 1200;

        targetCtx.save();
        targetCtx.translate(-camX, 0);

        for (let i = 0; i < plats.length; i++) {
            const p = plats[i];
            if (!p) continue;
            if (p.x + p.width < camX - 100 || p.x > camX + viewW + 100) continue;

            if (p.type === 'ground') {
                drawStyledGround(targetCtx, p);
            } else if (p.type === 'pipe') {
                drawStyledPipe(targetCtx, p);
            } else {
                drawStyledBeam(targetCtx, p);
            }
        }

        targetCtx.restore();
    }

    function hookWorldTheme() {
        if (typeof window.draw === 'function' && !window.draw._worldThemeHooked) {
            const origDraw = window.draw;
            window.draw = function (...args) {
                const res = origDraw.apply(this, args);
                const targetCtx = typeof ctx !== 'undefined' ? ctx : null;
                if (targetCtx && (typeof gameRunning === 'undefined' || gameRunning)) {
                    renderWorldTheme(targetCtx);
                }
                return res;
            };
            window.draw._worldThemeHooked = true;
            return true;
        }
        return false;
    }

    initThemeTextures();

    if (!hookWorldTheme()) {
        const timer = setInterval(() => {
            if (hookWorldTheme()) clearInterval(timer);
        }, 80);
        setTimeout(() => clearInterval(timer), 5000);
    }
}
