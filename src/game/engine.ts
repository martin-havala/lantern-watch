import { CARDS, STARTER_DECK } from './content/cards';
import { DIFFICULTY } from './content/difficulty';
import { MONSTERS } from './content/monsters';
import { OMENS } from './content/omens';
import { SITES } from './content/sites';
import { BASE_COST } from './content/terrain';
import { distance, hexKey, hexesWithin, neighbors, type Hex } from './hex';
import { generateMap } from './mapgen';
import { monsterCanEnter, monsterRouteDistances, playerCosts, playerRoute, stepCost } from './pathing';
import { nextFloat, pick, pickWeighted, randInt, shuffle } from './rng';
import { isNight, NIGHT_MIGHT_LOSS, NIGHT_STAMINA_LOSS, timeLabel } from './time';
import type { Blow, CardType, Difficulty, Effect, GameState, Monster, MonsterDef } from './types';

export const RADIUS = 10;
const ORIGIN: Hex = { q: 0, r: 0 };
const BASE_STAMINA = 3;
const HAND_SIZE = 4;
/** How many times likelier a common card is than a rare one. */
const RARITY = 5;
const MAX_LOG = 60;
const BOSS_KIND = 'ashen-colossus';
/** Attack lost on each turn of poison, in order. The poison lasts as many turns as this list has entries. */
const POISON_STRENGTH = [3, 2, 1];
/** Heading over a card the player just got. */
const GAINED_TITLE: Partial<Record<CardType, string>> = { recruit: 'A recruit joins you', vow: 'A burden follows you' };
/** Number of outcomes for a charming satyr's damage reduction: 1 + randInt(2) gives 1 or 2. */
const CHARM_REDUCTION = 2;
/** A monster that has noticed you follows only while you stay within this many tiles. */
const CHASE_RANGE = 2;

export function newGame(seed: number, difficulty: Difficulty): GameState {
  const settings = DIFFICULTY[difficulty];
  const s: GameState = {
    rng: seed >>> 0,
    difficulty,
    radius: RADIUS,
    tiles: {},
    sites: [],
    monsters: [],
    bossArrivalTurn: settings.bossTurn,
    bossSpawned: false,
    nextId: 1,
    turn: 1,
    phase: 'playing',
    player: { q: 0, r: 0, health: 7, maxHealth: 7, gold: 3, baseMight: 1, tempers: 0, readyTurn: { bellows: 1, prayer: 1 }, stamina: 0, might: 0, shield: 0, range: 1, canThrow: false, throwBonus: 0, poisonTurns: 0, frozen: false },
    hearth: settings.hearth,
    hearthMax: settings.hearth,
    drawPile: [],
    hand: [],
    discard: [],
    inPlay: [],
    carry: [],
    omen: null,
    overrides: {},
    pending: null,
    blows: [],
    log: [],
  };

  const map = generateMap(s, RADIUS, settings.monsters);
  s.tiles = map.tiles;
  s.sites = map.sites;
  s.monsters = map.monsters;
  s.nextId = map.monsters.length + 1;
  s.drawPile = shuffle(s, [...STARTER_DECK]);

  log(s, 'A watch begins over the hamlet. Hold out until the Ashen Colossus is felled.');
  startTurn(s);
  return s;
}

/** Returns an error message, or null when the action was applied. */
export function playCard(s: GameState, handIndex: number): string | null {
  const err = actionBlocker(s) ?? stoneBlocker(s);
  if (err) return err;
  const id = s.hand[handIndex];
  if (id === undefined) return 'No such card.';
  const def = CARDS[id];
  if (def.unplayable) return `${def.name} cannot be played.`;

  const effort = def.effects.reduce((sum, e) => (e.kind === 'stamina' ? sum - e.n : sum), 0);
  if (effort > s.player.stamina) return `You need ${effort} stamina for that.`;

  const blast = def.effects.find((e) => e.kind === 'blast');
  if (blast) {
    if (aimTargets(s).size === 0) return 'No enemy is close enough.';
    s.pending = { kind: 'aim', title: def.name, handIndex, n: blast.n, splash: blast.splash };
    return null;
  }
  spendCard(s, handIndex);
  return null;
}

/** Tiles a blast can be aimed at: up to one tile between them and the player, with an enemy on them or next to them. */
export function aimTargets(s: GameState): Set<string> {
  const tiles = Object.values(s.tiles).filter((t) => {
    const gap = distance(t, s.player);
    return gap > 0 && gap <= 2 && s.monsters.some((m) => distance(m, t) <= 1);
  });
  return new Set(tiles.map((t) => hexKey(t)));
}

/** Sends the waiting blast to a tile. It burns enemies only, and they do not hit back. */
export function castAt(s: GameState, target: Hex): string | null {
  const p = s.pending;
  if (!p || p.kind !== 'aim') return 'Nothing to aim.';
  if (!aimTargets(s).has(hexKey(target))) return 'Pick a highlighted tile.';

  s.pending = null;
  spendCard(s, p.handIndex);
  for (const m of [...s.monsters]) {
    const gap = distance(m, target);
    if (gap > 1) continue;
    const dmg = gap === 0 ? p.n : p.splash;
    m.hp -= dmg;
    log(s, `${p.title} burns ${MONSTERS[m.kind].name} for ${dmg}.`);
    if (m.hp <= 0) fell(s, m);
  }
  checkOutcome(s);
  return null;
}

function spendCard(s: GameState, handIndex: number): void {
  const [id] = s.hand.splice(handIndex, 1);
  const def = CARDS[id];
  log(s, `Played ${def.name}.`);
  applyEffects(s, def.effects);
  if (def.trash) log(s, `${def.name} is trashed.`);
  else s.inPlay.push(id);
  checkOutcome(s);
}

/** Resolves a pending "trade a card" effect: the chosen hand card leaves the deck for good. */
export function pickHandCard(s: GameState, handIndex: number): string | null {
  const p = s.pending;
  if (!p || p.kind !== 'pickHandCard') return 'Nothing to pick.';
  const id = s.hand[handIndex];
  if (id === undefined) return 'No such card.';

  s.hand.splice(handIndex, 1);
  log(s, `Gave away ${CARDS[id].name}.`);
  s.pending = null;
  applyEffects(s, p.then);
  checkOutcome(s);
  return null;
}

/** Walks away from a place, from a trade begun there, or from aiming a card, without doing anything. Also closes news and the view of a new card. */
export function leavePlace(s: GameState): string | null {
  if (!s.pending) return 'Nothing to leave.';
  if (s.pending.kind === 'choice' || s.pending.kind === 'pickHandCard') log(s, 'You walk on.');
  s.pending = null;
  return null;
}

export function resolveChoice(s: GameState, optionIndex: number): string | null {
  const p = s.pending;
  if (!p || p.kind !== 'choice') return 'Nothing to choose.';
  const option = p.options[optionIndex];
  if (!option) return 'No such option.';
  const cost = option.cost ?? 0;
  if (s.player.gold < cost) return `You need ${cost} gold for that.`;

  s.player.gold -= cost;
  s.pending = null;
  log(s, `Chose: ${option.label}.`);
  applyEffects(s, option.effects);
  checkOutcome(s);
  return null;
}

/** Moves the player along the cheapest path in one go. */
export function moveTo(s: GameState, target: Hex): string | null {
  const steps = walk(s, target);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** Same move, pausing after every tile so it can be shown. Stamina is paid tile by tile; places and monsters react only where the walk ends. */
export function* walk(s: GameState, target: Hex): Generator<void, string | null> {
  const err = actionBlocker(s) ?? stoneBlocker(s);
  if (err) return err;
  if (target.q === s.player.q && target.r === s.player.r) return 'You are already there.';
  const costs = playerCosts(s);
  if (!costs.has(hexKey(target))) return 'Too far or blocked.';

  for (const hex of playerRoute(s, costs, target)) {
    s.player.stamina -= stepCost(s, s.tiles[hexKey(hex)].terrain);
    s.player.q = hex.q;
    s.player.r = hex.r;
    yield;
  }
  for (const m of s.monsters) if (distance(m, target) <= 1) m.pursuit = 'player';
  const siteIndex = s.sites.findIndex((site) => site.q === target.q && site.r === target.r);
  if (siteIndex >= 0) arriveAtSite(s, siteIndex);
  return null;
}

/**
 * Fights a monster within range: the player deals damage equal to might, plus the bonus of a thrown weapon over a distance, and the monster hits back if the player is within its reach.
 * Blows land together, so even a felled monster hits back, except the boss, whose fall ends the game.
 * A strike uses up as much might as the monster has health, the player's own might included; the rest is left for another monster. Attacks cost no stamina; each monster can be struck once per turn.
 */
export function attackMonster(s: GameState, monsterId: string): string | null {
  const err = actionBlocker(s) ?? stoneBlocker(s);
  if (err) return err;
  const m = s.monsters.find((x) => x.id === monsterId);
  if (!m) return 'No such monster.';
  if (s.player.might <= 0) return 'You have no attack left.';
  const gap = distance(s.player, m);
  if (gap > strikeRange(s)) return 'Out of range.';
  if (m.struckTurn === s.turn) return 'Already struck this turn.';

  const def = MONSTERS[m.kind];
  const dmg = s.player.might + (gap > 1 ? s.player.throwBonus : 0);
  // The bonus of a throw is spent first, and never turns into might.
  s.player.might = Math.min(s.player.might, Math.max(0, dmg - m.hp));
  s.player.throwBonus = 0;
  m.struckTurn = s.turn;
  m.hp -= dmg;
  log(s, `Struck ${def.name} for ${dmg}.`);
  const felled = m.hp <= 0;
  if (distance(m, s.player) <= def.reach && !(felled && m.boss)) {
    strikePlayer(s, m, def);
  }

  if (felled) fell(s, m);
  checkOutcome(s);
  return null;
}

/** How many tiles away the player can strike this turn. */
export function strikeRange(s: GameState): number {
  return s.player.range + (s.player.canThrow ? 1 : 0);
}

/** Removes a defeated monster and pays for it. Felling the boss wins the game. */
function fell(s: GameState, m: Monster): void {
  const def = MONSTERS[m.kind];
  s.monsters = s.monsters.filter((x) => x.id !== m.id);
  const gold = rollGold(s, def.gold);
  s.player.gold += gold;
  log(s, `${def.name} falls.${gold > 0 ? ` +${gold} gold.` : ''}`);
  if (m.boss) {
    s.phase = 'won';
    log(s, 'The Ashen Colossus is felled. The hamlet is saved.');
  }
}

/** Ends the player's turn: discards, monsters act, a new omen is drawn, and the next turn begins. */
export function endTurn(s: GameState): string | null {
  const err = actionBlocker(s);
  if (err) return err;

  s.discard.push(...s.hand, ...s.inPlay);
  s.hand = [];
  s.inPlay = [];

  // A freeze lasts for exactly one player turn; only a freeze from this round's monster phase carries forward.
  s.player.frozen = false;
  monstersAct(s);
  if (s.phase !== 'playing') return null;

  const time = isNight(s.turn + 1) ? 'night' : 'day';
  const omen = pick(s, OMENS.filter((o) => (o.when ?? time) === time));
  s.omen = { name: omen.name, text: omen.text };
  s.carry = omen.effects;

  s.turn += 1;
  startTurn(s);
  return null;
}

/** Stamina, might, range, and shield reset each turn, lower at night; poison and the omen apply, a hand is drawn, and the boss may arrive. */
export function startTurn(s: GameState): void {
  const p = s.player;
  const dark = isNight(s.turn);
  p.stamina = BASE_STAMINA - (dark ? NIGHT_STAMINA_LOSS : 0);
  p.might = Math.max(0, p.baseMight - (dark ? NIGHT_MIGHT_LOSS : 0));
  p.range = 1;
  p.canThrow = false;
  p.throwBonus = 0;
  p.shield = 0;
  log(s, `It is ${timeLabel(s.turn)}.`);

  if (p.poisonTurns > 0) {
    const penalty = POISON_STRENGTH[POISON_STRENGTH.length - p.poisonTurns];
    p.might = Math.max(0, p.might - penalty);
    p.poisonTurns -= 1;
    log(s, `Poison saps ${penalty} attack.`);
  }

  if (!s.bossSpawned && s.turn >= s.bossArrivalTurn) spawnBoss(s);

  const carried = s.carry;
  s.carry = [];
  applyEffects(s, carried);
  drawCards(s, HAND_SIZE);
  checkOutcome(s);
}

export function drawCards(s: GameState, n: number): void {
  for (let i = 0; i < n; i++) {
    if (s.drawPile.length === 0) {
      if (s.discard.length === 0) return;
      s.drawPile = shuffle(s, s.discard);
      s.discard = [];
    }
    s.hand.push(s.drawPile.pop()!);
  }
}

export function applyEffects(s: GameState, effects: Effect[]): void {
  for (const e of effects) applyEffect(s, e);
}

/** Returns how much the shield took and how much health was lost. */
export function harmPlayer(s: GameState, n: number): Omit<Blow, 'name'> {
  const p = s.player;
  const absorbed = Math.min(p.shield, n);
  p.shield -= absorbed;
  const dmg = n - absorbed;
  if (dmg > 0) {
    p.health = Math.max(0, p.health - dmg);
    log(s, `You take ${dmg} damage.`);
  }
  return { lost: dmg, blocked: absorbed };
}

/** Finds the monster standing on a hex, if any. */
export function monsterAt(s: GameState, h: Hex): Monster | undefined {
  return s.monsters.find((m) => m.q === h.q && m.r === h.r);
}

/** Returns an error if the player cannot act right now. */
export function actionBlocker(s: GameState): string | null {
  if (s.phase !== 'playing') return 'The game is over.';
  if (s.pending) return 'Resolve the pending choice first.';
  return null;
}

/** A hydra's freeze leaves the player unable to act this turn (ending it is still allowed). */
function stoneBlocker(s: GameState): string | null {
  return s.player.frozen ? 'You are turned to stone.' : null;
}

function rollGold(s: GameState, [min, max]: [number, number]): number {
  return min + randInt(s, max - min + 1);
}

function applyEffect(s: GameState, e: Effect): void {
  const p = s.player;
  switch (e.kind) {
    case 'stamina':
      p.stamina += e.n;
      break;
    case 'might':
      p.might += e.n;
      break;
    case 'shield':
      p.shield += e.n;
      break;
    case 'range':
      p.range += e.n;
      break;
    case 'throw':
      p.canThrow = true;
      p.throwBonus += e.bonus;
      break;
    case 'blast':
      // Lands where the player aims it, in castAt.
      break;
    case 'heal':
      p.health = Math.min(p.maxHealth, p.health + e.n);
      log(s, `You heal ${e.n}.`);
      break;
    case 'harm':
      harmPlayer(s, e.n);
      break;
    case 'draw':
      drawCards(s, e.n);
      break;
    case 'gold':
      p.gold += e.n;
      break;
    case 'baseMight':
      p.baseMight += e.n;
      p.might += e.n;
      break;
    case 'temper':
      p.tempers += 1;
      break;
    case 'rest':
      p.readyTurn[e.deed] = s.turn + e.turns;
      break;
    case 'mightPerRecruit':
      p.might += e.n * s.inPlay.filter((id) => CARDS[id].type === 'recruit').length;
      break;
    case 'mightPerPlayed':
      p.might += e.n * s.inPlay.length;
      break;
    case 'terrainCost':
      s.overrides[e.terrain] = e.cost;
      break;
    case 'gainCard':
      addCard(s, e.cardId, e.to);
      break;
    case 'gainRandom': {
      const pool = Object.keys(CARDS).filter((id) => CARDS[id].type === e.pool);
      addCard(s, pickWeighted(s, pool.map((id) => [id, CARDS[id].rare ? 1 : RARITY] as const)), e.to);
      break;
    }
    case 'tradeCard':
      if (s.hand.length > 0) s.pending = { kind: 'pickHandCard', title: 'Trade a card', then: e.then };
      break;
    case 'tell':
      s.pending = { kind: 'news', title: e.title, text: e.text };
      break;
    case 'chance':
      applyEffects(s, nextFloat(s) < e.p ? e.then : (e.otherwise ?? []));
      break;
  }
}

function addCard(s: GameState, cardId: string, to: 'discard' | 'hand'): void {
  if (to === 'hand') s.hand.push(cardId);
  else s.discard.push(cardId);
  log(s, `Gained ${CARDS[cardId].name}.`);
  s.pending = { kind: 'gained', title: GAINED_TITLE[CARDS[cardId].type] ?? 'A new card', cardId, to };
}

function arriveAtSite(s: GameState, index: number): void {
  const def = SITES[s.sites[index].kind];
  const spec = def.build(s, (min, max) => min + randInt(s, max - min + 1));
  log(s, `You reach the ${def.name}.`);
  s.pending = { kind: 'choice', ...spec };
  if (def.once) s.sites.splice(index, 1);
}

/** Whether a monster will strike or advance when this turn ends: it is chasing the player, has them in reach, or is the boss on its way to the hamlet. */
export function isActive(s: GameState, m: Monster): boolean {
  const gap = distance(m, s.player);
  return m.boss || gap <= MONSTERS[m.kind].reach || (m.pursuit !== undefined && gap <= CHASE_RANGE);
}

function monstersAct(s: GameState): void {
  s.blows = [];
  for (const m of [...s.monsters]) {
    if (s.phase !== 'playing') return;
    const def = MONSTERS[m.kind];
    const player = { q: s.player.q, r: s.player.r };

    if (distance(m, player) <= def.reach) {
      s.blows.push(strikePlayer(s, m, def));
      checkOutcome(s);
      continue;
    }
    if (distance(m, ORIGIN) <= def.reach) {
      s.hearth = Math.max(0, s.hearth - def.dmg);
      log(s, `${def.name} hits the hearth for ${def.dmg}.`);
      checkOutcome(s);
      continue;
    }

    if (m.pursuit && distance(m, player) > CHASE_RANGE) m.pursuit = undefined;
    const target = def.boss ? ORIGIN : m.pursuit ? player : null;
    if (target) stepToward(s, m, target, def.aquatic ?? false);
  }
}

/** A monster's blow on the player, including any special it carries. */
function strikePlayer(s: GameState, m: Monster, def: MonsterDef): Blow {
  let dmg = def.dmg;
  const special = def.special;
  const triggers = special !== undefined && nextFloat(s) < special.chance;

  if (triggers && special.kind === 'charm') {
    dmg = Math.max(0, dmg - (1 + randInt(s, CHARM_REDUCTION)));
    log(s, `${def.name} charms you, softening the blow.`);
  }
  log(s, `${def.name} strikes you for ${dmg}.`);
  const blow = { name: def.name, ...harmPlayer(s, dmg) };

  if (triggers && special.kind === 'poison') {
    s.player.poisonTurns = POISON_STRENGTH.length;
    log(s, 'You are poisoned.');
  }
  if (triggers && special.kind === 'freeze') {
    s.player.frozen = true;
    log(s, 'You are turned to stone.');
  }
  return blow;
}

/** Steps one tile along the shortest passable route toward the target, if that gets strictly closer. Ties are broken by the RNG. */
function stepToward(s: GameState, m: Monster, target: Hex, aquatic: boolean): void {
  const route = monsterRouteDistances(s, target, aquatic);
  const here = route.get(hexKey(m)) ?? Infinity;
  let best: Hex[] = [];
  let bestDist = here;
  for (const n of neighbors(m)) {
    if (!monsterCanEnter(s, n, aquatic)) continue;
    const d = route.get(hexKey(n)) ?? Infinity;
    if (d < bestDist) {
      best = [n];
      bestDist = d;
    } else if (d === bestDist && best.length > 0) {
      best.push(n);
    }
  }
  if (best.length === 0) {
    // Blocked: sidestep to a free hex that is no farther from the target, so the monster never backs away.
    for (const n of neighbors(m)) {
      if (monsterCanEnter(s, n, aquatic) && route.get(hexKey(n)) === here) best.push(n);
    }
  }
  if (best.length === 0) return;
  const next = pick(s, best);
  m.q = next.q;
  m.r = next.r;
}

function spawnBoss(s: GameState): void {
  s.bossSpawned = true;
  const player = { q: s.player.q, r: s.player.r };
  const free = (h: Hex) => {
    const tile = s.tiles[hexKey(h)];
    return tile !== undefined && Number.isFinite(BASE_COST[tile.terrain]) && tile.terrain !== 'hamlet' && monsterCanEnter(s, h);
  };
  const edge = hexesWithin(s.radius).filter((h) => distance(h, ORIGIN) === s.radius && free(h));
  const spots = edge.length > 0 ? edge : hexesWithin(s.radius).filter((h) => distance(h, player) >= 2 && free(h));
  const spot = pick(s, spots);
  s.monsters.push({
    id: `m${s.nextId}`,
    kind: BOSS_KIND,
    q: spot.q,
    r: spot.r,
    hp: DIFFICULTY[s.difficulty].bossHp,
    boss: true,
  });
  s.nextId += 1;
  log(s, 'An Ashen Colossus rises at the edge of the map!');
}

function checkOutcome(s: GameState): void {
  if (s.phase !== 'playing') return;
  if (s.player.health <= 0) {
    s.phase = 'lost';
    log(s, 'You fall. The hamlet is undefended.');
  } else if (s.hearth <= 0) {
    s.phase = 'lost';
    log(s, 'The hearth has gone cold.');
  }
  // The end of the game is the only news then.
  if (s.phase !== 'playing') s.pending = null;
}

function log(s: GameState, msg: string): void {
  s.log.push(msg);
  if (s.log.length > MAX_LOG) s.log.splice(0, s.log.length - MAX_LOG);
}
