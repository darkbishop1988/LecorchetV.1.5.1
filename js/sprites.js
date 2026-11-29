// ==========================================
// 1. PERSONAJES DEFINIDOS (CONFIGURACIÓN FIJA)
// ==========================================
const PLAYER_SPRITE_IMAGE = 'assets/corcho1.png';
const ENEMY_SPRITE_IMAGE  = 'assets/laucha.png';
const BOSS_SPRITE_IMAGE   = 'assets/flaco.png';

// Colores fijos de respaldo si no usás PNG o mientras carga
const FIXED_PLAYER_STYLE = {
    hatColor: '#e52521',
    overallsColor: '#049cd8',
    skinColor: '#fbd000',
    accessory: 'mustache'
};

// ==========================================
// 2. ESTADO Y CARGA DE SPRITES PNG
// ==========================================
const customSprites = {
    player: { img: null, loaded: false, src: '' },
    enemy:  { img: null, loaded: false, src: '' },
    boss:   { img: null, loaded: false, src: '' }
};

function loadSpriteSlot(slot, src) {
    slot.img = null;
    slot.loaded = false;
    slot.src = (src || '').trim();

    if (!slot.src) return;

    const image = new Image();
    image.onload = () => {
        slot.img = image;
        slot.loaded = image.naturalWidth > 0;
    };
    image.onerror = () => {
        console.warn('No se encontró la imagen:', slot.src);
        slot.img = null;
        slot.loaded = false;
    };
    image.src = slot.src;
}

function initSprites() {
    loadSpriteSlot(customSprites.player, PLAYER_SPRITE_IMAGE);
    loadSpriteSlot(customSprites.enemy, ENEMY_SPRITE_IMAGE);
    loadSpriteSlot(customSprites.boss, BOSS_SPRITE_IMAGE);
}

window.setCustomSprite = function (type, src) {
    if (customSprites[type]) {
        loadSpriteSlot(customSprites[type], src);
    }
};

function setupSpriteInputs() {}

initSprites();
