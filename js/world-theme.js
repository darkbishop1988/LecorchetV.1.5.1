// ==========================================
// ESTILO VISUAL DEL MUNDO GENERADO — PARTE 1/3 (js/world-theme.js)
// ==========================================
if (!window._worldThemeSingleton) {
    window._worldThemeSingleton = true;

    const WORLD_THEME_CONFIG = {
        enabled: true,
        preset: 'industrial',
        autoTrimTransparency: true,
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
    // 2. VIGAS Y ESCALONES (Acero remachado con volumen 3D)
    // ------------------------------------------
    function drawStyledBeam(ctx, p) {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        const w = Math.round(p.width);
        const h = Math.round(p.height);

        if (themeTextures.brick.loaded && themeTextures.brick.source) {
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

        ctx.save();

        // Bloque / Escalón industrial reforzado (h > 30)
        if (h > 30) {
            const blockGrad = ctx.createLinearGradient(x, y, x, y + h);
            blockGrad.addColorStop(0, '#64748b');
            blockGrad.addColorStop(0.5, '#475569');
            blockGrad.addColorStop(1, '#334155');

            ctx.fillStyle = blockGrad;
            ctx.fillRect(x, y, w, h);

            // Bisel superior iluminado y sombra inferior
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(x + 1, y + 1, w - 2, 3);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x + 1, y + h - 4, w - 2, 3);

            // Marco interno hundido
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 5, y + 6, w - 10, h - 12);

            // Franja de precaución amarilla/negra en el borde superior
            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 6, y + 7, w - 12, 6);
            ctx.clip();
            ctx.fillStyle = '#eab308';
            ctx.fillRect(x + 6, y + 7, w - 12, 6);
            ctx.fillStyle = '#18181b';
            for (let sx = x - 6; sx < x + w + 6; sx += 12) {
                ctx.beginPath();
                ctx.moveTo(sx, y + 13);
                ctx.lineTo(sx + 5, y + 7);
                ctx.lineTo(sx + 10, y + 7);
                ctx.lineTo(sx + 5, y + 13);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();

            // Remaches en las 4 esquinas con brillo
            const bolts = [
                [x + 4, y + 4],
                [x + w - 4, y + 4],
                [x + 4, y + h - 4],
                [x + w - 4, y + h - 4]
            ];
            for (const [bx, by] of bolts) {
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(bx - 1, by - 1, 1.2, 1.2);
            }

            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, w, h);
            ctx.restore();
            return;
        }

        // Viga doble T (I-Beam) metálica oxidada
        const flangeH = Math.max(5, Math.round(h * 0.26));

        // Alma central hundida (sombra profunda)
        const webGrad = ctx.createLinearGradient(x, y + flangeH, x, y + h - flangeH);
        webGrad.addColorStop(0, '#3b1508');
        webGrad.addColorStop(0.5, '#6b2710');
        webGrad.addColorStop(1, '#2c0f05');
        ctx.fillStyle = webGrad;
        ctx.fillRect(x + 2, y + flangeH, w - 4, h - flangeH * 2);

        // Nervaduras triangulares con relieve
        for (let tx = x + 6; tx < x + w - 12; tx += 22) {
            ctx.strokeStyle = '#290d04';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(tx, y + h - flangeH);
            ctx.lineTo(tx + 11, y + flangeH + 1);
            ctx.lineTo(tx + 22, y + h - flangeH);
            ctx.stroke();

            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tx, y + h - flangeH - 1);
            ctx.lineTo(tx + 11, y + flangeH);
            ctx.lineTo(tx + 22, y + h - flangeH - 1);
            ctx.stroke();
        }

        // Alas superior e inferior con degradado de acero oxidado
        const flangeGrad = ctx.createLinearGradient(x, y, x, y + flangeH);
        flangeGrad.addColorStop(0, '#d97706');
        flangeGrad.addColorStop(0.5, '#9a3412');
        flangeGrad.addColorStop(1, '#5c1d08');

        ctx.fillStyle = flangeGrad;
        ctx.fillRect(x, y, w, flangeH);
        ctx.fillRect(x, y + h - flangeH, w, flangeH);

        // Filo especular superior y sombra bajo el ala superior
        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(x + 1, y + 1, w - 2, 1.5);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(x + 2, y + flangeH, w - 4, 2);

        // Contorno exterior
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);

        // Remaches 3D a lo largo de ambas alas
        for (let rx = x + 8; rx < x + w - 6; rx += 22) {
            // Sombra del remache
            ctx.fillStyle = '#290d04';
            ctx.beginPath();
            ctx.arc(rx, y + flangeH * 0.5 + 0.5, 1.8, 0, Math.PI * 2);
            ctx.arc(rx, y + h - flangeH * 0.5 + 0.5, 1.8, 0, Math.PI * 2);
            ctx.fill();

            // Cabeza iluminada
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(rx - 0.4, y + flangeH * 0.5 - 0.3, 1.3, 0, Math.PI * 2);
            ctx.arc(rx - 0.4, y + h - flangeH * 0.5 - 0.3, 1.3, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
  // ==========================================
// ESTILO VISUAL DEL MUNDO GENERADO — PARTE 3/3 (js/world-theme.js)
// ==========================================
    // ------------------------------------------
    // 3. TUBERÍAS (Caño industrial cilíndrico con brida y desgaste)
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

        ctx.save();

        const rimH = 20;
        const bodyX = x + 4;
        const bodyW = w - 8;

        // Cuerpo cilíndrico del caño
        const bodyGrad = ctx.createLinearGradient(bodyX, y, bodyX + bodyW, y);
        bodyGrad.addColorStop(0, '#0f172a');
        bodyGrad.addColorStop(0.18, '#334155');
        bodyGrad.addColorStop(0.36, '#94a3b8');
        bodyGrad.addColorStop(0.46, '#e2e8f0');
        bodyGrad.addColorStop(0.62, '#64748b');
        bodyGrad.addColorStop(0.88, '#1e293b');
        bodyGrad.addColorStop(1, '#090d16');

        ctx.fillStyle = bodyGrad;
        ctx.fillRect(bodyX, y + rimH, bodyW, h - rimH);

        // Sombra proyectada por la brida superior sobre el tubo
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(bodyX, y + rimH, bodyW, 5);

        // Desgaste / óxido sutil en la base del caño
        const rustGrad = ctx.createLinearGradient(0, y + h - 18, 0, y + h);
        rustGrad.addColorStop(0, 'rgba(124, 45, 18, 0)');
        rustGrad.addColorStop(1, 'rgba(124, 45, 18, 0.45)');
        ctx.fillStyle = rustGrad;
        ctx.fillRect(bodyX, y + h - 18, bodyW, 18);

        // Aro de refuerzo intermedio si el caño es alto
        if (h > 65) {
            const ringY = y + Math.round(h * 0.58);
            ctx.fillStyle = bodyGrad;
            ctx.fillRect(bodyX - 2, ringY, bodyW + 4, 7);
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(bodyX - 2, ringY, bodyW + 4, 7);
        }

        // Cabezal / Brida superior
        const rimGrad = ctx.createLinearGradient(x, y, x + w, y);
        rimGrad.addColorStop(0, '#0f172a');
        rimGrad.addColorStop(0.16, '#475569');
        rimGrad.addColorStop(0.34, '#cbd5e1');
        rimGrad.addColorStop(0.45, '#f8fafc');
        rimGrad.addColorStop(0.65, '#64748b');
        rimGrad.addColorStop(0.9, '#1e293b');
        rimGrad.addColorStop(1, '#090d16');

        ctx.fillStyle = rimGrad;
        ctx.fillRect(x, y, w, rimH);

        // Boca oscura superior (profundidad)
        ctx.fillStyle = '#020617';
        ctx.fillRect(x + 3, y + 1, w - 6, 3);

        // Franja industrial amarilla con borde oscuro
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(x + 1, y + rimH - 6, w - 2, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + Math.round(w * 0.28), y + rimH - 6, Math.round(w * 0.22), 4);

        // Contornos limpios
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.strokeRect(bodyX, y + rimH, bodyW, h - rimH);
        ctx.strokeRect(x, y, w, rimH);

        // Pernos metálicos con brillo en la brida
        const boltPositions = [x + 6, x + Math.round(w * 0.5), x + w - 6];
        for (const bx of boltPositions) {
            ctx.fillStyle = '#090d16';
            ctx.beginPath();
            ctx.arc(bx, y + 8, 2.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.arc(bx - 0.6, y + 7.4, 1.4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    // ------------------------------------------
    // RENDERIZADO EN EL BUCLE PRINCIPAL (CON ZOOM)
    // ------------------------------------------
    function renderWorldTheme(targetCtx) {
        if (!WORLD_THEME_CONFIG.enabled || !targetCtx) return;
        if (typeof isLevel2Active !== 'undefined' && isLevel2Active) return;

        const plats = window.platforms || (typeof platforms !== 'undefined' ? platforms : null);
        if (!Array.isArray(plats) || plats.length === 0) return;

        const camX = typeof window.cameraX === 'number'
            ? window.cameraX
            : (typeof cameraX === 'number' ? cameraX : 0);
        const camZoom = typeof window.cameraZoom === 'number' && window.cameraZoom > 0
            ? window.cameraZoom
            : 1;
        const cHeight = (typeof canvas !== 'undefined' && canvas) ? canvas.height : 450;
        const viewW = ((typeof canvas !== 'undefined' && canvas) ? canvas.width : 800) / camZoom;

        targetCtx.save();
        targetCtx.translate(0, cHeight);
        targetCtx.scale(camZoom, camZoom);
        targetCtx.translate(-camX, -cHeight);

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

