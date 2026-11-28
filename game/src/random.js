// A tiny seeded random generator (mulberry32) so a screenshot scene staged
// from one seed always plays out the same way, while a real run just seeds
// it from the clock.

/** Make a `() => [0, 1)` generator from a 32-bit seed. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from a generator. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Pick one entry of an array from a generator. */
export function randomPick(random, entries) {
  return entries[Math.floor(random() * entries.length)];
}
