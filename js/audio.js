// ==========================================
// MÓDULO DE AUDIO: INTRO, JUEGO, GAME OVER Y ENDING (js/audio.js)
// ==========================================
const audioConfig = {
    enabled: true,
    muted: false,
    masterVolume: 0.65,
    tracks: {
        intro: 'audio/fial.mp3',
        game: 'audio/partida_1.mp3',
        gameover: 'audio/gameover.mp3',
        ending: 'audio/final.mp3'
    },
    sfx: {
        jump: './assets/sfx-jump.mp3',
        hit: './assets/sfx-hit.mp3',
        dialogue: './assets/sfx-dialogue.mp3'
    },
    toggleMuteKey: 'm'
};

const VALID_TRACK_KEYS = ['intro', 'game', 'gameover', 'ending'];

const audioState = {
    currentTrackKey: null,
    unlocked: false,
    ctx: null,
    elements: {
        intro: null,
        game: null,
        gameover: null,
        ending: null
    },
    sfxElements: {
        hit: null,
        dialogue: null
    }
};

function ensureAudioContext() {
    if (audioState.ctx) return audioState.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
        audioState.ctx = new AudioCtx();
    }
    return audioState.ctx;
}

function createLoopingAudioElement(src) {
    if (!src) return null;
    const el = new Audio();
    el.src = src;
    el.loop = true;
    el.preload = 'auto';
    el.volume = (audioConfig.muted || !audioConfig.enabled) ? 0 : audioConfig.masterVolume;
    el.addEventListener('error', () => {
        el._unavailable = true;
    });
    return el;
}

function createSfxElement(src) {
    if (!src) return null;
    const el = new Audio();
    el.src = src;
    el.loop = false;
    el.preload = 'auto';
    el.volume = (audioConfig.muted || !audioConfig.enabled) ? 0 : Math.min(1, audioConfig.masterVolume * 1.1);
    el.addEventListener('error', () => {
        el._unavailable = true;
    });
    return el;
}

function initAudioAssets() {
    audioState.elements.intro = createLoopingAudioElement(audioConfig.tracks.intro);
    audioState.elements.game = createLoopingAudioElement(audioConfig.tracks.game);
    audioState.elements.gameover = createLoopingAudioElement(audioConfig.tracks.gameover);
    audioState.elements.ending = createLoopingAudioElement(audioConfig.tracks.ending);

    // No usamos <audio> HTML para jump para evitar que pause la música al saltar
    audioState.sfxElements.hit = createSfxElement(audioConfig.sfx.hit);
    audioState.sfxElements.dialogue = createSfxElement(audioConfig.sfx.dialogue);
}

function syncVolumes() {
    const vol = (!audioConfig.enabled || audioConfig.muted) ? 0 : audioConfig.masterVolume;
    Object.values(audioState.elements).forEach((el) => {
        if (el) el.volume = vol;
    });
    Object.values(audioState.sfxElements).forEach((el) => {
        if (el) el.volume = Math.min(1, vol * 1.1);
    });
}

function playSynthTone(freq, duration, type, gainPeak) {
    if (!audioConfig.enabled || audioConfig.muted) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.005, (gainPeak || 0.06) * audioConfig.masterVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
}

function playGameOverFallbackTone() {
    if (!audioConfig.enabled || audioConfig.muted || !audioState.unlocked) return;
    const notes = [
        { f: 293.66, t: 0, d: 0.22 },
        { f: 261.63, t: 0.22, d: 0.22 },
        { f: 220.00, t: 0.44, d: 0.24 },
        { f: 174.61, t: 0.68, d: 0.45 }
    ];
    for (const n of notes) {
        setTimeout(() => playSynthTone(n.f, n.d, 'sawtooth', 0.065), n.t * 1000);
    }
}

function playSfx(name) {
    if (!audioConfig.enabled || audioConfig.muted) return;

    // El salto siempre usa sintetizador para no interferir con el <audio> de música
    if (name === 'jump') {
        playSynthTone(360, 0.11, 'square', 0.045);
        return;
    }

    const sfxEl = audioState.sfxElements[name];
    if (sfxEl && !sfxEl._unavailable && audioState.unlocked) {
        try {
            sfxEl.currentTime = 0;
            sfxEl.play().catch(() => {});
            return;
        } catch (e) {}
    }

    if (name === 'hit') {
        playSynthTone(140, 0.2, 'sawtooth', 0.08);
    } else if (name === 'dialogue') {
        playSynthTone(520, 0.06, 'sine', 0.04);
    }
}

function stopOtherTracks(exceptKey) {
    Object.entries(audioState.elements).forEach(([key, el]) => {
        if (key !== exceptKey && el && !el.paused) {
            try {
                el.pause();
            } catch (e) {}
        }
    });
}

function stopAllTrackElements() {
    stopOtherTracks(null);
}

function isElementVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function isGameOverActive() {
    const endScreen = document.getElementById('end-screen');
    if (isElementVisible(endScreen)) {
        const titleEl = document.getElementById('end-title');
        const txt = titleEl ? (titleEl.textContent || '').toUpperCase() : '';
        if (!txt.includes('VICTOR') && !txt.includes('GANASTE') && !txt.includes('FIN')) {
            return true;
        }
    }
    if (typeof lives === 'number' && lives <= 0) {
        return true;
    }
    if (typeof window.lives === 'number' && window.lives <= 0) {
        return true;
    }
    return false;
}

function ensureTrackPlaying(trackKey, resetPosition) {
    if (!VALID_TRACK_KEYS.includes(trackKey)) return;
    if (!audioConfig.enabled || audioConfig.muted || !audioState.unlocked) return;

    const el = audioState.elements[trackKey];
    if (el && !el._unavailable) {
        if (resetPosition) {
            try { el.currentTime = 0; } catch (e) {}
        }
        if (el.paused) {
            el.play().catch(() => {
                if (trackKey === 'gameover' && resetPosition) {
                    playGameOverFallbackTone();
                }
            });
        }
    } else if (trackKey === 'gameover' && resetPosition) {
        playGameOverFallbackTone();
    }
}

function setAudioTrack(trackKey) {
    if (!VALID_TRACK_KEYS.includes(trackKey)) return;
    const changed = audioState.currentTrackKey !== trackKey;
    audioState.currentTrackKey = trackKey;
    stopOtherTracks(trackKey);
    ensureTrackPlaying(trackKey, changed);
}

function detectCurrentSectionTrack() {
    if (window._introSlidesActive) {
        return 'intro';
    }

    if (typeof endingState !== 'undefined' && endingState && endingState.active) {
        return 'ending';
    }

    if (isGameOverActive()) {
        return 'gameover';
    }

    if (typeof introState !== 'undefined' && introState && introState.active) {
        return 'intro';
    }
    const introOverlay = document.getElementById('intro-screen') || document.querySelector('.intro-screen, .intro-overlay');
    if (isElementVisible(introOverlay)) {
        return 'intro';
    }

    return 'game';
}

function updateAudioSection() {
    const targetTrack = detectCurrentSectionTrack();
    if (targetTrack !== audioState.currentTrackKey) {
        setAudioTrack(targetTrack);
    } else {
        stopOtherTracks(targetTrack);
        ensureTrackPlaying(targetTrack, false);
    }
}

function toggleAudioMute() {
    audioConfig.muted = !audioConfig.muted;
    syncVolumes();
    if (audioConfig.muted) {
        stopAllTrackElements();
    } else {
        audioState.currentTrackKey = null;
        updateAudioSection();
    }
    return audioConfig.muted;
}

function unlockAudioOnce() {
    if (!audioState.unlocked) {
        audioState.unlocked = true;
        const ctx = ensureAudioContext();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
    }
    syncVolumes();
    updateAudioSection();
}

(function initAudioModule() {
    initAudioAssets();

    window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
    window.addEventListener('keydown', (e) => {
        unlockAudioOnce();
        if (
            audioConfig.toggleMuteKey &&
            typeof e.key === 'string' &&
            e.key.toLowerCase() === audioConfig.toggleMuteKey.toLowerCase()
        ) {
            toggleAudioMute();
        }
    });

    function hookAudioEvents() {
        if (typeof startGame === 'function' && !startGame._audioHooked) {
            const origStart = startGame;
            window.startGame = function () {
                const res = origStart.apply(this, arguments);
                if (!window._introSlidesActive) {
                    audioState.currentTrackKey = null;
                    setAudioTrack('game');
                }
                return res;
            };
            window.startGame._audioHooked = true;
        }

        if (typeof startEnding === 'function' && !startEnding._audioHooked) {
            const origEnding = startEnding;
            window.startEnding = function () {
                const res = origEnding.apply(this, arguments);
                audioState.currentTrackKey = null;
                setAudioTrack('ending');
                return res;
            };
            window.startEnding._audioHooked = true;
        }

        if (typeof advanceEndingDialogue === 'function' && !advanceEndingDialogue._audioHooked) {
            const origAdvance = advanceEndingDialogue;
            window.advanceEndingDialogue = function () {
                const res = origAdvance.apply(this, arguments);
                playSfx('dialogue');
                return res;
            };
            window.advanceEndingDialogue._audioHooked = true;
        }

        if (typeof onPlayerHit === 'function' && !onPlayerHit._audioHooked) {
            const origHit = onPlayerHit;
            window.onPlayerHit = function () {
                playSfx('hit');
                const res = origHit.apply(this, arguments);
                if (isGameOverActive()) {
                    audioState.currentTrackKey = null;
                    setAudioTrack('gameover');
                }
                return res;
            };
            window.onPlayerHit._audioHooked = true;
        }

        if (typeof update === 'function' && !update._audioHooked) {
            const origUpdate = update;
            window.update = function () {
                const res = origUpdate.apply(this, arguments);
                updateAudioSection();
                return res;
            };
            window.update._audioHooked = true;
        }
    }

    hookAudioEvents();
    const hookTimer = setInterval(() => {
        hookAudioEvents();
        updateAudioSection();
    }, 250);

    setTimeout(() => clearInterval(hookTimer), 8000);

    window.gameAudio = {
        setTrack: function (trackKey) {
            if (!VALID_TRACK_KEYS.includes(trackKey)) return;
            unlockAudioOnce();
            audioState.currentTrackKey = null;
            setAudioTrack(trackKey);
        },
        update: updateAudioSection
    };
})();
