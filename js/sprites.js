// ==========================================
// 1. TU PERSONAJE DEFINIDO (CONFIGURACIÓN FIJA)
// ==========================================
// Poné la ruta de tu PNG con transparencia (ej: './assets/mi-personaje.png') o null
const PLAYER_SPRITE_IMAGE = 'assets/corcho.png';

// Colores fijos de respaldo si no usás PNG o mientras carga
const FIXED_PLAYER_STYLE = {
    hatColor: '#e52521',
    overallsColor: '#049cd8',
    skinColor: '#fbd000',
    accessory: 'mustache'
};

// Sprites fijos opcionales para enemigos y boss (poné la ruta de tu PNG o null)
const ENEMY_SPRITE_IMAGE = "assets/laucha.png";
const BOSS_SPRITE_IMAGE = "assets/sprite2.png";

// ==========================================
// 2. ESTADO Y CARGA DE SPRITES PNG
// ==========================================
const customSprites = {
    player: { img: null, loaded: false, src: './assets/mosquito.png' },
    enemy:  { img: null, loaded: false, src: 'assets/mosquito.png' },
    boss:   { img: null, loaded: false, src: 'assets/sprite2.png' }
};

function loadSpriteSlot(slot, src) {
    slot.img = null;
    slot.loaded = false;
    slot.src = src || '';

    if (!slot.src) return;

    const image = new Image();
    image.onload = () => {
        slot.img = image;
        slot.loaded = true;
    };
    image.onerror = () => {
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

// Función vacía compatible por si algún llamado antiguo invoca setupSpriteInputs
function setupSpriteInputs() {}

initSprites();
