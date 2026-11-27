// ==========================================
// 1. ESTADO DE CONTROLES (TECLADO + TÁCTIL)
// ==========================================
const keys = {
    moveX: 0,
    jump: false
};

const touchState = {
    active: false,
    pointerId: null,
    centerX: 0,
    centerY: 0,
    maxRadius: 42
};

function resetControls() {
    keys.moveX = 0;
    keys.jump = false;
    touchState.active = false;
    touchState.pointerId = null;

    const stick = document.getElementById('joystick-stick');
    if (stick) {
        stick.style.transform = 'translate(0px, 0px)';
    }
}

// ==========================================
// 2. VINCULACIÓN DE TECLADO, ANALÓGICO Y BOTONES
// ==========================================
function setupControls(callbacks) {
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const jumpBtn = document.getElementById('jump-btn');
    const joystickZone = document.getElementById('joystick-zone');
    const joystickStick = document.getElementById('joystick-stick');

    window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
            if (callbacks && typeof callbacks.isGameRunning === 'function' && callbacks.isGameRunning()) {
                e.preventDefault();
            }
        }

        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            keys.moveX = -1;
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            keys.moveX = 1;
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
            keys.jump = true;
        }
    });

    window.addEventListener('keyup', (e) => {
        if (
            ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && keys.moveX < 0) ||
            ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && keys.moveX > 0)
        ) {
            keys.moveX = 0;
        }

        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
            keys.jump = false;
        }
    });

    if (jumpBtn) {
        const pressJump = (e) => {
            e.preventDefault();
            keys.jump = true;
            jumpBtn.classList.add('active');
        };
        const releaseJump = (e) => {
            e.preventDefault();
            keys.jump = false;
            jumpBtn.classList.remove('active');
        };

        jumpBtn.addEventListener('pointerdown', pressJump);
        jumpBtn.addEventListener('pointerup', releaseJump);
        jumpBtn.addEventListener('pointercancel', releaseJump);
        jumpBtn.addEventListener('pointerleave', releaseJump);
    }

    if (joystickZone && joystickStick) {
        const updateStickFromPoint = (clientX, clientY) => {
            const dx = clientX - touchState.centerX;
            const dy = clientY - touchState.centerY;
            const dist = Math.hypot(dx, dy);
            const clampedDist = Math.min(dist, touchState.maxRadius);
            const angle = Math.atan2(dy, dx);

            const offsetX = dist > 0 ? Math.cos(angle) * clampedDist : 0;
            const offsetY = dist > 0 ? Math.sin(angle) * clampedDist : 0;

            joystickStick.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
            keys.moveX = Math.max(-1, Math.min(1, offsetX / touchState.maxRadius));
        };

        joystickZone.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const rect = joystickZone.getBoundingClientRect();
            touchState.active = true;
            touchState.pointerId = e.pointerId;
            touchState.centerX = rect.left + rect.width / 2;
            touchState.centerY = rect.top + rect.height / 2;
            joystickZone.setPointerCapture(e.pointerId);
            updateStickFromPoint(e.clientX, e.clientY);
        });

        joystickZone.addEventListener('pointermove', (e) => {
            if (!touchState.active || e.pointerId !== touchState.pointerId) return;
            e.preventDefault();
            updateStickFromPoint(e.clientX, e.clientY);
        });

        const endStick = (e) => {
            if (!touchState.active || (e && e.pointerId !== touchState.pointerId)) return;
            touchState.active = false;
            touchState.pointerId = null;
            keys.moveX = 0;
            joystickStick.style.transform = 'translate(0px, 0px)';
        };

        joystickZone.addEventListener('pointerup', endStick);
        joystickZone.addEventListener('pointercancel', endStick);
    }

    if (startBtn && callbacks && typeof callbacks.onStart === 'function') {
        startBtn.addEventListener('click', (e) => {
            e.preventDefault();
            callbacks.onStart();
        });
    }

    if (restartBtn && callbacks && typeof callbacks.onRestart === 'function') {
        restartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            callbacks.onRestart();
        });
    }
}
