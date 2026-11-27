// ==========================================
// 1. CONFIGURACIÓN DEL COMPAÑERO (PERSONALIZABLE)
// ==========================================
const COMPANION_CONFIG = {
    name: 'Compañero',
    dialogue: '¡Increíble victoria! Derrotaste al Boss y completaste el nivel.',
    // Poné la ruta de tu PNG (ej: './assets/companero.png') o dejá null para diseño clásico
    imageSrc: null
};

const companionState = {
    img: null,
    loaded: false
};

// ==========================================
// 2. CARGA DE IMAGEN DEL COMPAÑERO
// ==========================================
function initCompanion() {
    companionState.img = null;
    companionState.loaded = false;

    if (!COMPANION_CONFIG.imageSrc) return;

    const img = new Image();
    img.onload = () => {
        companionState.img = img;
        companionState.loaded = true;
    };
    img.onerror = () => {
        companionState.img = null;
        companionState.loaded = false;
    };
    img.src = COMPANION_CONFIG.imageSrc;
}

function getCompanionCongratulation() {
    const speaker = COMPANION_CONFIG.name ? `${COMPANION_CONFIG.name}: ` : '';
    return `${speaker}"${COMPANION_CONFIG.dialogue}"`;
}

// ==========================================
// 3. DIBUJO DEL COMPAÑERO CERCA DE LA META
// ==========================================
function drawCompanionAtGoal(ctx, x, y, width = 32, height = 44) {
    ctx.save();

    if (companionState.loaded && companionState.img) {
        ctx.drawImage(companionState.img, x, y, width, height);
        ctx.restore();
        return;
    }

    // Diseño clásico de compañero si no hay imagen cargada
    // Zapatos
    ctx.fillStyle = '#5c2c06';
    ctx.fillRect(x + 3, y + height - 6, 10, 6);
    ctx.fillRect(x + 19, y + height - 6, 10, 6);

    // Vestido / túnica rosada
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(x + 5, y + 20, 22, 18);

    // Cabeza
    ctx.fillStyle = '#fbd000';
    ctx.fillRect(x + 7, y + 6, 18, 14);

    // Cabello / corona
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x + 6, y + 2, 20, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 11, y - 3, 10, 5);

    // Ojos amigables
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 11, y + 10, 3, 4);
    ctx.fillRect(x + 18, y + 10, 3, 4);

    ctx.restore();
}

initCompanion();
