export type Terrain = 'hamlet' | 'meadow' | 'woods' | 'hills' | 'marsh' | 'water' | 'rock';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type CardType = 'recruit' | 'gear' | 'provision' | 'charm' | 'vow' | 'hex' | 'mount';

/** Place options that can be used only once a week. */
export type WeeklyDeed = 'bellows' | 'prayer';

export type Effect =
  /** A card with a negative amount can only be played while the player has that much stamina. */
  | { kind: 'stamina'; n: number }
  | { kind: 'might'; n: number }
  | { kind: 'shield'; n: number }
  | { kind: 'range'; n: number }
  /** Lets the player strike over one tile this turn. The next such strike deals `bonus` extra. Does not add up to a longer reach. */
  | { kind: 'throw'; bonus: number }
  /** Aimed by the player: damage to one tile, and `splash` to every enemy next to it. */
  | { kind: 'blast'; n: number; splash: number }
  | { kind: 'heal'; n: number }
  | { kind: 'harm'; n: number }
  | { kind: 'draw'; n: number }
  | { kind: 'gold'; n: number }
  | { kind: 'baseMight'; n: number }
  /** Counts one blade improvement, which raises the forge's next price. */
  | { kind: 'temper' }
  /** Closes a weekly deed at every place that offers it for this many turns. */
  | { kind: 'rest'; deed: WeeklyDeed; turns: number }
  | { kind: 'mightPerRecruit'; n: number }
  | { kind: 'mightPerPlayed'; n: number }
  | { kind: 'terrainCost'; terrain: Terrain; cost: number }
  | { kind: 'gainCard'; cardId: string; to: 'discard' | 'hand' }
  | { kind: 'gainRandom'; pool: CardType; to: 'discard' | 'hand' }
  /** The player gives up a hand card for good, then gets the rest. */
  | { kind: 'tradeCard'; then: Effect[] }
  /** Opens a window that tells how something turned out. */
  | { kind: 'tell'; title: string; text: string }
  | { kind: 'chance'; p: number; then: Effect[]; otherwise?: Effect[] };

export interface CardDef {
  id: string;
  name: string;
  type: CardType;
  text: string;
  effects: Effect[];
  /** Turns up less often than the other cards of its type. */
  rare?: boolean;
  /** Leaves the deck for good once played. Every card with a permanent effect needs it. */
  trash?: boolean;
  unplayable?: boolean;
}

export interface Tile {
  q: number;
  r: number;
  terrain: Terrain;
  /** Index of the terrain art variant, from 0 to TERRAIN_VARIANTS - 1. */
  variant: number;
}

/** Something that can happen when this monster strikes the player. `chance` is the per-strike probability. */
export type MonsterSpecial =
  | { kind: 'poison'; chance: number }
  | { kind: 'charm'; chance: number }
  | { kind: 'freeze'; chance: number };

export interface MonsterDef {
  name: string;
  terrains: Terrain[];
  hp: number;
  dmg: number;
  /** Inclusive range of gold dropped when the monster falls. */
  gold: [number, number];
  reach: number;
  /** Moves only across water tiles. */
  aquatic?: boolean;
  special?: MonsterSpecial;
  boss?: boolean;
}

/** One hit a monster landed on the player: health lost, and how much of it the shield took. */
export interface Blow {
  name: string;
  lost: number;
  blocked: number;
}

export interface Monster {
  id: string;
  kind: string;
  q: number;
  r: number;
  hp: number;
  boss: boolean;
  /** Set when the player steps next to this monster; it follows them while they stay within chase range, then stops. */
  pursuit?: 'player';
  struckTurn?: number;
}

export interface ChoiceOption {
  label: string;
  /** Wording for the map tooltip, needed when the label gives away the size of the reward. */
  hint?: string;
  cost?: number;
  effects: Effect[];
}

export type Pending =
  | { kind: 'choice'; title: string; text: string; options: ChoiceOption[] }
  | { kind: 'pickHandCard'; title: string; then: Effect[] }
  /** A card the player just got, shown until it is closed. It is already in the deck. */
  | { kind: 'gained'; title: string; cardId: string; to: 'discard' | 'hand' }
  /** News to read and close. */
  | { kind: 'news'; title: string; text: string }
  /** A blast card waiting for its target. It stays in the hand until then. */
  | { kind: 'aim'; title: string; handIndex: number; n: number; splash: number };

export interface ChoiceSpec {
  title: string;
  text: string;
  options: ChoiceOption[];
}

export interface SiteDef {
  name: string;
  /** Relative frequency on the map. */
  weight: number;
  /** Gone from the map after a single visit, whether or not anything was chosen. */
  once?: boolean;
  /** roll(min, max) sets the size of a reward, both ends included. */
  build: (s: GameState, roll: (min: number, max: number) => number) => ChoiceSpec;
}

export interface Site {
  kind: string;
  q: number;
  r: number;
}

export interface OmenDef {
  name: string;
  /** Comes only by day or only by night. Without it, at any time. */
  when?: 'day' | 'night';
  text: string;
  effects: Effect[];
}

export interface Player {
  q: number;
  r: number;
  health: number;
  maxHealth: number;
  gold: number;
  baseMight: number;
  /** Blade improvements bought at forges so far. */
  tempers: number;
  /** First turn on which each weekly deed can be done again. */
  readyTurn: Record<WeeklyDeed, number>;
  stamina: number;
  might: number;
  shield: number;
  range: number;
  /** Set by the throw effect until the turn ends. */
  canThrow: boolean;
  throwBonus: number;
  /** Turns of poison left. Attack is reduced 3, then 2, then 1 across them. */
  poisonTurns: number;
  /** True while the player is turned to stone and cannot act this turn. */
  frozen: boolean;
}

export interface GameState {
  rng: number;
  difficulty: Difficulty;
  radius: number;
  tiles: Record<string, Tile>;
  sites: Site[];
  monsters: Monster[];
  bossArrivalTurn: number;
  bossSpawned: boolean;
  nextId: number;
  turn: number;
  phase: 'playing' | 'won' | 'lost';
  player: Player;
  hearth: number;
  hearthMax: number;
  drawPile: string[];
  hand: string[];
  discard: string[];
  inPlay: string[];
  carry: Effect[];
  omen: { name: string; text: string } | null;
  overrides: Partial<Record<Terrain, number>>;
  pending: Pending | null;
  /** Hits the player took when the last turn ended, so they can be told apart from the omen that follows. */
  blows: Blow[];
  log: string[];
}
