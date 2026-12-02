// main.js — Nova Harvest: state machine, loop, collisions, scoring and waves.

import {
  VIEW_W, VIEW_H, GROUND_Y, SHIP_Y, SHIP_W, SHIP_H, SHIP_SPEED,
  SHARD_POINTS, GOLD_POINTS, CLUTCH_LINE, CLUTCH_BONUS, CATCHES_PER_WAVE,
  MAX_LIVES, MAX_MULTIPLIER, INVULN_MS, CATCH_PAD, COLORS,
} from './tuning.js';
import { mulberry32 } from './rng.js';
import { sfx } from './audio.js';
import { input } from './input.js';
import {
  makeShard, makeStarfield, nextSpawn, spawnIntervalMs, stepFall, stepEffects,
  swayX, burst, makeFloater,
} from './entities.js';
import {
  drawBackground, drawShip, drawFall, drawEffects, drawHud,
  drawWaveBanner, drawStartScreen, drawGameOver, drawPause,
} from './render.js';
import { stageShot } from './staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState() {
  return {
    phase: 'start',
    score: 0,
    lives: MAX_LIVES,
    wave: 1,
    combo: 0,
    multiplier: 1,
    bestCombo: 1,
    catchesInWave: 0,
    catchesToWave: CATCHES_PER_WAVE,
    shipX: VIEW_W / 2,
    shipTilt: 0,
    invulnUntil: 0,
    time: 0,
    falls: [],
    particles: [],
    floaters: [],
    stars: makeStarfield(mulberry32(0x1234abcd)),
    best: 0,
    isNewBest: false,
    banner: '',
    bannerT: 0,
    shake: 0,
    spawnTimer: 500,
    ambientTimer: 0,
  };
}

const s = freshState();
input.attach(canvas);

function resetRun() {
  const best = s.best;
  const stars = s.stars;
  Object.assign(s, freshState());
  s.best = best;
  s.stars = stars;
  s.phase = 'play';
  s.banner = 'WAVE 1';
  s.bannerT = 1.6;
  sfx.start();
}

function multiplierFor(combo) {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / 5));
}

function catchBody(body) {
  s.combo += 1;
  s.multiplier = multiplierFor(s.combo);
  if (s.multiplier > s.bestCombo) s.bestCombo = s.multiplier;
  let points = 0;
  if (body.kind === 'gold') {
    points = GOLD_POINTS * s.multiplier;
    sfx.gold();
    burst(s.particles, swayX(body), body.y, COLORS.gold, 16, 240);
  } else if (body.kind === 'heart') {
    s.lives = Math.min(MAX_LIVES, s.lives + 1);
    points = 0;
    sfx.heart();
    burst(s.particles, swayX(body), body.y, COLORS.heart, 14, 200);
  } else {
    points = SHARD_POINTS * s.multiplier;
    sfx.caught(s.multiplier);
    burst(s.particles, swayX(body), body.y, COLORS.shard, 10, 200);
  }
  if (body.kind !== 'heart' && body.y > CLUTCH_LINE) {
    points += CLUTCH_BONUS;
    s.floaters.push(makeFloater(swayX(body), body.y - 26, 'CLUTCH +5', COLORS.banner));
  }
  s.score += points;
  if (points > 0) {
    s.floaters.push(makeFloater(swayX(body), body.y - 6, `+${points}`, COLORS.text));
  }
  s.catchesInWave += 1;
  s.catchesToWave = CATCHES_PER_WAVE - s.catchesInWave;
  if (s.catchesInWave >= CATCHES_PER_WAVE) {
    s.catchesInWave = 0;
    s.catchesToWave = CATCHES_PER_WAVE;
    s.wave += 1;
    s.banner = `WAVE ${s.wave}`;
    s.bannerT = 1.8;
    sfx.wave();
  }
}

function hitByMeteor(body) {
  s.lives -= 1;
  s.combo = 0;
  s.multiplier = 1;
  s.shake = 15;
  s.invulnUntil = s.time + INVULN_MS / 1000;
  burst(s.particles, swayX(body), body.y, COLORS.meteor, 22, 300);
  sfx.hit();
  if (s.lives <= 0) {
    s.lives = 0;
    s.phase = 'over';
    s.isNewBest = s.score > s.best;
    if (s.isNewBest) s.best = s.score;
    sfx.over();
  }
}

function shipRect() {
  return {
    left: s.shipX - SHIP_W / 2 - CATCH_PAD,
    right: s.shipX + SHIP_W / 2 + CATCH_PAD,
    top: SHIP_Y - SHIP_H / 2 - 4,
    bottom: SHIP_Y + SHIP_H / 2 + 8,
  };
}

function overlapsShip(body) {
  const r = shipRect();
  const x = swayX(body);
  const rad = body.r * 0.7;
  const cx = Math.max(r.left, Math.min(x, r.right));
  const cy = Math.max(r.top, Math.min(body.y, r.bottom));
  const dx = x - cx;
  const dy = body.y - cy;
  return dx * dx + dy * dy < rad * rad;
}

function updatePlay(dt) {
  const prevX = s.shipX;
  if (input.left) s.shipX -= SHIP_SPEED * dt;
  if (input.right) s.shipX += SHIP_SPEED * dt;
  if (input.mouseX !== null && !input.left && !input.right) {
    const dx = input.mouseX - s.shipX;
    if (Math.abs(dx) > 5) s.shipX += Math.sign(dx) * Math.min(Math.abs(dx), SHIP_SPEED * 1.5 * dt);
  }
  s.shipX = Math.max(SHIP_W / 2, Math.min(VIEW_W - SHIP_W / 2, s.shipX));
  s.shipTilt = Math.max(-0.28, Math.min(0.28, (s.shipX - prevX) * 0.02));

  s.spawnTimer -= dt * 1000;
  if (s.spawnTimer <= 0) {
    const rand = Math.random;
    s.falls.push(nextSpawn(rand, s.wave, s.lives));
    s.spawnTimer = spawnIntervalMs(s.wave) * (0.75 + Math.random() * 0.4);
  }

  const invuln = s.time < s.invulnUntil;
  for (let i = s.falls.length - 1; i >= 0; i--) {
    const body = s.falls[i];
    if (!stepFall(body, dt)) {
      s.falls.splice(i, 1);
      continue;
    }
    if (body.y > GROUND_Y) {
      if (body.kind === 'shard' || body.kind === 'gold') {
        s.combo = 0;
        s.multiplier = 1;
        s.floaters.push(makeFloater(swayX(body), GROUND_Y - 14, 'MISS', COLORS.danger));
        burst(s.particles, swayX(body), GROUND_Y, '#5a6bb0', 6, 120);
      } else {
        burst(s.particles, swayX(body), GROUND_Y, '#5a6bb0', 5, 110);
      }
      s.falls.splice(i, 1);
      continue;
    }
    if (overlapsShip(body)) {
      if (body.kind === 'meteor') {
        if (!invuln) hitByMeteor(body);
        s.falls.splice(i, 1);
        if (s.phase !== 'play') return;
      } else {
        catchBody(body);
        s.falls.splice(i, 1);
      }
    }
  }
  stepEffects(s.particles, s.floaters, dt);
  if (s.bannerT > 0) s.bannerT -= dt;
  s.shake = Math.max(0, s.shake - s.shake * 6 * dt - 2 * dt);
}

function updateStart(dt) {
  s.ambientTimer -= dt * 1000;
  if (s.ambientTimer <= 0) {
    s.falls.push(makeShard(Math.random, 1));
    s.ambientTimer = 520;
  }
  for (let i = s.falls.length - 1; i >= 0; i--) {
    const body = s.falls[i];
    if (!stepFall(body, dt) || body.y > GROUND_Y) s.falls.splice(i, 1);
  }
  stepEffects(s.particles, s.floaters, dt);
  if (input.startPressed()) {
    sfx.ensure();
    resetRun();
  }
}

function render() {
  ctx.save();
  if (s.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  }
  drawBackground(ctx, s.stars, s.time);
  for (const body of s.falls) drawFall(ctx, body);
  const invuln = s.phase === 'play' && s.time < s.invulnUntil;
  if (s.phase !== 'over') drawShip(ctx, s.shipX, SHIP_Y, s.shipTilt, invuln, s.time);
  drawEffects(ctx, s.particles, s.floaters);
  if (s.phase === 'play' || s.phase === 'pause') drawHud(ctx, s);
  if (s.bannerT > 0 && s.phase === 'play') {
    drawWaveBanner(ctx, s.banner, Math.min(1, s.bannerT));
  }
  ctx.restore();
  if (s.phase === 'start') drawStartScreen(ctx, s.time, s.best);
  else if (s.phase === 'over') drawGameOver(ctx, s);
  else if (s.phase === 'pause') drawPause(ctx);
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.033, last === 0 ? 0.016 : (now - last) / 1000);
  last = now;
  s.time += dt;
  if (input.wasPressed('KeyM')) {
    sfx.ensure();
    sfx.toggleMute();
  }
  if (s.phase === 'play') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      s.phase = 'pause';
      input.clearPressed();
    } else {
      updatePlay(dt);
    }
  } else if (s.phase === 'pause') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      s.phase = 'play';
      input.clearPressed();
    }
  } else if (s.phase === 'start') {
    updateStart(dt);
  } else if (s.phase === 'over') {
    stepEffects(s.particles, s.floaters, dt);
    if (input.startPressed()) {
      sfx.ensure();
      resetRun();
    }
  }
  render();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', () => sfx.ensure(), { once: false });
window.addEventListener('pointerdown', () => sfx.ensure(), { once: false });

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot !== null) {
  const n = Number.parseInt(shot, 10);
  if (n >= 1 && n <= 4) stageShot(s, n);
}

requestAnimationFrame(frame);
