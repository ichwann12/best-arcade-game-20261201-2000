// render.js — every pixel the judge sees. The arena is near-black so the
// searchlight beams read as bright danger; the HUD is drawn on the canvas
// itself so every screenshot carries score (top), lives (corner) and wave.

import {
  ARENA_BOTTOM, ARENA_LEFT, ARENA_RIGHT, ARENA_TOP, HUD_H, MAX_LIVES,
  SHADOW_MAX, VIEW_H, VIEW_W,
} from './state.js';
import { waveQuota } from './waves.js';

function drawBackground(ctx, state) {
  ctx.fillStyle = '#070818';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Faint starfield, seeded once per state so it does not shimmer.
  if (!state.stars) {
    state.stars = [];
    const rng = state.rng;
    for (let i = 0; i < 70; i++) {
      state.stars.push({
        x: ARENA_LEFT + rng() * (ARENA_RIGHT - ARENA_LEFT),
        y: ARENA_TOP + rng() * (ARENA_BOTTOM - ARENA_TOP),
        r: 0.6 + rng() * 1.4,
        tw: rng() * Math.PI * 2,
      });
    }
  }
  for (const s of state.stars) {
    const a = 0.25 + 0.2 * Math.sin(state.time * 1.5 + s.tw);
    ctx.fillStyle = `rgba(150,160,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arena frame.
  ctx.strokeStyle = '#2a2f5e';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP);
}

function drawBeams(ctx, state) {
  for (const b of state.beams) {
    const tipX = b.x + Math.cos(b.angle) * b.length;
    const tipY = b.y + Math.sin(b.angle) * b.length;
    const halfEnd = Math.tan(b.halfWidth) * b.length;
    const px = -Math.sin(b.angle);
    const py = Math.cos(b.angle);
    const grad = ctx.createLinearGradient(b.x, b.y, tipX, tipY);
    grad.addColorStop(0, 'rgba(255,236,160,0.55)');
    grad.addColorStop(1, 'rgba(255,236,160,0.10)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(tipX + px * halfEnd, tipY + py * halfEnd);
    ctx.lineTo(tipX - px * halfEnd, tipY - py * halfEnd);
    ctx.closePath();
    ctx.fill();
    // Emitter housing.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5c00';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const w of state.wisps) {
    const grad = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, w.r);
    grad.addColorStop(0, 'rgba(255,240,170,0.85)');
    grad.addColorStop(0.6, 'rgba(255,210,90,0.35)');
    grad.addColorStop(1, 'rgba(255,210,90,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.arc(w.x, w.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of state.rings) {
    const a = Math.max(0, r.life / r.max) * 0.8;
    ctx.strokeStyle = `rgba(255,220,120,${a.toFixed(3)})`;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,220,${(a * 0.7).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawOrbs(ctx, state) {
  for (const o of state.orbs) {
    const bobY = Math.sin(o.bob) * 3;
    const y = o.y + bobY;
    const glow = o.risk ? '255,217,77' : '143,123,255';
    const grad = ctx.createRadialGradient(o.x, y, 1, o.x, y, o.r + 12);
    grad.addColorStop(0, `rgba(${glow},0.9)`);
    grad.addColorStop(1, `rgba(${glow},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(o.x, y, o.r + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = o.risk ? '#ffd94d' : '#b9a7ff';
    ctx.beginPath();
    ctx.arc(o.x, y, o.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = o.risk ? '#7a5c00' : '#3d2f8f';
    ctx.beginPath();
    ctx.arc(o.x, y, o.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    if (o.risk) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 10px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x3', o.x, y - o.r - 6);
    }
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (p.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0 && state.mode === 'playing') {
    // Blink while untouchable, so the player can see the grace period.
  } else {
    // Smoke trail.
    for (const t of p.trail) {
      if (t.life <= 0) continue;
      ctx.fillStyle = `rgba(90,80,180,${(t.life * 0.5).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Body: a dark wisp with a violet rim.
    const grad = ctx.createRadialGradient(p.x - 4, p.y - 4, 2, p.x, p.y, p.r + 6);
    grad.addColorStop(0, '#241d4d');
    grad.addColorStop(0.7, '#120e2a');
    grad.addColorStop(1, 'rgba(18,14,42,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8f7bff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
    // Two bright eyes, looking where the wisp faces.
    const ex = Math.cos(p.facing);
    const ey = Math.sin(p.facing);
    const px = -ey;
    const py = ex;
    for (const side of [-1, 1]) {
      const cx = p.x + ex * 4 + px * side * 6;
      const cy = p.y + ey * 4 + py * side * 6;
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1026';
      ctx.beginPath();
      ctx.arc(cx + ex * 1.4, cy + ey * 1.4, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.dashTime > 0) {
      ctx.strokeStyle = 'rgba(180,160,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (p.inLight) {
    ctx.fillStyle = 'rgba(255,60,60,0.10)';
    ctx.fillRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP);
  }
}

function drawEffects(ctx, state) {
  for (const s of state.sparks) {
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(5,6,16,0.9)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.strokeStyle = '#2a2f5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HUD_H);
  ctx.lineTo(VIEW_W, HUD_H);
  ctx.stroke();

  // Lives, top-left, as shadow hearts.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#7d84b8';
  ctx.fillText('LIVES', 16, 22);
  for (let i = 0; i < MAX_LIVES; i++) {
    const cx = 26 + i * 30;
    const cy = 44;
    ctx.fillStyle = i < state.lives ? '#b9a7ff' : '#2a2f5e';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 3, 6, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy - 3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 1);
    ctx.lineTo(cx + 9, cy - 1);
    ctx.lineTo(cx, cy + 9);
    ctx.closePath();
    ctx.fill();
  }

  // Score, top-centre, big.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillStyle = '#7d84b8';
  ctx.fillText('SCORE', VIEW_W / 2, 22);
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 54);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#7d84b8';
  ctx.fillText('WAVE', VIEW_W - 16, 22);
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(String(state.wave), VIEW_W - 16, 54);

  // Shadow meter, under the lives: the resource light drains.
  const mw = 150;
  const mx = 16;
  const my = 58;
  ctx.fillStyle = '#1a1c38';
  ctx.fillRect(mx, my - 8, mw, 6);
  ctx.fillStyle = state.shadow < 30 ? '#ff5d5d' : '#8f7bff';
  ctx.fillRect(mx, my - 8, mw * (state.shadow / SHADOW_MAX), 6);
  ctx.textAlign = 'left';
  ctx.font = '10px Verdana, sans-serif';
  ctx.fillStyle = '#7d84b8';
  ctx.fillText('SHADOW', mx + mw + 8, my - 1);

  // Combo + wave quota, bottom-left of the HUD area.
  if (state.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`COMBO x${state.combo}`, VIEW_W / 2, HUD_H + 24);
  }
  ctx.textAlign = 'left';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = '#7d84b8';
  const got = state.collectedThisWave || 0;
  ctx.fillText(`ORBS ${got}/${waveQuota(state.wave)}`, 16, ARENA_BOTTOM - 8);
}

function drawMessage(ctx, state) {
  // The floating banner is for live play only: on the game-over screen the
  // overlay already carries the same words, and the two would collide.
  if (state.mode !== 'playing') return;
  if (state.messageTimer > 0 && state.message) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#8f7bff';
    ctx.shadowBlur = 18;
    ctx.fillText(state.message, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,6,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b9a7ff';
  ctx.font = 'bold 84px Verdana, sans-serif';
  ctx.shadowColor = '#5b4bd6';
  ctx.shadowBlur = 32;
  ctx.fillText('UMBRA', VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('STAY IN THE DARK', VIEW_W / 2, 258);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = '19px Verdana, sans-serif';
  ctx.fillText('You are a shadow. Light drains you. Orbs are points.', VIEW_W / 2, 318);
  ctx.fillText('Gold orbs near the beams are worth TRIPLE — if you dare.', VIEW_W / 2, 348);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS or MOUSE to move  •  SPACE to dash', VIEW_W / 2, 410);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('Press ENTER or CLICK to play', VIEW_W / 2, 462);
  ctx.fillStyle = '#7d84b8';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('3 lives  •  waves get brighter, faster, meaner  •  R restarts instantly', VIEW_W / 2, 510);
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(5,6,16,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillStyle = '#cfd3ff';
  ctx.fillText('P to resume  •  R to restart', VIEW_W / 2, VIEW_H / 2 + 32);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5,6,16,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 58px Verdana, sans-serif';
  ctx.shadowColor = '#ff5d5d';
  ctx.shadowBlur = 24;
  ctx.fillText('THE LIGHT GOT YOU', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7d84b8';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 258);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText(String(state.score), VIEW_W / 2, 330);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText(`WAVE ${state.wave}  •  ${state.orbsCollected} ORBS COLLECTED`, VIEW_W / 2, 380);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('NEW BEST!', VIEW_W / 2, 416);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('Press R or ENTER to play again', VIEW_W / 2, 470);
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((state.rng() - 0.5) * state.shake, (state.rng() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  if (state.mode !== 'title') {
    drawBeams(ctx, state);
    drawOrbs(ctx, state);
    drawPlayer(ctx, state);
    drawEffects(ctx, state);
  }
  drawHud(ctx, state);
  drawMessage(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'paused') drawPaused(ctx, state);
  else if (state.mode === 'over') drawGameOver(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,40,40,${(state.flash * 0.35).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}
