// ==========================================
// TOUCHSCREEN MULTITOUCH + DOBLE SALTO CON RECARGA REAL (js/touch.js)
// ==========================================
const gestureTouchConfig = {
    enabled: true,
    dragThreshold: 18,
    swipeUpThreshold: 32,
    holdMoveOnSides: false,
    jumpImpulse: -11,
    doubleJumpEnabled: true,
    doubleJumpImpulse: -10.5,
    groundY: 400,
    hideSelectors: [
        '#controls',
        '.controls',
        '.analog',
        '.analog-stick',
        '.joystick',
        '.virtual-joystick',
        '.touch-controls',
        '.mobile-controls',
        '.gamepad-ui',
        '[data-analog]'
    ]
};

const pointersMap = new Map();
let activeMovePointerId = null;
let currentMoveDir = null;
let airJumpsRemaining = 1;
let prevPlayerY = null;
let prevVy = 0;

function resetDoubleJumpCycle() {
    airJumpsRemaining = gestureTouchConfig.doubleJumpEnabled ? 1 : 0;
    prevPlayerY = null;
    prevVy = 0;
}

function getEffectiveGroundY() {
    if (typeof controlledWorldConfig !== 'undefined' && controlledWorldConfig && typeof controlledWorldConfig.groundY === 'number') {
        return controlledWorldConfig.groundY;
    }
    return gestureTouchConfig.groundY;
}

function isPlayerActuallyGrounded() {
    if (typeof player === 'undefined' || !player) return true;

    const vy = typeof player.vy === 'number' ? player.vy : 0;
    // Si está subiendo con fuerza, no está apoyado
    if (vy < -2) return false;

    if (player.onGround === true || player.grounded === true || player.isGrounded === true) {
        return true;
    }

    const pX = typeof player.x === 'number' ? player.x : 0;
    const pY = typeof player.y === 'number' ? player.y : 0;
    const pW = typeof player.width === 'number' ? player.width : 32;
    const pH = typeof player.height === 'number' ? player.height : 32;
    const pBottom = pY + pH;

    // 1. Apoyado sobre cualquier plataforma del nivel
    if (typeof platforms !== 'undefined' && Array.isArray(platforms)) {
        for (const plat of platforms) {
            if (!plat) continue;
            const overlapX = pX + pW > plat.x + 2 && pX < plat.x + plat.width - 2;
            const touchingTop = pBottom >= plat.y - 4 && pBottom <= plat.y + 12 && vy >= 0;
            if (overlapX && touchingTop) {
                return true;
            }
        }
    }

    // 2. Apoyado en el suelo base
    const floorY = getEffectiveGroundY();
    if (pBottom >= floorY - 4 && vy >= 0) {
        return true;
    }

    // 3. Frenó en seco tras caer (por si el piso tiene otra coordenada)
    if (prevPlayerY !== null && prevVy > 1 && Math.abs(pY - prevPlayerY) < 0.25 && Math.abs(vy) < 0.5) {
        return true;
    }

    return false;
}

function syncDoubleJumpState() {
    if (typeof player === 'undefined' || !player) return;

    const pY = typeof player.y === 'number' ? player.y : null;
    const vy = typeof player.vy === 'number' ? player.vy : 0;

    // Reaparición o cambio brusco de posición en reposo
    if (
        pY !== null &&
        prevPlayerY !== null &&
        Math.abs(pY - prevPlayerY) > 140 &&
        Math.abs(vy) < 1
    ) {
        airJumpsRemaining = gestureTouchConfig.doubleJumpEnabled ? 1 : 0;
    }

    if (isPlayerActuallyGrounded()) {
        airJumpsRemaining = gestureTouchConfig.doubleJumpEnabled ? 1 : 0;
    }

    if (pY !== null) prevPlayerY = pY;
    prevVy = vy;
}

function startDoubleJumpMonitor() {
    if (window._touchDoubleJumpRafStarted) return;
    window._touchDoubleJumpRafStarted = true;

    function tick() {
        syncDoubleJumpState();
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function hideAnalogControls() {
    if (!Array.isArray(gestureTouchConfig.hideSelectors) || gestureTouchConfig.hideSelectors.length === 0) {
        return;
    }
    const selectorString = gestureTouchConfig.hideSelectors.join(',');
    document.querySelectorAll(selectorString).forEach((el) => {
        el.style.setProperty('display', 'none', 'important');
        el.style.setProperty('visibility', 'hidden', 'important');
        el.style.setProperty('pointer-events', 'none', 'important');
    });
}

function setMoveDirection(dir) {
    if (currentMoveDir === dir) return;

    if (currentMoveDir === 'left') {
        dispatchGestureKey('keyup', 'ArrowLeft', 'ArrowLeft', 37);
    } else if (currentMoveDir === 'right') {
        dispatchGestureKey('keyup', 'ArrowRight', 'ArrowRight', 39);
    }

    currentMoveDir = dir;

    if (dir === 'left') {
        dispatchGestureKey('keydown', 'ArrowLeft', 'ArrowLeft', 37);
    } else if (dir === 'right') {
        dispatchGestureKey('keydown', 'ArrowRight', 'ArrowRight', 39);
    }
}

function triggerGestureJump() {
    syncDoubleJumpState();
    const grounded = isPlayerActuallyGrounded();

    // Si está en el aire y ya usó su doble salto, bloquea saltos extra en el aire
    if (!grounded && (!gestureTouchConfig.doubleJumpEnabled || airJumpsRemaining <= 0)) {
        return;
    }

    const isAirDoubleJump = !grounded && gestureTouchConfig.doubleJumpEnabled && airJumpsRemaining > 0;

    if (isAirDoubleJump) {
        airJumpsRemaining = 0;
    } else if (grounded) {
        airJumpsRemaining = gestureTouchConfig.doubleJumpEnabled ? 1 : 0;
    }

    dispatchGestureKey('keydown', ' ', 'Space', 32);
    dispatchGestureKey('keydown', 'ArrowUp', 'ArrowUp', 38);

    if (typeof jump === 'function') {
        try { jump(); } catch (e) {}
    } else if (typeof playerJump === 'function') {
        try { playerJump(); } catch (e) {}
    }

    if (typeof player !== 'undefined' && player && typeof player.vy === 'number') {
        player.vy = isAirDoubleJump
            ? gestureTouchConfig.doubleJumpImpulse
            : gestureTouchConfig.jumpImpulse;
        player.onGround = false;
        player.grounded = false;
        player.isGrounded = false;
    }

    if (isAirDoubleJump && typeof playSfx === 'function') {
        try { playSfx('jump'); } catch (e) {}
    }

    setTimeout(() => {
        dispatchGestureKey('keyup', ' ', 'Space', 32);
        dispatchGestureKey('keyup', 'ArrowUp', 'ArrowUp', 38);
    }, 110);
}

function dispatchGestureKey(type, key, code, keyCode) {
    try {
        const ev = new KeyboardEvent(type, {
            key: key,
            code: code,
            keyCode: keyCode,
            which: keyCode,
            bubbles: true,
            cancelable: true
        });
        window.dispatchEvent(ev);
        document.dispatchEvent(ev);
    } catch (e) {}

    const isDown = type === 'keydown';
    if (typeof keys !== 'undefined' && keys && typeof keys === 'object') {
        keys[key] = isDown;
        keys[code] = isDown;
        if (key === ' ') {
            keys['Space'] = isDown;
            keys['ArrowUp'] = isDown;
            keys['w'] = isDown;
            keys['W'] = isDown;
        }
        if (key === 'ArrowLeft') {
            keys['a'] = isDown;
            keys['A'] = isDown;
        }
        if (key === 'ArrowRight') {
            keys['d'] = isDown;
            keys['D'] = isDown;
        }
    }
}

function getTouchTargetElement() {
    if (typeof canvas !== 'undefined' && canvas) return canvas;
    return document.querySelector('canvas') || document.body;
}

function initGestureTouch() {
    hideAnalogControls();
    setTimeout(hideAnalogControls, 250);
    setTimeout(hideAnalogControls, 1000);

    startDoubleJumpMonitor();

    if (typeof startGame === 'function' && !startGame._touchResetHooked) {
        const origStart = startGame;
        window.startGame = function () {
            const res = origStart.apply(this, arguments);
            resetDoubleJumpCycle();
            return res;
        };
        window.startGame._touchResetHooked = true;
    }

    if (typeof initLevel === 'function' && !initLevel._touchResetHooked) {
        const origInit = initLevel;
        window.initLevel = function () {
            const res = origInit.apply(this, arguments);
            resetDoubleJumpCycle();
            return res;
        };
        window.initLevel._touchResetHooked = true;
    }

    if (typeof update === 'function' && !update._touchDoubleJumpHooked) {
        const origUpdate = update;
        window.update = function () {
            const res = origUpdate.apply(this, arguments);
            syncDoubleJumpState();
            return res;
        };
        window.update._touchDoubleJumpHooked = true;
    }

    if (!gestureTouchConfig.enabled) return;

    const target = getTouchTargetElement();
    if (!target) return;

    target.style.touchAction = 'none';

    target.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        if (typeof endingState !== 'undefined' && endingState && endingState.active) {
            if (endingState.finished) {
                if (typeof resetEnding === 'function') resetEnding();
                if (typeof startGame === 'function') startGame();
            } else if (typeof advanceEndingDialogue === 'function') {
                advanceEndingDialogue();
            }
            return;
        }

        const data = {
            startX: e.clientX,
            startY: e.clientY,
            lastY: e.clientY,
            movedHorizontally: false,
            jumpedThisGesture: false
        };
        pointersMap.set(e.pointerId, data);

        if (activeMovePointerId !== null && activeMovePointerId !== e.pointerId) {
            data.jumpedThisGesture = true;
            triggerGestureJump();
            return;
        }

        if (activeMovePointerId === null) {
            activeMovePointerId = e.pointerId;
            if (gestureTouchConfig.holdMoveOnSides) {
                const halfW = window.innerWidth / 2;
                if (e.clientX < halfW * 0.45) {
                    setMoveDirection('left');
                    data.movedHorizontally = true;
                } else if (e.clientX > halfW * 1.55) {
                    setMoveDirection('right');
                    data.movedHorizontally = true;
                }
            }
        }
    });

    target.addEventListener('pointermove', (e) => {
        const data = pointersMap.get(e.pointerId);
        if (!data) return;

        const dx = e.clientX - data.startX;
        const dyFromStart = e.clientY - data.startY;
        const dyStep = e.clientY - data.lastY;
        data.lastY = e.clientY;

        if (!data.jumpedThisGesture && (dyFromStart <= -gestureTouchConfig.swipeUpThreshold || dyStep <= -18)) {
            data.jumpedThisGesture = true;
            data.startY = e.clientY;
            triggerGestureJump();
        }

        if (e.pointerId === activeMovePointerId && Math.abs(dx) >= gestureTouchConfig.dragThreshold) {
            data.movedHorizontally = true;
            setMoveDirection(dx < 0 ? 'left' : 'right');
        }
    });

    function finishPointer(e) {
        const data = pointersMap.get(e.pointerId);
        pointersMap.delete(e.pointerId);

        if (e.pointerId === activeMovePointerId) {
            const wasMoving = data && data.movedHorizontally;
            const alreadyJumped = data && data.jumpedThisGesture;

            activeMovePointerId = null;
            setMoveDirection(null);

            if (!wasMoving && !alreadyJumped) {
                triggerGestureJump();
            }

            const remaining = pointersMap.entries().next();
            if (!remaining.done) {
                const [nextId, nextData] = remaining.value;
                activeMovePointerId = nextId;
                if (nextData.movedHorizontally && currentMoveDir) {
                    setMoveDirection(currentMoveDir);
                }
            }
        } else if (data && !data.movedHorizontally && !data.jumpedThisGesture) {
            triggerGestureJump();
        }
    }

    target.addEventListener('pointerup', finishPointer);
    target.addEventListener('pointercancel', finishPointer);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGestureTouch);
} else {
    initGestureTouch();
}
