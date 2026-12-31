import { BASE_COST } from './content/terrain';
import { distance, hexKey, neighbors, type Hex } from './hex';
import type { GameState, Terrain } from './types';

export function stepCost(s: GameState, terrain: Terrain): number {
  return s.overrides[terrain] ?? BASE_COST[terrain];
}

/** Stamina cost of every hex the player can reach this turn (start hex costs 0). */
export function playerCosts(s: GameState): Map<string, number> {
  const budget = s.player.stamina;
  const start = { q: s.player.q, r: s.player.r };
  const blocked = new Set(s.monsters.map((m) => hexKey(m)));
  const costs = new Map<string, number>([[hexKey(start), 0]]);
  const open: Hex[] = [start];

  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      if (costs.get(hexKey(open[i]))! < costs.get(hexKey(open[best]))!) best = i;
    }
    const cur = open.splice(best, 1)[0];
    const curCost = costs.get(hexKey(cur))!;

    for (const n of neighbors(cur)) {
      const key = hexKey(n);
      const tile = s.tiles[key];
      if (!tile || blocked.has(key)) continue;
      const step = stepCost(s, tile.terrain);
      if (!Number.isFinite(step)) continue;
      const total = curCost + step;
      if (total > budget) continue;
      if (total < (costs.get(key) ?? Infinity)) {
        costs.set(key, total);
        open.push(n);
      }
    }
  }
  return costs;
}

/** Hexes the player enters on the cheapest way to `target`, in order and ending with it. `costs` comes from playerCosts and must include the target. */
export function playerRoute(s: GameState, costs: Map<string, number>, target: Hex): Hex[] {
  const route: Hex[] = [];
  let cur = target;
  while (distance(cur, s.player) > 0) {
    route.unshift(cur);
    const before = costs.get(hexKey(cur))! - stepCost(s, s.tiles[hexKey(cur)].terrain);
    cur = neighbors(cur).find((n) => costs.get(hexKey(n)) === before)!;
  }
  return route;
}

/** Whether a monster's movement rules allow it on this hex's terrain at all, ignoring occupants. */
function monsterTerrainOk(s: GameState, h: Hex, aquatic: boolean): boolean {
  const tile = s.tiles[hexKey(h)];
  if (!tile || tile.terrain === 'hamlet') return false;
  return aquatic ? tile.terrain === 'water' : Number.isFinite(BASE_COST[tile.terrain]);
}

/** Monsters ignore stamina overrides. Land monsters avoid impassable terrain; aquatic ones move only on water. */
export function monsterCanEnter(s: GameState, h: Hex, aquatic = false): boolean {
  if (!monsterTerrainOk(s, h, aquatic)) return false;
  if (distance(h, { q: s.player.q, r: s.player.r }) === 0) return false;
  return !s.monsters.some((m) => m.q === h.q && m.r === h.r);
}

/** Route length in steps from every hex back to `target`, through terrain a monster of this kind may cross. Ignores occupants. */
export function monsterRouteDistances(s: GameState, target: Hex, aquatic: boolean): Map<string, number> {
  const dist = new Map<string, number>([[hexKey(target), 0]]);
  const queue: Hex[] = [target];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    const d = dist.get(hexKey(cur))!;
    for (const n of neighbors(cur)) {
      const key = hexKey(n);
      if (dist.has(key) || !monsterTerrainOk(s, n, aquatic)) continue;
      dist.set(key, d + 1);
      queue.push(n);
    }
  }
  return dist;
}
