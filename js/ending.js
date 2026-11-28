// ==========================================
// MÓDULO DE ENDING CON COMPAÑERO (js/ending.js)
// ==========================================
const endingConfig = {
    partnerName: 'Bitume',
    spriteSrc: 'assets/pela2.jpg', // Cambiá por tu PNG personalizado
    visualW: 132,
    visualH: 132,
    fallbackColor: '#38bdf8',
    dialogues: [
        '¡Lo logramos! No pensé que íbamos a salir vivos de este quilombo.',
        'Sin embargo, este es el comienzo. El deposito Haedo esta infestado de anormales.',
        'El jefe Surmonerot cayó y el camino quedó libre... pero estoy seguro que va a volver.',
        '¡Ahora toca salir a la ruta y abrirnos paso hasta Liniers! Vamos.'
    ],
    typewriterSpeed: 28, // ms por letra (0 para mostrar el texto entero de golpe)
    autoTriggerOnBossDefeated: true
};

const endingState = {
    active: false,
    finished: false,
    dialogueIndex: 0,
    charIndex: 0,
    lastCharTime: 0,
    bobPhase: 0,
    triggeredOnce: false,
    transitioningToLevel2: false,
    spriteImg: new Image(),
    spriteLoaded: false
};

function initEndingSprite() {
    if (!endingConfig.spriteSrc) return;
    endingState.spriteLoaded = false;
    endingState.spriteImg.onload = () => {
        endingState.spriteLoaded = true;
    };
    endingState.spriteImg.onerror = () => {
        endingState.spriteLoaded = false;
    };
    endingState.spriteImg.src = endingConfig.spriteSrc;
}

function startEnding() {
    if (window.isLevel2Active) return;
    endingState.active = true;
    endingState.finished = false;
    endingState.transitioningToLevel2 = false;
    endingState.dialogueIndex = 0;
    endingState.charIndex = endingConfig.typewriterSpeed > 0 ? 0 : endingConfig.dialogues[0].length;
    endingState.lastCharTime = performance.now();
    endingState.bobPhase = 0;
    endingState.triggeredOnce = true;
}

function resetEnding() {
    endingState.active = false;
    endingState.finished = false;
    endingState.transitioningToLevel2 = false;
    endingState.dialogueIndex = 0;
    endingState.charIndex = 0;
    endingState.triggeredOnce = false;
}

function triggerLevel2FromEnding() {
    if (endingState.transitioningToLevel2) return;
    endingState.transitioningToLevel2 = true;
    endingState.active = false;
    endingState.finished = true;

    if (typeof window.startLevel2Sequence === 'function') {
        window.startLevel2Sequence();
    } else if (typeof window.startRoadFighterLevel2 === 'function') {
        window.startRoadFighterLevel2();
    }
}

function advanceEndingDialogue() {
    if (!endingState.active) return;

    const currentLine = endingConfig.dialogues[endingState.dialogueIndex] || '';

    // Si todavía está escribiendo la frase actual, la completa al instante
    if (endingConfig.typewriterSpeed > 0 && endingState.charIndex < currentLine.length) {
        endingState.charIndex = currentLine.length;
        return;
    }

    // Pasar al siguiente diálogo (hasta el 4to)
    if (endingState.dialogueIndex < endingConfig.dialogues.length - 1) {
        endingState.dialogueIndex++;
        endingState.charIndex = endingConfig.typewriterSpeed > 0 ? 0 : endingConfig.dialogues[endingState.dialogueIndex].length;
        endingState.lastCharTime = performance.now();
    } else if (!endingState.finished) {
        endingState.finished = true;
        triggerLevel2FromEnding();
    } else {
        triggerLevel2FromEnding();
    }
}

function updateEnding(now) {
    if (!endingState.active) return;

    const timestamp = typeof now === 'number' ? now : performance.now();
    endingState.bobPhase += 0.05;

    const currentLine = endingConfig.dialogues[endingState.dialogueIndex] || '';
    if (
        endingConfig.typewriterSpeed > 0 &&
        !endingState.finished &&
        endingState.charIndex < currentLine.length
    ) {
        if (timestamp - endingState.lastCharTime >= endingConfig.typewriterSpeed) {
            endingState.charIndex++;
            endingState.lastCharTime = timestamp;
        }
    }
}

function drawRoundedBox(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let i = 0; i < words.length; i++) {
        const testLine = line ? `${line} ${words[i]}` : words[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && line !== '') {
            ctx.fillText(line, x, currentY);
            line = words[i];
            currentY += lineHeight;
        } else {
            line = testLine;
        }
    }
    if (line) {
        ctx.fillText(line, x, currentY);
    }
}

function drawEnding(ctx) {
    if (!endingState.active || !ctx) return;

    const w = typeof canvas !== 'undefined' && canvas ? canvas.width : ctx.canvas.width;
    const h = typeof canvas !== 'undefined' && canvas ? canvas.height : ctx.canvas.height;

    ctx.save();
    // Dibujamos en coordenadas de pantalla limpias (sin zoom ni scroll de cámara)
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Fondo escénico del ending
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.65, '#1e293b');
    grad.addColorStop(1, '#090d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Suelo sutil para dar profundidad
    const floorY = Math.round(h * 0.64);
    ctx.fillStyle = '#1e3a2f';
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, floorY, w, 4);

    // Compañero mirando de frente a la cámara con un leve respiro
    const bobOffset = Math.sin(endingState.bobPhase) * 5;
    const sprW = endingConfig.visualW;
    const sprH = endingConfig.visualH;
    const sprX = Math.round(w / 2 - sprW / 2);
    const sprY = Math.round(floorY - sprH + 6 + bobOffset);

    const canUseSprite =
        endingState.spriteLoaded &&
        endingState.spriteImg.complete &&
        endingState.spriteImg.naturalWidth > 0;

    if (canUseSprite) {
        ctx.drawImage(endingState.spriteImg, sprX, sprY, sprW, sprH);
    } else {
        // Respaldo simple: compañero de frente mirando a cámara
        ctx.fillStyle = endingConfig.fallbackColor;
        drawRoundedBox(ctx, sprX + 20, sprY + 14, sprW - 40, sprH - 22, 16);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();

        // Ojos mirando directo al frente
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sprX + sprW * 0.34, sprY + sprH * 0.34, 14, 14);
        ctx.fillRect(sprX + sprW * 0.56, sprY + sprH * 0.34, 14, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sprX + sprW * 0.38, sprY + sprH * 0.38, 6, 6);
        ctx.fillRect(sprX + sprW * 0.60, sprY + sprH * 0.38, 6, 6);

        // Boca amistosa
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sprX + sprW * 0.5, sprY + sprH * 0.58, 12, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
    }

    // Caja de diálogo inferior (4 diálogos)
    const boxMarginX = Math.max(20, Math.round(w * 0.08));
    const boxW = w - boxMarginX * 2;
    const boxH = Math.max(120, Math.round(h * 0.24));
    const boxX = boxMarginX;
    const boxY = h - boxH - Math.max(18, Math.round(h * 0.04));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 14);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    // Etiqueta con el nombre del compañero
    const tagW = Math.max(120, Math.min(220, ctx.measureText(endingConfig.partnerName).width + 36));
    const tagH = 30;
    const tagX = boxX + 18;
    const tagY = boxY - tagH / 2;

    ctx.fillStyle = '#0284c7';
    drawRoundedBox(ctx, tagX, tagY, tagW, tagH, 8);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e0f2fe';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(endingConfig.partnerName, tagX + tagW / 2, tagY + tagH / 2 + 1);

    // Contador de diálogo (1/4 .. 4/4)
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
        `${endingState.dialogueIndex + 1} / ${endingConfig.dialogues.length}`,
        boxX + boxW - 18,
        boxY + 22
    );

    // Texto del diálogo actual
    const fullText = endingConfig.dialogues[endingState.dialogueIndex] || '';
    const visibleText = endingConfig.typewriterSpeed > 0
        ? fullText.slice(0, endingState.charIndex)
        : fullText;

    ctx.fillStyle = '#f8fafc';
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawWrappedText(ctx, visibleText, boxX + 22, boxY + 38, boxW - 44, 26);

    // Indicador para avanzar o pasar al Nivel 2 al final
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    const isLastDialogue = endingState.dialogueIndex >= endingConfig.dialogues.length - 1;
    const hintText = isLastDialogue
        ? 'Tocá / Enter para ir al Nivel 2 ▶'
        : 'Tocá / Espacio / Enter para continuar ▶';
    ctx.fillText(hintText, boxX + boxW - 18, boxY + boxH - 12);

    ctx.restore();
}

function checkAutoEndingCondition() {
    if (
        !endingConfig.autoTriggerOnBossDefeated ||
        endingState.triggeredOnce ||
        endingState.active ||
        window.isLevel2Active
    ) {
        return;
    }
    if (typeof isBossDefeated === 'function' && isBossDefeated()) {
        startEnding();
    }
}

function handleEndingInput(event) {
    if (!endingState.active) return;

    if (event.type === 'keydown') {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') {
            event.preventDefault();
            advanceEndingDialogue();
        }
    } else if (event.type === 'pointerdown') {
        advanceEndingDialogue();
    }
}

(function initEndingModule() {
    initEndingSprite();

    window.addEventListener('keydown', handleEndingInput);
    window.addEventListener('pointerdown', handleEndingInput);

    function hookEndingLoops() {
        if (typeof startGame === 'function' && !startGame._endingHooked) {
            const origStart = startGame;
            window.startGame = function () {
                resetEnding();
                return origStart.apply(this, arguments);
            };
            window.startGame._endingHooked = true;
        }

        if (typeof update === 'function' && !update._endingHooked) {
            const origUpdate = update;
            window.update = function () {
                const res = origUpdate.apply(this, arguments);
                checkAutoEndingCondition();
                updateEnding(performance.now());
                return res;
            };
            window.update._endingHooked = true;
        }

        if (typeof draw === 'function' && !draw._endingHooked) {
            const origDraw = draw;
            window.draw = function () {
                const res = origDraw.apply(this, arguments);
                if (typeof ctx !== 'undefined' && ctx && endingState.active) {
                    drawEnding(ctx);
                }
                return res;
            };
            window.draw._endingHooked = true;
        }
    }

    hookEndingLoops();
    const hookInterval = setInterval(() => {
        hookEndingLoops();
        if (
            typeof startGame === 'function' && startGame._endingHooked &&
            typeof update === 'function' && update._endingHooked &&
            typeof draw === 'function' && draw._endingHooked
        ) {
            clearInterval(hookInterval);
        }
    }, 200);

    setTimeout(() => clearInterval(hookInterval), 6000);
})();
