import { describe, expect, it } from 'vitest';
import { CARDS, STARTER_DECK } from './content/cards';
import { MONSTERS } from './content/monsters';
import { OMENS } from './content/omens';
import { describeSite, SITES } from './content/sites';
import {
  aimTargets,
  attackMonster,
  castAt,
  drawCards,
  endTurn,
  harmPlayer,
  isActive,
  leavePlace,
  moveTo,
  newGame,
  pickHandCard,
  playCard,
  resolveChoice,
  startTurn,
  strikeRange,
  walk,
} from './engine';
import { distance, hexKey, hexesWithin, neighbors, type Hex } from './hex';
import { DIFFICULTY } from './content/difficulty';
import { generateMap } from './mapgen';
import { monsterCanEnter, monsterRouteDistances, playerCosts } from './pathing';
import { isNight, timeLabel } from './time';
import type { Difficulty, GameState } from './types';

const ORIGIN: Hex = { q: 0, r: 0 };
const START_GOLD = 3;
const START_HEALTH = 7;
const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

/** A game with no monsters or sites, so each test controls the board. */
function quietGame(seed = 7, difficulty: Difficulty = 'normal'): GameState {
  const s = newGame(seed, difficulty);
  s.monsters = [];
  s.sites = [];
  s.pending = null;
  return s;
}

function openNeighbour(s: GameState): Hex {
  const n = neighbors({ q: s.player.q, r: s.player.r })[0];
  s.tiles[hexKey(n)].terrain = 'meadow';
  return n;
}

describe('map generation', () => {
  it('is deterministic for a given seed', () => {
    const a = generateMap({ rng: 42 }, 5, 6);
    const b = generateMap({ rng: 42 }, 5, 6);
    expect(a).toEqual(b);
  });

  it('makes shrines and mills much rarer than other places', () => {
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 100; seed++) {
      for (const site of generateMap({ rng: seed }, 10, 0).sites) count[site.kind] = (count[site.kind] ?? 0) + 1;
    }
    const { shrine, mill, ...others } = count;
    expect(Object.keys(others)).toHaveLength(5);
    expect(Math.max(shrine, mill)).toBeLessThan(Math.min(...Object.values(others)) / 3);
  });

  it('has mostly weak enemies, and one next to many places but not to all', () => {
    const { monsters: count } = DIFFICULTY.normal;
    let [weak, places, guarded, inTheWay] = [0, 0, 0, 0];
    for (let seed = 1; seed <= 100; seed++) {
      const { sites, monsters } = generateMap({ rng: seed }, 10, count);
      expect(monsters).toHaveLength(count);
      expect(new Set(monsters.map((m) => hexKey(m))).size).toBe(count);
      weak += monsters.filter((m) => MONSTERS[m.kind].dmg === 1).length;
      for (const site of sites) {
        const near = monsters.filter((m) => distance(m, site) === 1);
        places += 1;
        if (near.length > 0) guarded += 1;
        if (near.some((m) => distance(m, ORIGIN) < distance(site, ORIGIN))) inTheWay += 1;
      }
    }
    expect(weak / (100 * count)).toBeGreaterThan(0.7);
    expect(guarded / places).toBeGreaterThan(0.6);
    expect(guarded / places).toBeLessThan(0.8);
    expect(inTheWay / places).toBeGreaterThan(0.25);
  });

  it('places the hamlet, sites, and monsters with the required spacing', () => {
    const map = generateMap({ rng: 99 }, 5, 6);
    expect(map.tiles[hexKey(ORIGIN)].terrain).toBe('hamlet');
    expect(Object.keys(map.tiles)).toHaveLength(hexesWithin(5).length);

    for (const site of map.sites) expect(distance(site, ORIGIN)).toBeGreaterThanOrEqual(2);
    for (const m of map.monsters) {
      expect(distance(m, ORIGIN)).toBeGreaterThanOrEqual(3);
      const terrain = map.tiles[hexKey(m)].terrain;
      expect(MONSTERS[m.kind].terrains).toContain(terrain);
      expect(map.sites.some((s) => s.q === m.q && s.r === m.r)).toBe(false);
    }
  });
});

describe('new game', () => {
  it('starts with a full hand and the starting stats', () => {
    const s = newGame(1, 'normal');
    expect(s.phase).toBe('playing');
    expect(s.hand).toHaveLength(4);
    expect([...s.hand, ...s.drawPile].sort()).toEqual(['berries', 'cloak', 'cloak', 'knife', 'knife', 'water', 'water']);
    expect(s.player).toMatchObject({ health: START_HEALTH, gold: START_GOLD, stamina: 3, might: 1, shield: 0 });
  });
});

describe('movement', () => {
  it('spends terrain cost to step onto a neighbouring hex', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    expect(moveTo(s, n)).toBeNull();
    expect(s.player.q).toBe(n.q);
    expect(s.player.r).toBe(n.r);
    expect(s.player.stamina).toBe(2);
  });

  it('keeps a visited place on the map', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.sites.push({ kind: 'shrine', q: n.q, r: n.r });
    expect(moveTo(s, n)).toBeNull();
    expect(s.pending?.kind).toBe('choice');
    expect(s.sites.some((site) => site.q === n.q && site.r === n.r)).toBe(true);
  });

  it('walks one tile at a time, around obstacles, and opens a place only where it ends', () => {
    const s = quietGame();
    for (const tile of Object.values(s.tiles)) if (tile.terrain !== 'hamlet') tile.terrain = 'meadow';
    s.tiles[hexKey({ q: 1, r: 0 })].terrain = 'water';
    s.tiles[hexKey({ q: 2, r: 0 })].terrain = 'woods';
    s.player.stamina = 5;
    const target = { q: 3, r: 0 };
    const cost = playerCosts(s).get(hexKey(target))!;
    for (const hex of hexesWithin(3)) s.sites.push({ kind: 'shrine', ...hex });
    const steps = walk(s, target);
    let last: Hex = ORIGIN;
    let step = steps.next();
    while (!step.done) {
      expect(distance(last, s.player)).toBe(1);
      expect(s.pending).toBeNull();
      last = { q: s.player.q, r: s.player.r };
      step = steps.next();
    }
    expect(step.value).toBeNull();
    expect(last).toEqual(target);
    expect(s.player.stamina).toBe(5 - cost);
    expect(s.pending?.kind).toBe('choice');
  });

  it('refuses a hex occupied by a monster', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'rat', q: n.q, r: n.r, hp: 2, boss: false });
    expect(playerCosts(s).has(hexKey(n))).toBe(false);
    expect(moveTo(s, n)).toBe('Too far or blocked.');
  });
});

describe('combat', () => {
  it('pays out gold when a monster is felled', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'bull', q: n.q, r: n.r, hp: 5, boss: false });
    s.player.might = 5;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.monsters).toHaveLength(0);
    expect(s.player.gold).toBe(START_GOLD + MONSTERS.bull.gold[0]);
  });

  it('rock can be crossed for 3 stamina, water not at all', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.tiles[hexKey(n)].terrain = 'rock';
    s.player.stamina = 2;
    expect(moveTo(s, n)).toBe('Too far or blocked.');
    s.player.stamina = 3;
    expect(moveTo(s, n)).toBeNull();
    expect(s.player.stamina).toBe(0);
    s.player.stamina = 9;
    const w = neighbors(n).find((h) => distance(h, ORIGIN) === 2)!;
    s.tiles[hexKey(w)].terrain = 'water';
    expect(moveTo(s, w)).toBe('Too far or blocked.');
  });

  it('strikes without spending stamina', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'bull', q: n.q, r: n.r, hp: 5, boss: false });
    s.player.might = 1;
    s.player.stamina = 0;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.player.stamina).toBe(0);
    expect(s.monsters[0].hp).toBe(4);
  });

  it('a strike at an enemy that survives uses up all attack, until a card or the next turn gives more', () => {
    const s = quietGame();
    s.bossArrivalTurn = 999;
    const [a, b] = neighbors({ q: s.player.q, r: s.player.r });
    s.monsters.push(
      { id: 'a', kind: 'bull', q: a.q, r: a.r, hp: 5, boss: false },
      { id: 'b', kind: 'bull', q: b.q, r: b.r, hp: 5, boss: false },
    );
    s.player.might = 2;
    expect(attackMonster(s, 'a')).toBeNull();
    expect(s.player.might).toBe(0);
    expect(attackMonster(s, 'b')).toBe('You have no attack left.');
    s.hand = ['knife'];
    expect(playCard(s, 0)).toBeNull();
    expect(attackMonster(s, 'b')).toBeNull();
    expect(s.player.might).toBe(0);
    expect(s.monsters.map((m) => m.hp)).toEqual([3, 4]);
    startTurn(s);
    expect(s.player.might).toBe(1);
  });

  it.each([
    // attack, throw bonus, enemy health -> attack left
    [1, 0, 1, 0],
    [3, 0, 1, 2],
    [3, 0, 2, 1],
    [3, 0, 3, 0],
    [3, 0, 7, 0],
    [2, 1, 2, 1],
    [2, 1, 3, 0],
    [2, 2, 1, 2],
  ])('attack %i with a throw bonus of %i against %i health leaves %i', (might, throwBonus, hp, left) => {
    const s = quietGame();
    s.monsters.push({ id: 'x', kind: 'bull', q: s.player.q + (throwBonus ? 2 : 1), r: s.player.r, hp, boss: false });
    Object.assign(s.player, { might, throwBonus, range: 2, health: 99 });
    expect(attackMonster(s, 'x')).toBeNull();
    expect([s.player.might, s.player.throwBonus]).toEqual([left, 0]);
    expect(s.monsters).toHaveLength(might + throwBonus >= hp ? 0 : 1);
  });

  it('a struck monster hits back at once: shield absorbs first, then health', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'bear', q: n.q, r: n.r, hp: 10, boss: false });
    s.player.shield = 3;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.player).toMatchObject({ shield: 1, health: START_HEALTH });

    s.turn += 1;
    s.player.might = 1;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.player.health).toBe(START_HEALTH - (MONSTERS.bear.dmg - 1));
  });

  it.each([true, false])('ending a turn next to a monster always costs its hit, struck before: %s', (struck) => {
    const s = quietGame();
    s.bossArrivalTurn = 999;
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'mole', q: n.q, r: n.r, hp: 99, boss: false });
    Object.assign(s.player, { health: 50, maxHealth: 99 });
    for (let turn = 1; turn <= 6; turn++) {
      s.player.might = 1;
      if (struck) expect(attackMonster(s, 'x')).toBeNull();
      endTurn(s);
      expect(s.blows).toEqual([{ name: 'Mole', lost: 1, blocked: 0 }]);
    }
  });

  it('a felled monster still lands its blow, which can lose the game', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'rat', q: n.q, r: n.r, hp: 1, boss: false });
    s.player.might = 1;
    s.player.health = MONSTERS.rat.dmg;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.monsters).toHaveLength(0);
    expect(s.phase).toBe('lost');
  });

  it('tells the hits taken at the end of a turn apart from the omen, and they add up', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = quietGame(seed);
      s.bossArrivalTurn = 999;
      const [a, b] = neighbors({ q: s.player.q, r: s.player.r });
      s.monsters.push(
        { id: 'a', kind: 'bear', q: a.q, r: a.r, hp: 9, boss: false },
        { id: 'b', kind: 'rat', q: b.q, r: b.r, hp: 9, boss: false },
      );
      Object.assign(s.player, { health: 20, maxHealth: 30, shield: 1 });
      endTurn(s);
      expect(s.blows).toEqual([{ name: 'Bear', lost: 1, blocked: 1 }, { name: 'Rat', lost: 1, blocked: 0 }]);
      const omen = /Take 1 harm/.test(s.omen!.text) ? -1 : /Heal 1/.test(s.omen!.text) ? 1 : 0;
      expect(s.player.health).toBe(20 - 2 + omen);
      s.monsters = [];
      endTurn(s);
      expect(s.blows).toEqual([]);
    }
  });

  it('health never shows less than 0', () => {
    const s = quietGame();
    harmPlayer(s, 9);
    expect(s.player.health).toBe(0);
  });

  it('a monster struck from beyond its reach does not hit back', () => {
    const s = quietGame();
    s.monsters.push({ id: 'x', kind: 'bear', q: s.player.q + 2, r: s.player.r, hp: 10, boss: false });
    s.player.range = 2;
    s.player.might = 1;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.player.health).toBe(START_HEALTH);
  });

  it('each monster can be struck once per turn', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.monsters.push({ id: 'x', kind: 'bull', q: n.q, r: n.r, hp: 10, boss: false });
    s.player.might = 2;
    expect(attackMonster(s, 'x')).toBeNull();
    s.player.might = 1;
    expect(attackMonster(s, 'x')).toBe('Already struck this turn.');
    expect(s.monsters[0].hp).toBe(8);
    s.turn += 1;
    s.player.might = 1;
    expect(attackMonster(s, 'x')).toBeNull();
    expect(s.monsters[0].hp).toBe(7);
  });
});

describe('day and night', () => {
  it('starts by day, and every night takes 1 attack and 2 stamina until the next day', () => {
    const s = quietGame();
    s.bossArrivalTurn = 999;
    s.player.baseMight = 3;
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      s.carry = [];
      startTurn(s);
      seen.push(`${timeLabel(s.turn)}: ${s.player.might} attack, ${s.player.stamina} stamina`);
      s.turn += 1;
    }
    expect(seen).toEqual(['day 1: 3 attack, 3 stamina', 'night 1: 2 attack, 1 stamina', 'day 2: 3 attack, 3 stamina', 'night 2: 2 attack, 1 stamina']);
  });

  it('the dark never brings attack below 0', () => {
    const s = quietGame();
    s.turn = 2;
    s.player.poisonTurns = 3;
    startTurn(s);
    expect(s.player.might).toBe(0);
  });

  it('omens fit the time of day, with the same effects by day and by night', () => {
    const effects = (time: 'day' | 'night') => OMENS.filter((o) => (o.when ?? time) === time).map((o) => JSON.stringify(o.effects)).sort();
    expect(effects('day')).toEqual(effects('night'));
    for (let seed = 1; seed <= 20; seed++) {
      const s = quietGame(seed);
      s.bossArrivalTurn = 999;
      for (let i = 0; i < 4 && s.phase === 'playing'; i++) {
        expect(endTurn(s)).toBeNull();
        const when = OMENS.find((o) => o.name === s.omen!.name)!.when;
        expect([undefined, isNight(s.turn) ? 'night' : 'day']).toContain(when);
      }
    }
  });
});

describe('monster specials', () => {
  it('poison saps 3, then 2, then 1 attack over three turns', () => {
    const s = quietGame();
    s.bossArrivalTurn = 999;
    s.player.baseMight = 5;
    s.player.poisonTurns = 3;
    const mights: number[] = [];
    for (let i = 0; i < 4; i++) {
      s.carry = [];
      startTurn(s);
      mights.push(s.player.might);
    }
    expect(mights).toEqual([2, 3, 4, 5]);
    expect(s.player.poisonTurns).toBe(0);
  });

  it('a frozen player cannot act this turn but may still end it', () => {
    const s = quietGame();
    s.bossArrivalTurn = 999;
    const n = openNeighbour(s);
    s.player.frozen = true;
    expect(moveTo(s, n)).toBe('You are turned to stone.');
    expect(endTurn(s)).toBeNull();
    expect(s.player.frozen).toBe(false);
  });

  it('only a shark may enter water', () => {
    const s = quietGame();
    const [water, land] = neighbors({ q: s.player.q, r: s.player.r });
    s.tiles[hexKey(water)].terrain = 'water';
    s.tiles[hexKey(land)].terrain = 'meadow';
    expect(monsterCanEnter(s, water, true)).toBe(true);
    expect(monsterCanEnter(s, water, false)).toBe(false);
    expect(monsterCanEnter(s, land, true)).toBe(false);
  });
});

describe('cards', () => {
  it('rejects playing an unplayable vow', () => {
    const s = quietGame();
    const vow = Object.keys(CARDS).find((id) => CARDS[id].unplayable)!;
    s.hand = [vow];
    expect(playCard(s, 0)).toBe(`${CARDS[vow].name} cannot be played.`);
    expect(s.hand).toEqual([vow]);
  });

  it('reshuffles the discard pile when the draw pile runs out', () => {
    const s = quietGame();
    s.drawPile = [];
    s.hand = [];
    s.discard = STARTER_DECK.slice(0, 2);
    drawCards(s, 2);
    expect(s.hand).toHaveLength(2);
    expect(s.discard).toHaveLength(0);
    expect(s.drawPile).toHaveLength(0);
  });
});

describe('harm and shield', () => {
  it('shield absorbs harm before health', () => {
    const s = quietGame();
    s.player.shield = 2;
    harmPlayer(s, 3);
    expect(s.player.shield).toBe(0);
    expect(s.player.health).toBe(START_HEALTH - 1);
  });
});

describe('choices', () => {
  it('blocks a gold-cost option the player cannot afford and keeps the choice open', () => {
    const s = quietGame();
    s.player.gold = 4;
    s.pending = {
      kind: 'choice',
      title: 'Test',
      text: 'Pick one.',
      options: [
        { label: 'Pay dearly', cost: 5, effects: [] },
        { label: 'Walk away', effects: [] },
      ],
    };
    expect(resolveChoice(s, 0)).toBe('You need 5 gold for that.');
    expect(s.pending).not.toBeNull();
    expect(resolveChoice(s, 1)).toBeNull();
    expect(s.pending).toBeNull();
  });

  it('the forge charges 5 gold for a blade improvement, then 1 more each time, at any forge', () => {
    const s = quietGame();
    const [a, b] = neighbors({ q: s.player.q, r: s.player.r });
    for (const h of [a, b]) {
      s.tiles[hexKey(h)].terrain = 'meadow';
      s.sites.push({ kind: 'forge', q: h.q, r: h.r });
    }
    s.player.gold = 17;
    for (const [forge, goldLeft] of [[a, 12], [b, 6]] as const) {
      expect(moveTo(s, forge)).toBeNull();
      expect(resolveChoice(s, 0)).toBeNull();
      expect(s.player.gold).toBe(goldLeft);
      leavePlace(s);
    }
    expect(s.player.baseMight).toBe(3);
    expect(moveTo(s, a)).toBeNull();
    expect(resolveChoice(s, 0)).toBe('You need 7 gold for that.');
  });

  it.each([
    { kind: 'forge', deed: 'bellows' },
    { kind: 'chapel', deed: 'Pray' },
  ])('$deed works once a week across every $kind, which can always be left', ({ kind, deed }) => {
    const s = quietGame();
    const [a, b] = neighbors({ q: s.player.q, r: s.player.r });
    for (const h of [a, b]) {
      s.tiles[hexKey(h)].terrain = 'meadow';
      s.sites.push({ kind, q: h.q, r: h.r });
    }
    /** Visits a place on the given turn and picks the deed if it is offered, otherwise walks on. */
    const visit = (place: Hex, turn: number): boolean => {
      s.turn = turn;
      s.player.stamina = 5;
      expect(moveTo(s, place)).toBeNull();
      const labels = s.pending?.kind === 'choice' ? s.pending.options.map((o) => o.label) : [];
      const at = labels.findIndex((l) => l.includes(deed));
      if (at >= 0) expect(resolveChoice(s, at)).toBeNull();
      expect(leavePlace(s)).toBeNull();
      return at >= 0;
    };
    expect([visit(a, 3), visit(b, 3), visit(a, 16), visit(b, 17), visit(a, 17)]).toEqual([true, false, false, true, false]);
    // Two uses in five visits, and the reward came only with them. The smith pays 1 to 3 each time.
    const { gold, baseMight, health } = s.player;
    expect({ baseMight, health }).toEqual(kind === 'forge' ? { baseMight: 1, health: START_HEALTH } : { baseMight: 3, health: START_HEALTH - 2 });
    expect(gold).toBeGreaterThanOrEqual(START_GOLD + (kind === 'forge' ? 2 : 0));
    expect(gold).toBeLessThanOrEqual(START_GOLD + (kind === 'forge' ? 6 : 0));
  });

  it.each(Object.values(CARDS).filter((c) => /baseMight|terrainCost/.test(JSON.stringify(c.effects))).map((c) => c.id))(
    'the permanent effect of %s can be used only once',
    (id) => {
      const s = quietGame();
      s.hand = [id];
      expect(playCard(s, 0)).toBeNull();
      expect([...s.hand, ...s.inPlay, ...s.drawPile, ...s.discard]).not.toContain(id);
    },
  );

  it('rolls the reward on every visit, and the window tells what will be paid', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.sites.push({ kind: 'bell', q: n.q, r: n.r });
    const paid = new Set<number>();
    for (let i = 0; i < 60; i++) {
      s.player.q = s.player.r = 0;
      s.player.stamina = 5;
      s.player.gold = 0;
      expect(moveTo(s, n)).toBeNull();
      const label = s.pending?.kind === 'choice' ? s.pending.options[0].label : '';
      expect(resolveChoice(s, 0)).toBeNull();
      expect(label).toContain(`${s.player.gold} gold`);
      paid.add(s.player.gold);
      leavePlace(s);
    }
    expect([...paid].sort()).toEqual([2, 3, 4, 5, 6]);
  });

  it.each(Object.keys(SITES))('the tooltip of the %s keeps the reward secret and changes nothing', (kind) => {
    const s = quietGame();
    const before = JSON.stringify(s);
    const { deeds } = describeSite(s, kind);
    expect(JSON.stringify(s)).toBe(before);
    // Only prices and lasting costs of water may show a number.
    for (const deed of deeds) expect(deed.replace(/\(\d+ gold\)|water costs \d+ stamina/g, '')).not.toMatch(/\d/);
  });

  it.each(Object.keys(SITES))('can leave the %s without anything happening', (kind) => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.sites.push({ kind, q: n.q, r: n.r });
    expect(moveTo(s, n)).toBeNull();
    const before = JSON.stringify({ ...s, pending: null, log: null });
    expect(leavePlace(s)).toBeNull();
    expect(s.pending).toBeNull();
    expect(JSON.stringify({ ...s, log: null })).toBe(before);
  });

  it('can back out of a trade and keep the card', () => {
    const s = quietGame();
    s.hand = [STARTER_DECK[0]];
    s.pending = { kind: 'pickHandCard', title: 'Trade', then: [{ kind: 'gold', n: 2 }] };
    expect(leavePlace(s)).toBeNull();
    expect(s.hand).toHaveLength(1);
    expect(s.player.gold).toBe(START_GOLD);
  });

  it('takes the picked hand card out of the deck for good before resolving the follow-up effects', () => {
    const s = quietGame();
    s.hand = [STARTER_DECK[0], STARTER_DECK[1]];
    s.pending = { kind: 'pickHandCard', title: 'Trade', then: [{ kind: 'gold', n: 2 }] };
    expect(pickHandCard(s, 0)).toBeNull();
    expect(s.hand).toHaveLength(1);
    expect(s.discard).toHaveLength(0);
    expect(s.player.gold).toBe(START_GOLD + 2);
  });
});

describe('weapons and fireball', () => {
  /** A bear with 10 health at each given tile. */
  const bears = (s: GameState, ...spots: [number, number][]) => {
    s.monsters = spots.map(([q, r], i) => ({ id: `b${i}`, kind: 'bear', q, r, hp: 10, boss: false }));
    return (i: number) => 10 - s.monsters.find((m) => m.id === `b${i}`)!.hp;
  };
  const armed = (...hand: string[]) => {
    const s = quietGame();
    s.player.might = 0;
    s.hand = hand;
    return s;
  };

  it('an axe deals 2 up close and 3 when thrown, and only a near enemy hits back', () => {
    const near = armed('axe', 'knife');
    const nearHurt = bears(near, [1, 0], [0, 2]);
    playCard(near, 0);
    expect(attackMonster(near, 'b0')).toBeNull();
    expect([nearHurt(0), near.player.health]).toEqual([2, START_HEALTH - MONSTERS.bear.dmg]);
    // The axe is used up, so its bonus does not pass to the knife.
    playCard(near, 0);
    expect(attackMonster(near, 'b1')).toBeNull();
    expect(nearHurt(1)).toBe(1);

    const far = armed('axe');
    const farHurt = bears(far, [2, 0]);
    expect(attackMonster(far, 'b0')).not.toBeNull();
    playCard(far, 0);
    expect(attackMonster(far, 'b0')).toBeNull();
    expect([farHurt(0), far.player.health]).toEqual([3, START_HEALTH]);
  });

  it('arrows strike over one tile, and two of them reach no farther', () => {
    const s = armed('arrow', 'arrow');
    const hurt = bears(s, [2, 0], [3, 0]);
    playCard(s, 0);
    playCard(s, 0);
    expect(attackMonster(s, 'b1')).toBe('Out of range.');
    expect(attackMonster(s, 'b0')).toBeNull();
    expect(hurt(0)).toBe(2);
  });

  it('a fireball burns its target for 2 and enemies around it for 1, and nobody hits back', () => {
    const s = armed('fireball');
    const hurt = bears(s, [2, 0], [1, 0], [3, 0], [-1, 0]);
    expect(playCard(s, 0)).toBeNull();
    expect(s.hand).toEqual(['fireball']);
    expect(castAt(s, { q: 3, r: 0 })).toBe('Pick a highlighted tile.');
    expect(castAt(s, { q: 2, r: 0 })).toBeNull();
    expect([0, 1, 2, 3].map(hurt)).toEqual([2, 1, 1, 0]);
    expect(s.player.health).toBe(START_HEALTH);
    expect([s.hand, s.inPlay, s.pending]).toEqual([[], ['fireball'], null]);
  });

  it('a fireball can fell several enemies, be called off, and is refused with nobody near', () => {
    const s = armed('fireball');
    expect(playCard(s, 0)).toBe('No enemy is close enough.');
    bears(s, [2, 0], [1, 0]);
    for (const m of s.monsters) m.hp = 1;
    playCard(s, 0);
    expect(leavePlace(s)).toBeNull();
    expect([s.hand, s.pending]).toEqual([['fireball'], null]);
    playCard(s, 0);
    castAt(s, { q: 2, r: 0 });
    expect(s.monsters).toEqual([]);
  });

  it('the iron shield costs 2 stamina and is refused without it', () => {
    const s = armed('iron-shield');
    s.player.stamina = 1;
    expect(playCard(s, 0)).toBe('You need 2 stamina for that.');
    expect([s.hand, s.player.shield]).toEqual([['iron-shield'], 0]);
    s.player.stamina = 2;
    expect(playCard(s, 0)).toBeNull();
    expect([s.player.stamina, s.player.shield]).toEqual([0, 3]);
  });

  it('the peddler is gone after one visit, even if nothing was bought; other places stay', () => {
    for (const [kind, left] of [['peddler', 0], ['forge', 1]] as const) {
      const s = quietGame();
      const n = openNeighbour(s);
      s.sites = [{ kind, q: n.q, r: n.r }];
      expect(moveTo(s, n)).toBeNull();
      expect(s.pending).toMatchObject({ kind: 'choice' });
      expect(leavePlace(s)).toBeNull();
      expect(s.sites).toHaveLength(left);
    }
  });

  it('searching the mill always tells what came of it, unless it ends the game', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const s = quietGame(seed);
      const n = openNeighbour(s);
      s.sites = [{ kind: 'mill', q: n.q, r: n.r }];
      moveTo(s, n);
      const { gold, health } = s.player;
      expect(resolveChoice(s, 0)).toBeNull();
      const news = s.pending;
      if (news?.kind !== 'news') throw new Error('no news');
      const found = s.player.gold - gold;
      expect(news.text).toContain(found > 0 ? `${found} gold` : '1 harm');
      expect(s.player.health).toBe(found > 0 ? health : health - 1);
      seen.add(found > 0 ? 'found' : 'nothing');
      expect(leavePlace(s)).toBeNull();
      expect(s.pending).toBeNull();
    }
    expect(seen.size).toBe(2);

    for (let seed = 1; seed <= 30; seed++) {
      const s = quietGame(seed);
      const n = openNeighbour(s);
      s.sites = [{ kind: 'mill', q: n.q, r: n.r }];
      moveTo(s, n);
      s.player.health = 1;
      resolveChoice(s, 0);
      if (s.phase === 'lost') expect(s.pending).toBeNull();
    }
  });

  it.each([
    ['peddler', 'Buy a gear', 'discard'],
    ['peddler', 'Buy a mount', 'discard'],
    ['bell', 'Ring', 'discard'],
    ['hermit', 'Trade', 'hand'],
  ] as const)('%s shows the card that came from "%s"', (kind, label, to) => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.player.gold = 9;
    s.sites = [{ kind, q: n.q, r: n.r }];
    moveTo(s, n);
    if (s.pending?.kind !== 'choice') throw new Error('no choice');
    resolveChoice(s, s.pending.options.findIndex((o) => o.label.startsWith(label)));
    if (kind === 'hermit') expect(pickHandCard(s, 0)).toBeNull();
    const shown = s.pending as GameState['pending'];
    if (shown?.kind !== 'gained') throw new Error('no card shown');
    expect(shown.to).toBe(to);
    expect(s[to].at(-1)).toBe(shown.cardId);
    expect(leavePlace(s)).toBeNull();
    expect(s.pending).toBeNull();
    expect(s[to].at(-1)).toBe(shown.cardId);
  });

  it('the hermit turns away a hero without cards, and trades again once there is one', () => {
    const s = quietGame();
    const n = openNeighbour(s);
    s.sites = [{ kind: 'hermit', q: n.q, r: n.r }];
    s.hand = [];
    moveTo(s, n);
    expect(s.pending).toMatchObject({ kind: 'choice', options: [] });
    expect(s.pending).toHaveProperty('text', expect.stringContaining('nothing to trade'));
    expect(leavePlace(s)).toBeNull();
    s.hand = ['knife'];
    expect(SITES.hermit.build(s, (min) => min).options).toHaveLength(1);
  });

  it('every deed at every place ends by telling what came of it, with the true amounts', () => {
    for (const kind of Object.keys(SITES))
      for (const start of [2, START_HEALTH])
        for (let i = 0; i < SITES[kind].build(quietGame(), (min) => min).options.length; i++) {
          const s = quietGame();
          const n = openNeighbour(s);
          Object.assign(s.player, { gold: 9, health: start });
          s.sites = [{ kind, q: n.q, r: n.r }];
          moveTo(s, n);
          expect(resolveChoice(s, i)).toBeNull();
          const shown = s.pending;
          if (shown?.kind === 'gained' || shown?.kind === 'pickHandCard') continue;
          if (shown?.kind !== 'news') throw new Error(`${kind} ${i} ends in silence`);
          const gain = s.player.health - start;
          if (gain > 0) expect(shown.text).toContain(`You heal ${gain}.`);
          if (shown.text.includes('You heal')) expect(gain).toBeGreaterThan(0);
          if (s.player.shield > 0) expect(shown.text).toContain(`${s.player.shield} shield`);
          if (s.player.gold > 9) expect(shown.text).toContain(`${s.player.gold - 9} gold`);
        }
  });

  it('every card has its picture', () => {
    const files = Object.keys(import.meta.glob('/public/art/cards/*.webp'));
    const missing = Object.values(CARDS).filter((c) => !files.includes(`/public/art/cards/${c.id}.webp`));
    expect(missing.map((c) => c.id)).toEqual([]);
  });
});

describe('active monsters', () => {
  it('are those that chase the player, have them in reach, or are the boss', () => {
    const s = quietGame();
    const at = (q: number, extra: object = {}) => ({ id: `m${q}`, kind: 'bear', q, r: 0, hp: 5, boss: false, ...extra });
    expect(isActive(s, at(1))).toBe(true);
    expect(isActive(s, at(2))).toBe(false);
    expect(isActive(s, at(2, { pursuit: 'player' }))).toBe(true);
    // Too far away: it gives up when the turn ends.
    expect(isActive(s, at(3, { pursuit: 'player' }))).toBe(false);
    expect(isActive(s, at(10, { kind: 'ashen-colossus', boss: true }))).toBe(true);
  });
});

describe('chasing', () => {
  function openMeadowGame(): GameState {
    const s = quietGame();
    for (const tile of Object.values(s.tiles)) if (tile.terrain !== 'hamlet') tile.terrain = 'meadow';
    s.player.q = -8;
    s.player.r = 0;
    return s;
  }

  it('a monster the player has not stepped next to does not chase', () => {
    const s = openMeadowGame();
    s.monsters.push({ id: 'rat', kind: 'rat', q: -6, r: 0, hp: 2, boss: false });
    expect(endTurn(s)).toBeNull();
    expect(s.monsters.find((m) => m.id === 'rat')!.q).toBe(-6);
  });

  it('stepping next to a monster makes it pursue the player', () => {
    const s = openMeadowGame();
    s.monsters.push({ id: 'rat', kind: 'rat', q: -6, r: 0, hp: 2, boss: false });
    expect(moveTo(s, { q: -7, r: 0 })).toBeNull();
    expect(s.monsters.find((m) => m.id === 'rat')!.pursuit).toBe('player');
  });

  it('a pursuing monster follows within 2 tiles and stops once the player gets further away', () => {
    const s = openMeadowGame();
    s.monsters.push({ id: 'near', kind: 'rat', q: -6, r: 0, hp: 2, boss: false, pursuit: 'player' });
    s.monsters.push({ id: 'far', kind: 'rat', q: -5, r: 0, hp: 2, boss: false, pursuit: 'player' });
    expect(endTurn(s)).toBeNull();
    expect(distance(s.monsters.find((m) => m.id === 'near')!, s.player)).toBe(1);
    const far = s.monsters.find((m) => m.id === 'far')!;
    expect(far.pursuit).toBeUndefined();
    expect(far.q).toBe(-5);
  });
});

describe('boss and outcomes', () => {
  it('arrives on its turn and winning by felling it ends the game', () => {
    const s = quietGame();
    s.bossArrivalTurn = s.turn + 1;
    expect(endTurn(s)).toBeNull();
    expect(s.bossSpawned).toBe(true);

    const boss = s.monsters.find((m) => m.boss)!;
    boss.q = s.player.q + 1;
    boss.r = s.player.r;
    boss.hp = 1;
    s.player.might = 1;
    expect(attackMonster(s, boss.id)).toBeNull();
    expect(s.phase).toBe('won');
  });

  it('sidesteps around a blocker without backing away from the hamlet', () => {
    const s = quietGame();
    for (const tile of Object.values(s.tiles)) if (tile.terrain !== 'hamlet') tile.terrain = 'meadow';
    s.bossSpawned = true;
    s.player.q = -8;
    s.player.r = 0;
    s.monsters.push(
      { id: 'boss', kind: 'ashen-colossus', q: 2, r: 0, hp: 10, boss: true },
      { id: 'rat', kind: 'rat', q: 1, r: 0, hp: 2, boss: false },
    );
    expect(endTurn(s)).toBeNull();
    const boss = s.monsters.find((m) => m.boss)!;
    expect(distance(boss, ORIGIN)).toBe(2);
    expect(hexKey(boss)).not.toBe(hexKey({ q: 2, r: 0 }));
  });

  it('loses when the hearth goes cold', () => {
    const s = quietGame();
    s.player.q = -3;
    s.player.r = 0;
    s.hearth = 1;
    s.monsters.push({ id: 'x', kind: 'bear', q: 1, r: 0, hp: 4, boss: false });
    expect(endTurn(s)).toBeNull();
    expect(s.phase).toBe('lost');
    expect(s.hearth).toBe(0);
  });
});

/** Resolves any pending choice with the first affordable option. Returns false if the game is stuck. */
function resolvePending(s: GameState): boolean {
  while (s.pending) {
    const p = s.pending;
    if (p.kind === 'aim') {
      const target = Object.values(s.tiles).find((t) => aimTargets(s).has(hexKey(t)));
      if (!target || castAt(s, target) !== null) return false;
      continue;
    }
    if (p.kind === 'pickHandCard') {
      if (pickHandCard(s, 0) !== null) return false;
      continue;
    }
    if (p.kind === 'news' || p.kind === 'gained') {
      if (leavePlace(s) !== null) return false;
      continue;
    }
    const idx = p.options.findIndex((o) => (o.cost ?? 0) <= s.player.gold);
    if ((idx < 0 ? leavePlace(s) : resolveChoice(s, idx)) !== null) return false;
  }
  return true;
}

function playAllCards(s: GameState): void {
  let played = true;
  while (played && s.phase === 'playing' && !s.pending) {
    played = false;
    for (let i = 0; i < s.hand.length; i++) {
      if (playCard(s, i) === null) {
        played = true;
        break;
      }
    }
  }
}

function attackInRange(s: GameState): void {
  for (const m of [...s.monsters]) {
    if (s.phase !== 'playing' || s.pending) return;
    if (s.player.might > 0 && distance(m, s.player) <= strikeRange(s)) {
      attackMonster(s, m.id);
    }
  }
}

/** Moves to the reachable hex with the shortest land route to the nearest monster it can get next to, or to the nearest monster on the map when none are in reach. */
function advance(s: GameState): void {
  const costs = playerCosts(s);
  const reachable = s.monsters.filter((m) => neighbors(m).some((n) => costs.has(hexKey(n)) || distance(n, s.player) === 0));
  const pool = reachable.length > 0 ? reachable : s.monsters;
  const target = pool.length > 0
    ? pool.reduce((best, m) => (distance(m, s.player) < distance(best, s.player) ? m : best))
    : ORIGIN;
  const route = monsterRouteDistances(s, target, false);
  const routeTo = (h: Hex): number => route.get(hexKey(h)) ?? Infinity;
  const here = routeTo(s.player);
  let best: { hex: Hex; d: number } | null = null;
  for (const tile of Object.values(s.tiles)) {
    if (!costs.has(hexKey(tile))) continue;
    const d = routeTo(tile);
    if (d < here && (best === null || d < best.d)) best = { hex: tile, d };
  }
  if (best) moveTo(s, best.hex);
}

/** A simple bot that plays every card it can, fights in range, walks toward threats, and ends turns. */
function playOut(seed: number, difficulty: Difficulty): { phase: GameState['phase']; turn: number; stuck: string | null } {
  const s = newGame(seed, difficulty);
  const maxTurns = 300;
  while (s.phase === 'playing' && s.turn <= maxTurns) {
    if (!resolvePending(s)) return { phase: s.phase, turn: s.turn, stuck: `unresolvable choice on turn ${s.turn}` };
    playAllCards(s);
    attackInRange(s);
    if (s.phase === 'playing' && !s.pending) advance(s);
    if (!resolvePending(s)) return { phase: s.phase, turn: s.turn, stuck: `choice after move on turn ${s.turn}` };
    attackInRange(s);
    if (s.phase !== 'playing') break;
    const err = endTurn(s);
    if (err !== null) return { phase: s.phase, turn: s.turn, stuck: err };
  }
  return {
    phase: s.phase,
    turn: s.turn,
    stuck: s.phase === 'playing'
      ? `still playing at turn ${s.turn}: ${s.monsters.map((m) => `${m.kind}@${m.q},${m.r} hp${m.hp} on ${s.tiles[hexKey(m)].terrain}`).join(', ')}`
      : null,
  };
}

describe('random play', () => {
  it('every simple playthrough ends without a stuck choice or runaway game', () => {
    const problems: string[] = [];
    for (const difficulty of DIFFICULTIES) {
      for (let seed = 1; seed <= 30; seed++) {
        const result = playOut(seed, difficulty);
        if (result.stuck) problems.push(`${difficulty} seed ${seed}: ${result.stuck}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
