// state.js — the single game state object, constants and the seeded RNG.
// Every other module reads or mutates this one object; nothing else holds
// long-lived game data, so a restart is just makeState() again.

export const VIEW_W = 960;
export const VIEW_H = 600;
export const HUD_H = 64;
export const ARENA_TOP = HUD_H + 8;
export const ARENA_BOTTOM = VIEW_H - 12;
export const ARENA_LEFT = 12;
export const ARENA_RIGHT = VIEW_W - 12;

export const PLAYER_R = 15;
export const PLAYER_SPEED = 265;
export const DASH_SPEED = 640;
export const DASH_TIME = 0.16;
export const DASH_COOLDOWN = 1.1;

export const ORB_R = 9;
export const ORB_DARK_POINTS = 10;
export const ORB_RISK_POINTS = 30;
export const COMBO_WINDOW = 2.2;

export const MAX_LIVES = 3;
export const SHADOW_MAX = 100;
export const LIGHT_DRAIN = 46; // shadow points lost per second inside a beam
export const DARK_REGEN = 26; // shadow points regained per second in the dark

// A tiny deterministic RNG so ?shot=... renders the same frame every time.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeState(seed) {
  return {
    seed,
    rng: makeRng(seed),
    mode: 'title', // title | playing | paused | over
    time: 0,
    wave: 1,
    score: 0,
    best: 0,
    lives: MAX_LIVES,
    shadow: SHADOW_MAX,
    combo: 0,
    comboTimer: 0,
    orbsCollected: 0,
    orbs: [],
    beams: [],
    wisps: [],
    rings: [],
    sparks: [],
    floaters: [],
    player: {
      x: VIEW_W / 2,
      y: (ARENA_TOP + ARENA_BOTTOM) / 2 + 60,
      vx: 0,
      vy: 0,
      r: PLAYER_R,
      facing: -Math.PI / 2,
      dashTime: 0,
      dashCooldown: 0,
      invulnerable: 0,
      inLight: false,
      trail: [],
    },
    waveTimer: 0,
    spawnTimer: 0,
    message: '',
    messageTimer: 0,
    flash: 0,
    shake: 0,
    muted: false,
  };
}

// Read ?shot=title|play|gameover&seed=N from the URL. Screenshot mode only:
// the game renders a fixed, deterministic scene for the bounty screenshots.
export function shotParams() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(q.get('seed') || '7', 10) || 7;
  return { shot, seed };
}
