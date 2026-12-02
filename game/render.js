// render.js — every pixel: background, ship, falling bodies, effects, HUD and screens.

import { VIEW_W, VIEW_H, GROUND_Y, SHIP_W, SHIP_H, COLORS } from './tuning.js';
import { swayX } from './entities.js';

function font(weight, px) {
  return `${weight} ${px}px "Segoe UI", system-ui, sans-serif`;
}

/** The deep-space backdrop: vertical gradient, parallax stars, horizon glow. */
export function drawBackground(ctx, stars, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of stars) {
    const a = 0.35 + 0.35 * Math.sin(t * s.twSpeed + s.tw);
    ctx.globalAlpha = Math.max(0.08, a * (0.5 + s.layer * 0.25));
    ctx.fillStyle = '#cdd8ff';
    ctx.beginPath();
    ctx.arc(s.x, (s.y + t * (4 + s.layer * 7)) % VIEW_H, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const hg = ctx.createLinearGradient(0, GROUND_Y - 40, 0, VIEW_H);
  hg.addColorStop(0, 'rgba(56, 224, 255, 0)');
  hg.addColorStop(1, 'rgba(56, 224, 255, 0.16)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, GROUND_Y - 40, VIEW_W, VIEW_H - GROUND_Y + 40);
  ctx.fillStyle = '#2a3a8f';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
}

/** The salvage skiff: hull, glowing cockpit, engine flame, tilt by velocity. */
export function drawShip(ctx, x, y, tilt, invuln, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  if (invuln && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  const flame = 14 + Math.sin(t * 31) * 5 + Math.random() * 4;
  ctx.fillStyle = '#ffb27a';
  ctx.beginPath();
  ctx.moveTo(-13, SHIP_H / 2 - 2);
  ctx.lineTo(0, SHIP_H / 2 + flame);
  ctx.lineTo(13, SHIP_H / 2 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(-7, SHIP_H / 2 - 2);
  ctx.lineTo(0, SHIP_H / 2 + flame * 0.55);
  ctx.lineTo(7, SHIP_H / 2 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.shipBody;
  ctx.beginPath();
  ctx.moveTo(-SHIP_W / 2, SHIP_H / 2);
  ctx.lineTo(-SHIP_W / 2 + 12, -SHIP_H / 2 + 6);
  ctx.lineTo(-12, -SHIP_H / 2);
  ctx.lineTo(12, -SHIP_H / 2);
  ctx.lineTo(SHIP_W / 2 - 12, -SHIP_H / 2 + 6);
  ctx.lineTo(SHIP_W / 2, SHIP_H / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b2b3a';
  ctx.beginPath();
  ctx.ellipse(0, -6, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.shipTrim;
  ctx.beginPath();
  ctx.ellipse(-3, -8, 6, 3.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.shipTrim;
  ctx.fillRect(-SHIP_W / 2 + 4, SHIP_H / 2 - 5, 16, 3);
  ctx.fillRect(SHIP_W / 2 - 20, SHIP_H / 2 - 5, 16, 3);
  ctx.restore();
}

/** A four-point star shard, spinning, with a hot core. */
function drawDiamond(ctx, x, y, r, angle, color, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.42, -r * 0.42);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.42, r * 0.42);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.42, r * 0.42);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.42, -r * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A five-point golden star. */
function drawStar5(ctx, x, y, r, angle, color, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const rad = k % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A heart pickup, soft pink glow. */
function drawHeartShape(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.7, -r, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 0.7, -r, r * 1.4, -r * 0.1, 0, r * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** One falling body, by kind. */
export function drawFall(ctx, body) {
  const x = swayX(body);
  if (body.kind === 'shard') drawDiamond(ctx, x, body.y, body.r, body.angle, COLORS.shard, COLORS.shardCore);
  else if (body.kind === 'gold') drawStar5(ctx, x, body.y, body.r, body.angle * 1.4, COLORS.gold, COLORS.goldCore);
  else if (body.kind === 'heart') drawHeartShape(ctx, x, body.y, body.r, COLORS.heart);
  else drawMeteorBody(ctx, x, body.y, body.r, body.angle);
}

/** A tumbling rock with a hot rim and a flame trail. */
function drawMeteorBody(ctx, x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255, 122, 60, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, -r - 14, r * 0.55, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(angle);
  ctx.shadowColor = COLORS.meteor;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.meteorRock;
  ctx.beginPath();
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const rad = r * (0.86 + 0.14 * Math.sin(k * 2.7));
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.meteorCore;
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.25, r * 0.22, 0, Math.PI * 2);
  ctx.arc(r * 0.35, r * 0.3, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.meteor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0.3, 2.4);
  ctx.stroke();
  ctx.restore();
}

/** Burst particles and rising score labels. */
export function drawEffects(ctx, particles, floaters) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = font(800, 22);
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** A heart pip: filled pink or a dim outline when spent. */
function drawHeartPip(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.62, 0.62);
  ctx.fillStyle = filled ? COLORS.heart : 'rgba(255, 93, 143, 0.18)';
  ctx.strokeStyle = filled ? COLORS.heart : 'rgba(255, 93, 143, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.bezierCurveTo(-26, -2, -13, -18, 0, -6);
  ctx.bezierCurveTo(13, -18, 26, -2, 0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** The HUD: score top-center, lives top-left, wave top-right, combo pill. */
export function drawHud(ctx, s) {
  ctx.textAlign = 'center';
  ctx.font = font(700, 15);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', VIEW_W / 2, 26);
  ctx.font = font(800, 38);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW_W / 2, 64);
  if (s.multiplier > 1) {
    ctx.font = font(800, 19);
    ctx.fillStyle = COLORS.banner;
    ctx.fillText(`COMBO x${s.multiplier}`, VIEW_W / 2, 90);
  }
  for (let k = 0; k < 3; k++) drawHeartPip(ctx, 40 + k * 34, 34, k < s.lives);
  ctx.textAlign = 'right';
  ctx.font = font(700, 15);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WAVE', VIEW_W - 34, 26);
  ctx.font = font(800, 30);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(s.wave), VIEW_W - 34, 58);
  ctx.font = font(600, 14);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`${s.catchesToWave} catches to wave ${s.wave + 1}`, VIEW_W - 34, 80);
  ctx.textAlign = 'left';
  ctx.font = font(600, 13);
  ctx.fillStyle = 'rgba(141, 151, 201, 0.75)';
  ctx.fillText('M sound · P pause', 28, VIEW_H - 16);
}

/** The center wave banner, fading in and out. */
export function drawWaveBanner(ctx, label, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.font = font(800, 54);
  ctx.fillStyle = COLORS.banner;
  ctx.shadowColor = COLORS.banner;
  ctx.shadowBlur = 24;
  ctx.fillText(label, VIEW_W / 2, 250);
  ctx.restore();
}

/** Title screen: name, promise, controls, start prompt. */
export function drawStartScreen(ctx, t, best) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const bob = Math.sin(t * 1.6) * 8;
  ctx.textAlign = 'center';
  ctx.font = font(800, 74);
  ctx.fillStyle = COLORS.text;
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 30;
  ctx.fillText('NOVA HARVEST', VIEW_W / 2, 218 + bob);
  ctx.shadowBlur = 0;
  ctx.font = font(600, 24);
  ctx.fillStyle = COLORS.shard;
  ctx.fillText('Catch the falling starlight. Dodge the rocks.', VIEW_W / 2, 268 + bob);
  ctx.font = font(600, 20);
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Move  ← →  or  A D  or  mouse', VIEW_W / 2, 348);
  ctx.fillText('Shards build your combo — gold stars pay 5x — meteors cost a life', VIEW_W / 2, 382);
  ctx.fillText('Catch low for a CLUTCH bonus. 20 catches clear a wave.', VIEW_W / 2, 416);
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.font = font(800, 30);
    ctx.fillStyle = COLORS.banner;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY', VIEW_W / 2, 492);
  }
  if (best > 0) {
    ctx.font = font(600, 19);
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`Best score this session: ${best}`, VIEW_W / 2, 540);
  }
}

/** Game over: panel, final score, wave and best combo, instant restart prompt. */
export function drawGameOver(ctx, s) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const pw = 560;
  const ph = 330;
  const px = (VIEW_W - pw) / 2;
  const py = (VIEW_H - ph) / 2 - 20;
  ctx.fillStyle = '#0d1330';
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = font(800, 46);
  ctx.fillStyle = COLORS.danger;
  ctx.fillText('GAME OVER', VIEW_W / 2, py + 68);
  ctx.font = font(700, 15);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('FINAL SCORE', VIEW_W / 2, py + 112);
  ctx.font = font(800, 62);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(s.score), VIEW_W / 2, py + 178);
  ctx.font = font(600, 21);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`Wave ${s.wave}  ·  Best combo x${s.bestCombo}`, VIEW_W / 2, py + 224);
  if (s.isNewBest) {
    ctx.font = font(800, 21);
    ctx.fillStyle = COLORS.banner;
    ctx.fillText('★ NEW BEST! ★', VIEW_W / 2, py + 258);
  }
  ctx.font = font(700, 21);
  ctx.fillStyle = COLORS.banner;
  ctx.fillText('SPACE / CLICK TO FLY AGAIN', VIEW_W / 2, py + 300);
}

/** Pause veil. */
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = font(800, 48);
  ctx.fillStyle = COLORS.text;
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 8);
  ctx.font = font(600, 20);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 30);
}
