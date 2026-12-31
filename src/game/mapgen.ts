import { BASE_COST, TERRAIN_VARIANTS, TERRAIN_WEIGHTS } from './content/terrain';
import { SITES } from './content/sites';
import { MONSTERS } from './content/monsters';
import { distance, hexKey, hexesWithin, neighbors, type Hex } from './hex';
import { nextFloat, pick, pickWeighted, randInt, shuffle, type RngHolder } from './rng';
import type { Monster, Site, Terrain, Tile } from './types';

const ORIGIN: Hex = { q: 0, r: 0 };
const SITE_COUNT = 25;
const MIN_SITE_DISTANCE = 2;
const MIN_MONSTER_DISTANCE = 3;
/** Share of places with a monster posted next to them. Others can still have one near by chance. */
const GUARD_CHANCE = 0.4;
/** Monsters that hit for 1 are this many times likelier than stronger ones on the same ground. */
const LOW_RANK_WEIGHT = 3;
const isLowRank = (kind: string) => MONSTERS[kind].dmg === 1;

export interface GeneratedMap {
  tiles: Record<string, Tile>;
  sites: Site[];
  monsters: Monster[];
}

/**
 * Builds the hamlet's surroundings: the hamlet sits at the origin, the first ring is always
 * meadow, and the rest is random terrain smoothed so regions form clusters.
 */
export function generateMap(h: RngHolder, radius: number, monsterCount: number): GeneratedMap {
  const hexes = hexesWithin(radius);
  let terrain = new Map<string, Terrain>();
  for (const hex of hexes) {
    const d = distance(hex, ORIGIN);
    terrain.set(hexKey(hex), d === 0 ? 'hamlet' : d === 1 ? 'meadow' : pickWeighted(h, TERRAIN_WEIGHTS));
  }

  for (let pass = 0; pass < 2; pass++) {
    const next = new Map(terrain);
    for (const hex of hexes) {
      if (distance(hex, ORIGIN) <= 1 || nextFloat(h) >= 0.5) continue;
      const around = neighbors(hex)
        .map((n) => terrain.get(hexKey(n)))
        .filter((t): t is Terrain => t !== undefined && t !== 'hamlet');
      if (around.length > 0) next.set(hexKey(hex), pick(h, around));
    }
    terrain = next;
  }

  const tiles: Record<string, Tile> = {};
  for (const hex of hexes) {
    const key = hexKey(hex);
    tiles[key] = { q: hex.q, r: hex.r, terrain: terrain.get(key)!, variant: randInt(h, TERRAIN_VARIANTS) };
  }

  const walkable = (hex: Hex) => Number.isFinite(BASE_COST[tiles[hexKey(hex)].terrain]);
  const siteKinds = Object.entries(SITES).map(([kind, def]) => [kind, def.weight] as const);
  const siteSpots = shuffle(
    h,
    hexes.filter((hex) => distance(hex, ORIGIN) >= MIN_SITE_DISTANCE && walkable(hex) && tiles[hexKey(hex)].terrain !== 'hamlet'),
  ).slice(0, SITE_COUNT);
  const sites: Site[] = siteSpots.map((hex) => {
    const kind = pickWeighted(h, siteKinds);
    return { kind, q: hex.q, r: hex.r };
  });

  const siteKeys = new Set(sites.map((s) => hexKey(s)));
  const monsterKinds = Object.keys(MONSTERS).filter((k) => !MONSTERS[k].boss);
  const monsters: Monster[] = [];
  const taken = new Set(siteKeys);
  /** Puts a monster that lives on such ground there, unless the tile is taken, too close to the hamlet, or no monster's home. */
  const settle = (hex: Hex): boolean => {
    const tile = tiles[hexKey(hex)];
    if (!tile || taken.has(hexKey(hex)) || distance(hex, ORIGIN) < MIN_MONSTER_DISTANCE) return false;
    const options = monsterKinds.filter((k) => MONSTERS[k].terrains.includes(tile.terrain));
    if (options.length === 0) return false;
    const kind = pickWeighted(h, options.map((k) => [k, isLowRank(k) ? LOW_RANK_WEIGHT : 1] as const));
    monsters.push({ id: `m${monsters.length + 1}`, kind, q: hex.q, r: hex.r, hp: MONSTERS[kind].hp, boss: false });
    taken.add(hexKey(hex));
    return true;
  };

  // Guards first: next to a place, on the way there from the hamlet or beside it, never behind it.
  for (const site of sites) {
    if (monsters.length >= monsterCount) break;
    if (nextFloat(h) >= GUARD_CHANCE) continue;
    shuffle(h, neighbors(site).filter((n) => distance(n, ORIGIN) <= distance(site, ORIGIN))).some(settle);
  }
  // The rest roam anywhere.
  for (const hex of shuffle(h, [...hexes])) {
    if (monsters.length >= monsterCount) break;
    settle(hex);
  }

  return { tiles, sites, monsters };
}
