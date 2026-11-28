// ==========================================
// 1. CONFIGURACIÓN DE LA PANTALLA DE INTRO
// ==========================================
const INTRO_CONFIG = {
    badge: '',
    title: '',
    subtitle: '',
    buttonText: 'ENTRAR AL JUEGO ▶'
};

// ==========================================
// 2. APLICAR TEXTOS Y CONECTAR BOTÓN DE INTRO
// ==========================================
function applyIntroConfig() {
    const badgeEl = document.getElementById('intro-badge');
    const titleEl = document.getElementById('intro-title');
    const subtitleEl = document.getElementById('intro-subtitle');
    const enterBtn = document.getElementById('intro-enter-btn');

    if (badgeEl && INTRO_CONFIG.badge) badgeEl.textContent = INTRO_CONFIG.badge;
    if (titleEl && INTRO_CONFIG.title) titleEl.textContent = INTRO_CONFIG.title;
    if (subtitleEl && INTRO_CONFIG.subtitle) subtitleEl.textContent = INTRO_CONFIG.subtitle;
    if (enterBtn && INTRO_CONFIG.buttonText) enterBtn.textContent = INTRO_CONFIG.buttonText;
}

function enterGameFromIntro() {
    const introScreen = document.getElementById('intro-screen');
    const mainMenuScreen = document.getElementById('main-menu-screen');

    if (introScreen) {
        introScreen.classList.add('hidden');
    }

    if (mainMenuScreen) {
        mainMenuScreen.classList.remove('hidden');
    } else if (typeof showMainMenu === 'function') {
        showMainMenu();
    }
}

function setupIntro() {
    applyIntroConfig();

    const enterBtn = document.getElementById('intro-enter-btn');
    if (enterBtn && !enterBtn.dataset.boundIntro) {
        enterBtn.dataset.boundIntro = 'true';
        enterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            enterGameFromIntro();
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupIntro, { once: true });
} else {
    setupIntro();
}
