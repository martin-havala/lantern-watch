import type { Terrain } from '../types';

/** Stamina cost to enter a tile. Infinity means impassable. */
export const BASE_COST: Record<Terrain, number> = {
  hamlet: 1,
  meadow: 1,
  woods: 2,
  hills: 2,
  marsh: 3,
  water: Infinity,
  rock: 3,
};

/** Number of art variants per terrain type; each tile picks one at random. */
export const TERRAIN_VARIANTS = 4;

/** Relative frequency of random terrain before smoothing. */
export const TERRAIN_WEIGHTS: ReadonlyArray<readonly [Terrain, number]> = [
  ['meadow', 40],
  ['woods', 25],
  ['hills', 15],
  ['marsh', 10],
  ['water', 6],
  ['rock', 4],
];
