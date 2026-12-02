// entities.js — falling shards, meteors, particles and the starfield: spawn and update.

import { range, intIn, pick } from './rng.js';
import {
  VIEW_W, SHARD_R, GOLD_R, METEOR_R, BASE_FALL, WAVE_FALL_BONUS,
  METEOR_FALL, METEOR_FALL_BONUS, METEOR_CHANCE, METEOR_CHANCE_STEP,
  GOLD_CHANCE, HEART_CHANCE, MAX_LIVES,
} from './tuning.js';

/** A falling catchable: kind 'shard' | 'gold' | 'heart'. */
export function makeShard(rand, wave, y) {
  const roll = rand();
  let kind = 'shard';
  if (roll < GOLD_CHANCE) kind = 'gold';
  const speed = (BASE_FALL + WAVE_FALL_BONUS * (wave - 1)) * range(rand, 0.85, 1.2);
  return {
    kind,
    x: range(rand, 40, VIEW_W - 40),
    y: y === undefined ? -30 : y,
    vy: kind === 'gold' ? speed * 1.25 : speed,
    sway: range(rand, 0, Math.PI * 2),
    swayAmp: range(rand, 14, 34),
    swaySpeed: range(rand, 1.4, 2.4),
    spin: range(rand, 1.5, 3.2),
    angle: 0,
    r: kind === 'gold' ? GOLD_R : SHARD_R,
  };
}

/** A heart pickup: only offered while the ship is damaged. */
export function makeHeart(rand, wave) {
  const s = makeShard(rand, wave, -30);
  s.kind = 'heart';
  s.vy *= 0.9;
  s.r = SHARD_R;
  return s;
}

/** A falling rock: hitting the ship costs a life. */
export function makeMeteor(rand, wave, y) {
  const speed = (METEOR_FALL + METEOR_FALL_BONUS * (wave - 1)) * range(rand, 0.9, 1.15);
  return {
    kind: 'meteor',
    x: range(rand, 50, VIEW_W - 50),
    y: y === undefined ? -40 : y,
    vy: speed,
    sway: range(rand, 0, Math.PI * 2),
    swayAmp: range(rand, 4, 12),
    swaySpeed: range(rand, 0.6, 1.2),
    spin: range(rand, 1.0, 2.2) * (rand() < 0.5 ? -1 : 1),
    angle: range(rand, 0, Math.PI * 2),
    r: METEOR_R,
  };
}

/** One particle of a burst: position, velocity, life in seconds, color, size. */
export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  const v = speed * (0.35 + Math.random() * 0.65);
  return {
    x, y,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v - 30,
    life,
    maxLife: life,
    color,
    size,
  };
}

/** A burst of `n` particles around (x, y). */
export function burst(particles, x, y, color, n, speed) {
  for (let k = 0; k < n; k++) {
    particles.push(makeParticle(x, y, color, speed, 0.45 + Math.random() * 0.4, 2 + Math.random() * 3.5));
  }
}

/** A twinkling background star on one of three parallax layers. */
export function makeStar(rand, layer) {
  return {
    x: range(rand, 0, VIEW_W),
    y: range(rand, 0, 668),
    layer,
    r: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
    tw: range(rand, 0, Math.PI * 2),
    twSpeed: range(rand, 0.8, 2.2),
  };
}

/** Build the full starfield: 3 layers, denser at the back. */
export function makeStarfield(rand) {
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const n = layer === 0 ? 70 : layer === 1 ? 45 : 26;
    for (let k = 0; k < n; k++) stars.push(makeStar(rand, layer));
  }
  return stars;
}

/** The fall speed multiplier for a wave, shared by spawner and staging. */
export function waveSpeed(wave) {
  return 1 + 0.12 * (wave - 1);
}

/** Milliseconds between spawns at a wave. */
export function spawnIntervalMs(wave) {
  return Math.max(250, 620 - 34 * (wave - 1));
}

/** Pick the next falling thing for a wave: mostly shards, some meteors, rare hearts. */
export function nextSpawn(rand, wave, lives) {
  const meteorChance = Math.min(0.42, METEOR_CHANCE + METEOR_CHANCE_STEP * (wave - 1));
  if (rand() < meteorChance) return makeMeteor(rand, wave);
  if (lives < MAX_LIVES && rand() < HEART_CHANCE) return makeHeart(rand, wave);
  return makeShard(rand, wave);
}

/** A floating score label that rises and fades. */
export function makeFloater(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

/** Advance one falling body; returns false when it has left the play field. */
export function stepFall(body, dt) {
  body.y += body.vy * dt;
  body.angle += body.spin * dt;
  body.sway += body.swaySpeed * dt;
  return body.y < 760;
}

/** Advance particles and floaters; drops the dead. */
export function stepEffects(particles, floaters, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 46 * dt;
    f.life -= dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

/** The x position of a swaying body at its current sway phase. */
export function swayX(body) {
  return body.x + Math.sin(body.sway) * body.swayAmp;
}

/** Names for the spawn table, used by the outline and debugging. */
export const SPAWN_KINDS = ['shard', 'gold', 'heart', 'meteor'];

/** A random spawn x inside the walls, kept away from the edges. */
export function spawnX(rand) {
  return intIn(rand, 40, VIEW_W - 40);
}

/** A random kind label, for staged scenes. */
export function randomKind(rand) {
  return pick(rand, SPAWN_KINDS);
}
