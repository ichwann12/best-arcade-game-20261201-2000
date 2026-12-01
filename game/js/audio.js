// audio.js — all sound is synthesised with WebAudio: no audio files, no
// network. Short blips for pickups, a low buzz for light exposure, a sweep
// for a wave clear and a falling tone for game over. M toggles mute.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, slideTo, when) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.9, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playPickup(risk, combo) {
  const base = risk ? 740 : 520;
  tone(base + Math.min(combo, 8) * 40, 0.12, 'sine', base * 1.6);
  if (risk) tone(base * 2, 0.1, 'triangle', base * 2.4, 0.05);
}

export function playHurt() {
  tone(220, 0.35, 'sawtooth', 70);
}

export function playWaveClear() {
  tone(440, 0.12, 'triangle', 660);
  tone(660, 0.12, 'triangle', 880, 0.1);
  tone(880, 0.2, 'triangle', 1320, 0.2);
}

export function playGameOver() {
  tone(392, 0.25, 'triangle', 370);
  tone(311, 0.25, 'triangle', 294, 0.22);
  tone(233, 0.55, 'triangle', 110, 0.44);
}

export function playDash() {
  tone(300, 0.14, 'sine', 900);
}

export function playStart() {
  tone(330, 0.1, 'triangle', 495);
  tone(495, 0.16, 'triangle', 660, 0.09);
}
