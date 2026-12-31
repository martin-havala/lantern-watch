/** Anything carrying a 32-bit RNG state. GameState satisfies this. */
export interface RngHolder {
  rng: number;
}

/** Mulberry32 step; advances `h.rng` and returns a float in [0, 1). */
export function nextFloat(h: RngHolder): number {
  h.rng = (h.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(h.rng ^ (h.rng >>> 15), 1 | h.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(h: RngHolder, n: number): number {
  return Math.floor(nextFloat(h) * n);
}

export function pick<T>(h: RngHolder, items: readonly T[]): T {
  return items[randInt(h, items.length)];
}

/** Fisher–Yates shuffle, in place. */
export function shuffle<T>(h: RngHolder, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randInt(h, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Picks one item, each as likely as its weight relative to the others. */
export function pickWeighted<T>(h: RngHolder, items: ReadonlyArray<readonly [T, number]>): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let roll = nextFloat(h) * total;
  for (const [item, weight] of items) {
    roll -= weight;
    if (roll < 0) return item;
  }
  return items[items.length - 1][0];
}

/** Picks `n` distinct items (or fewer if the pool is smaller). */
export function pickDistinct<T>(h: RngHolder, items: readonly T[], n: number): T[] {
  return shuffle(h, [...items]).slice(0, n);
}
