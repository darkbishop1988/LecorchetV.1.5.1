// ==========================================
// 1. FONDO FIJO INALTERABLE Y ESTADO DEL MENÚ
// ==========================================
const FIXED_BG_IMAGE = "assets/fondojuego.jpg"; // Ej: './assets/fondo.png' o null para celeste clásico

const menuState = {
    customBgImage: null,
    onNewGameCallback: null,
    delegationBound: false
};

function applyFixedBackground() {
    const gameWrapper = document.querySelector('.game-wrapper');

    if (!FIXED_BG_IMAGE) {
        menuState.customBgImage = null;
        if (gameWrapper) gameWrapper.style.backgroundImage = '';
        return;
    }

    if (gameWrapper) {
        gameWrapper.style.backgroundImage = `url("${FIXED_BG_IMAGE}")`;
    }

    const img = new Image();
    img.onload = () => {
        menuState.customBgImage = img;
    };
    img.onerror = () => {
        menuState.customBgImage = null;
    };
    img.src = FIXED_BG_IMAGE;
}

function showMenuError(msg) {
    const menuScreen = document.getElementById('main-menu-screen');
    if (!menuScreen) return;

    let errBox = document.getElementById('menu-debug-error');
    if (!errBox) {
        errBox = document.createElement('div');
        errBox.id = 'menu-debug-error';
        errBox.style.cssText =
            'margin-top:12px;padding:8px 12px;background:rgba(127,29,29,0.92);color:#fecaca;border-radius:8px;font-size:12px;max-width:90%;word-break:break-word;';
        menuScreen.appendChild(errBox);
    }
    errBox.textContent = msg;
}

function triggerNewGame() {
    try {
        const mainMenuScreen = document.getElementById('main-menu-screen');
        if (mainMenuScreen) {
            mainMenuScreen.classList.add('hidden');
        }

        if (typeof menuState.onNewGameCallback === 'function') {
            menuState.onNewGameCallback();
        } else if (typeof window.startGame === 'function') {
            window.startGame();
        } else {
            showMenuError('No se encontró startGame(). Revisá si game.js tiene algún error.');
        }
    } catch (err) {
        if (typeof showMainMenu === 'function') showMainMenu();
        showMenuError('Error al iniciar: ' + (err && err.message ? err.message : String(err)));
    }
}

function isNewGameTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;

    const btn = target.closest(
        '#newgame-btn, .btn-newgame, #main-menu-screen button, #main-menu-screen [role="button"]'
    );
    if (!btn) return false;

    const menuScreen = document.getElementById('main-menu-screen');
    if (menuScreen && menuScreen.classList.contains('hidden')) return false;

    return true;
}

// ==========================================
// 2. INICIALIZACIÓN DEL MENÚ
// ==========================================
function setupMenu(callbacks) {
    if (callbacks && typeof callbacks.onNewGame === 'function') {
        menuState.onNewGameCallback = callbacks.onNewGame;
    }

    applyFixedBackground();

    if (!menuState.delegationBound) {
        menuState.delegationBound = true;

        let lastTriggerTime = 0;
        const handleActivate = (e) => {
            if (!isNewGameTarget(e.target)) return;
            const now = Date.now();
            if (now - lastTriggerTime < 250) return;
            lastTriggerTime = now;

            e.preventDefault();
            triggerNewGame();
        };

        document.addEventListener('click', handleActivate, true);
    }
}

function showMainMenu() {
    const mainMenuScreen = document.getElementById('main-menu-screen');
    if (mainMenuScreen) {
        mainMenuScreen.classList.remove('hidden');
    }
}

window.startNewGameFromMenu = triggerNewGame;
