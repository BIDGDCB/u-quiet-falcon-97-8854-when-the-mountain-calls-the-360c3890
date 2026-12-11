// Seeded RNG (xorshift32): one seed always builds the same pass, quest and clue.
export function createRandom(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
