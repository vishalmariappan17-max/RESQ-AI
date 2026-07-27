/**
 * RESQ AI – Web Audio Emergency Siren Synthesizer
 * Plays an emergency alarm sound to attract public attention in high-stress situations.
 */

let audioCtx = null;
let oscillator1 = null;
let oscillator2 = null;
let gainNode = null;
let isPlaying = false;
let modulationInterval = null;

export function toggleEmergencySiren() {
  if (isPlaying) {
    stopSiren();
    return false;
  } else {
    startSiren();
    return true;
  }
}

export function isSirenActive() {
  return isPlaying;
}

function startSiren() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gainNode.connect(audioCtx.destination);

    oscillator1 = audioCtx.createOscillator();
    oscillator1.type = 'sawtooth';
    oscillator1.frequency.setValueAtTime(700, audioCtx.currentTime);
    oscillator1.connect(gainNode);

    oscillator2 = audioCtx.createOscillator();
    oscillator2.type = 'sine';
    oscillator2.frequency.setValueAtTime(950, audioCtx.currentTime);
    oscillator2.connect(gainNode);

    oscillator1.start();
    oscillator2.start();

    // High-low European two-tone siren modulation
    let high = true;
    modulationInterval = setInterval(() => {
      if (!audioCtx || !oscillator1) return;
      const freq1 = high ? 900 : 600;
      const freq2 = high ? 1200 : 750;
      oscillator1.frequency.setTargetAtTime(freq1, audioCtx.currentTime, 0.05);
      oscillator2.frequency.setTargetAtTime(freq2, audioCtx.currentTime, 0.05);
      high = !high;
    }, 450);

    isPlaying = true;
  } catch (err) {
    console.error("Audio Context Error:", err);
  }
}

export function stopSiren() {
  if (modulationInterval) {
    clearInterval(modulationInterval);
    modulationInterval = null;
  }

  if (oscillator1) {
    try { oscillator1.stop(); oscillator1.disconnect(); } catch (e) {}
    oscillator1 = null;
  }

  if (oscillator2) {
    try { oscillator2.stop(); oscillator2.disconnect(); } catch (e) {}
    oscillator2 = null;
  }

  if (gainNode) {
    try { gainNode.disconnect(); } catch (e) {}
    gainNode = null;
  }

  isPlaying = false;
}
