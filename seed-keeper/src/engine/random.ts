/**
 * Small seeded random number generator (mulberry32), so the village is laid out
 * the same way on every visit instead of shuffling trees and rocks each load.
 */
export function createRandom(seed: number) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    range: (a: number, b: number) => a + next() * (b - a),
    pick: <T,>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
  }
}

/** The village's fixed layout seed. Change it to get a different (but still stable) arrangement. */
export const worldRandom = createRandom(2_47)
