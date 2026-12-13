// Seeded randomness: every battle rolls from one stream, so a seed
// always replays the same hits, misses and enemy choices.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function rollPercent(rng) {
  return Math.floor(rng() * 100) + 1;
}

export function pickFrom(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
