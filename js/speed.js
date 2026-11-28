// ==========================================
// CONTROL DE VELOCIDAD Y FPS (js/speed.js)
// ==========================================
const gameSpeedConfig = {
    targetFPS: 60,     // Normaliza pantallas de 90Hz/120Hz a 60 FPS
    speedScale: 0.78   // 1.0 = normal | 0.75 = más pausado | 0.6 = lento
};

(function () {
    if (typeof update !== 'function') return;

    const originalUpdate = update;
    let lastTick = 0;

    window.update = function () {
        const now = performance.now();
        const effectiveFPS = gameSpeedConfig.targetFPS * gameSpeedConfig.speedScale;
        const frameInterval = 1000 / effectiveFPS;

        if (now - lastTick < frameInterval) {
            return; // Espera hasta cumplir el tiempo del frame
        }

        lastTick = now - ((now - lastTick) % frameInterval);
        originalUpdate();
    };
})();
