// rng.js — a small seeded generator so staged scenes and replays stay identical.

/** mulberry32: a fast seeded PRNG returning [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A uniform float in [min, max). */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** A uniform integer in [min, max]. */
export function intIn(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** One element of `items`, uniformly. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
