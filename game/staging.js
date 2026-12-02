// staging.js — deterministic scenes for screenshots, built with the game's own makers.
//
// ?shot=1  wave 1, mid-action, combo x2
// ?shot=2  wave 3, combo x5, a gold star dropping in
// ?shot=3  one life left, a meteor about to land on the ship
// ?shot=4  the game-over panel with a final score
// Every scene is the game's own state; the normal loop keeps running from it.

import { makeShard, makeMeteor, makeHeart } from './entities.js';
import { mulberry32 } from './rng.js';
import { SHIP_Y, SHIP_W } from './tuning.js';

function place(body, x, y) {
  body.x = x;
  body.y = y;
  body.swayAmp = 0;
  return body;
}

export function stageShot(s, n) {
  const rand = mulberry32(0x9e3779b9 + n * 7919);
  s.falls = [];
  s.particles = [];
  s.floaters = [];
  s.banner = '';
  s.bannerT = 0;
  s.shake = 0;
  if (n === 1) {
    s.phase = 'play';
    s.score = 120;
    s.lives = 3;
    s.wave = 1;
    s.combo = 6;
    s.multiplier = 2;
    s.bestCombo = 2;
    s.catchesInWave = 6;
    s.shipX = 640;
    s.falls.push(place(makeShard(rand, 1), 560, 210));
    s.falls.push(place(makeShard(rand, 1), 700, 330));
    s.falls.push(place(makeShard(rand, 1), 430, 420));
    s.falls.push(place(makeShard(rand, 1), 830, 150));
    s.falls.push(place(makeShard(rand, 1), 250, 260));
    s.falls.push(place(makeMeteor(rand, 1), 940, 300));
    s.falls.push(place(makeShard(rand, 1), 1060, 470));
  } else if (n === 2) {
    s.phase = 'play';
    s.score = 1450;
    s.lives = 3;
    s.wave = 3;
    s.combo = 22;
    s.multiplier = 5;
    s.bestCombo = 5;
    s.catchesInWave = 2;
    s.shipX = 620;
    const gold = makeShard(rand, 3);
    gold.kind = 'gold';
    s.falls.push(place(gold, 620, 470));
    s.falls.push(place(makeShard(rand, 3), 500, 240));
    s.falls.push(place(makeShard(rand, 3), 760, 330));
    s.falls.push(place(makeShard(rand, 3), 350, 180));
    s.falls.push(place(makeShard(rand, 3), 900, 210));
    s.falls.push(place(makeMeteor(rand, 3), 250, 380));
    s.falls.push(place(makeMeteor(rand, 3), 1040, 300));
  } else if (n === 3) {
    s.phase = 'play';
    s.score = 860;
    s.lives = 1;
    s.wave = 2;
    s.combo = 0;
    s.multiplier = 1;
    s.bestCombo = 3;
    s.catchesInWave = 9;
    s.shipX = 640;
    s.falls.push(place(makeMeteor(rand, 2), 652, 480));
    s.falls.push(place(makeShard(rand, 2), 600, 610));
    s.falls.push(place(makeShard(rand, 2), 420, 300));
    s.falls.push(place(makeShard(rand, 2), 900, 200));
    s.falls.push(place(makeHeart(rand, 2), 1080, 260));
  } else {
    s.phase = 'over';
    s.score = 1320;
    s.lives = 0;
    s.wave = 4;
    s.combo = 0;
    s.multiplier = 1;
    s.bestCombo = 4;
    s.isNewBest = true;
    s.shipX = 640;
    s.falls.push(place(makeShard(rand, 4), 420, 300));
    s.falls.push(place(makeShard(rand, 4), 860, 220));
    s.falls.push(place(makeMeteor(rand, 4), 1040, 380));
  }
  s.catchesToWave = 20 - s.catchesInWave;
  s.shipTilt = 0;
  s.invulnUntil = 0;
  void SHIP_Y;
  void SHIP_W;
}
