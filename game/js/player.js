// player.js — the shadow creature: movement, dash, light exposure and lives.
// The player is a wisp of dark smoke with two bright eyes. It moves fast and
// smooth; light is the only thing that hurts it.

import {
  ARENA_BOTTOM, ARENA_LEFT, ARENA_RIGHT, ARENA_TOP, DARK_REGEN,
  DASH_COOLDOWN, DASH_SPEED, DASH_TIME, LIGHT_DRAIN, MAX_LIVES,
  PLAYER_R, PLAYER_SPEED, SHADOW_MAX,
} from './state.js';

export function resetPlayer(state) {
  const p = state.player;
  p.x = state.rng() * 300 + 330;
  p.y = (ARENA_TOP + ARENA_BOTTOM) / 2 + 60;
  p.vx = 0;
  p.vy = 0;
  p.dashTime = 0;
  p.dashCooldown = 0;
  p.invulnerable = 1.2;
  p.trail = [];
}

export function startDash(state) {
  const p = state.player;
  if (state.mode !== 'playing' || p.dashCooldown > 0 || p.dashTime > 0) return;
  p.dashTime = DASH_TIME;
  p.dashCooldown = DASH_COOLDOWN;
  for (let i = 0; i < 10; i++) {
    state.sparks.push({
      x: p.x, y: p.y,
      vx: (state.rng() - 0.5) * 220, vy: (state.rng() - 0.5) * 220,
      life: 0.35, max: 0.35, size: 3, color: '#8f7bff',
    });
  }
}

export function movePlayer(state, dt, input) {
  const p = state.player;
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);

  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;

  // Mouse steers too: hold the mouse button (or just move it) and the wisp
  // glides toward the pointer. Keyboard always wins while a key is held.
  if (ax === 0 && ay === 0 && input.mouseActive) {
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      ax = dx / d;
      ay = dy / d;
    }
  }

  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
    p.facing = Math.atan2(ay, ax);
  }

  const dashing = p.dashTime > 0;
  if (dashing) p.dashTime -= dt;
  const speed = dashing ? DASH_SPEED : PLAYER_SPEED;
  const accel = dashing ? 26 : 14;
  p.vx += (ax * speed - p.vx) * Math.min(1, accel * dt);
  p.vy += (ay * speed - p.vy) * Math.min(1, accel * dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(ARENA_LEFT + PLAYER_R, Math.min(ARENA_RIGHT - PLAYER_R, p.x));
  p.y = Math.max(ARENA_TOP + PLAYER_R, Math.min(ARENA_BOTTOM - PLAYER_R, p.y));

  p.trail.push({ x: p.x, y: p.y, life: 0.45 });
  if (p.trail.length > 22) p.trail.shift();
  for (const t of p.trail) t.life -= dt;
}

// Light exposure: standing in any beam drains the shadow meter; the dark
// refills it. An empty meter costs a life and throws the wisp back to safety.
export function applyLightExposure(state, dt, lit) {
  const p = state.player;
  p.inLight = lit && p.invulnerable <= 0;
  if (p.invulnerable > 0) {
    state.shadow = Math.min(SHADOW_MAX, state.shadow + DARK_REGEN * dt);
    return;
  }
  if (lit) {
    state.shadow -= LIGHT_DRAIN * dt;
    if (state.shadow <= 0) loseLife(state);
  } else {
    state.shadow = Math.min(SHADOW_MAX, state.shadow + DARK_REGEN * dt);
  }
}

export function loseLife(state, reason) {
  state.lives -= 1;
  state.shadow = SHADOW_MAX;
  state.combo = 0;
  state.flash = 0.5;
  state.shake = 9;
  state.message = reason || 'CAUGHT IN THE LIGHT';
  state.messageTimer = 1.6;
  const p = state.player;
  for (let i = 0; i < 26; i++) {
    state.sparks.push({
      x: p.x, y: p.y,
      vx: (state.rng() - 0.5) * 420, vy: (state.rng() - 0.5) * 420,
      life: 0.6, max: 0.6, size: 4, color: i % 3 === 0 ? '#ffe066' : '#8f7bff',
    });
  }
  if (state.lives <= 0) {
    state.mode = 'over';
    state.best = Math.max(state.best, state.score);
    return;
  }
  // Survive: drop back to the darkest corner of the arena, briefly untouchable.
  p.x = ARENA_LEFT + 70;
  p.y = ARENA_BOTTOM - 70;
  p.vx = 0;
  p.vy = 0;
  p.invulnerable = 2.2;
}
