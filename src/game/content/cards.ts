import type { CardDef } from '../types';

export const CARDS: Record<string, CardDef> = {
  // Starter cards
  knife: {
    id: 'knife', name: 'Knife', type: 'gear',
    text: 'Gain 1 attack this turn.',
    effects: [{ kind: 'might', n: 1 }],
  },
  berries: {
    id: 'berries', name: 'Berries', type: 'provision',
    text: 'Heal 1 health.',
    effects: [{ kind: 'heal', n: 1 }],
  },
  water: {
    id: 'water', name: 'Bottle of Water', type: 'provision',
    text: 'Gain 1 stamina this turn.',
    effects: [{ kind: 'stamina', n: 1 }],
  },
  cloak: {
    id: 'cloak', name: 'Cloak', type: 'gear',
    text: 'Gain 1 shield this turn. Shield absorbs damage before health.',
    effects: [{ kind: 'shield', n: 1 }],
  },

  // Recruits
  ferryman: {
    id: 'ferryman', name: 'Ferryman', type: 'recruit',
    text: 'Water costs 2 stamina to enter for the rest of the run. Draw 1. Trash after use.',
    effects: [{ kind: 'terrainCost', terrain: 'water', cost: 2 }, { kind: 'draw', n: 1 }],
    trash: true,
  },
  scout: {
    id: 'scout', name: 'Scout', type: 'recruit',
    text: 'Strike 1 tile farther this turn. Draw 1.',
    effects: [{ kind: 'range', n: 1 }, { kind: 'draw', n: 1 }],
  },
  'militia-sergeant': {
    id: 'militia-sergeant', name: 'Militia Sergeant', type: 'recruit',
    text: 'Gain 1 attack and 1 shield this turn.',
    effects: [{ kind: 'might', n: 1 }, { kind: 'shield', n: 1 }],
  },
  bowyer: {
    id: 'bowyer', name: 'Bowyer', type: 'recruit',
    text: 'Gain 2 attack this turn.',
    effects: [{ kind: 'might', n: 2 }],
  },
  mercenary: {
    id: 'mercenary', name: 'Mercenary', type: 'recruit',
    text: 'Gain 1 permanent attack. Take 1 harm. Trash after use.',
    effects: [{ kind: 'baseMight', n: 1 }, { kind: 'harm', n: 1 }],
    trash: true,
  },

  // Gear
  'wooden-shield': {
    id: 'wooden-shield', name: 'Wooden Shield', type: 'gear',
    text: 'Gain 2 shield this turn.',
    effects: [{ kind: 'shield', n: 2 }],
  },
  'iron-shield': {
    id: 'iron-shield', name: 'Iron Shield', type: 'gear',
    text: 'Gain 3 shield this turn. Costs 2 stamina.',
    effects: [{ kind: 'shield', n: 3 }, { kind: 'stamina', n: -2 }],
  },
  sword: {
    id: 'sword', name: 'Sword', type: 'gear',
    text: 'Gain 2 attack this turn.',
    effects: [{ kind: 'might', n: 2 }],
  },
  'double-sword': {
    id: 'double-sword', name: 'Double Sword', type: 'gear',
    text: 'Gain 3 attack this turn. Take 1 harm.',
    effects: [{ kind: 'might', n: 3 }, { kind: 'harm', n: 1 }],
  },
  axe: {
    id: 'axe', name: 'Axe', type: 'gear',
    text: 'Gain 2 attack this turn, or 3 when thrown over 1 tile.',
    effects: [{ kind: 'might', n: 2 }, { kind: 'throw', bonus: 1 }],
  },
  arrow: {
    id: 'arrow', name: 'Arrow', type: 'gear',
    text: 'Gain 1 attack this turn. You can strike over 1 tile.',
    effects: [{ kind: 'might', n: 1 }, { kind: 'throw', bonus: 0 }],
  },
  'battle-standard': {
    id: 'battle-standard', name: 'Battle Standard', type: 'gear',
    text: 'Gain 1 attack for each recruit in play this turn.',
    effects: [{ kind: 'mightPerRecruit', n: 1 }],
  },
  whetstone: {
    id: 'whetstone', name: 'Whetstone', type: 'gear',
    text: 'Gain 1 attack for each other card played this turn.',
    effects: [{ kind: 'mightPerPlayed', n: 1 }],
  },

  // Provisions
  soup: {
    id: 'soup', name: 'Soup', type: 'provision',
    text: 'Heal 2 health.',
    effects: [{ kind: 'heal', n: 2 }],
  },
  hardtack: {
    id: 'hardtack', name: 'Hardtack', type: 'provision',
    text: 'Heal 1 health. Draw 1.',
    effects: [{ kind: 'heal', n: 1 }, { kind: 'draw', n: 1 }],
  },
  'herb-poultice': {
    id: 'herb-poultice', name: 'Herb Poultice', type: 'provision',
    text: 'Heal 3 health. Trash after use.',
    effects: [{ kind: 'heal', n: 3 }],
    trash: true,
  },

  // Charms
  'lucky-coin': {
    id: 'lucky-coin', name: 'Lucky Coin', type: 'charm',
    text: 'Flip it: a 50% chance to gain 3 gold.',
    effects: [{ kind: 'chance', p: 0.5, then: [{ kind: 'gold', n: 3 }] }],
  },
  'bright-lantern': {
    id: 'bright-lantern', name: 'Bright Lantern', type: 'charm',
    text: 'Draw 2. Gain 1 stamina this turn.',
    effects: [{ kind: 'draw', n: 2 }, { kind: 'stamina', n: 1 }],
  },
  'saints-token': {
    id: 'saints-token', name: "Saint's Token", type: 'charm',
    text: 'Heal 2 health. Trash after use.',
    effects: [{ kind: 'heal', n: 2 }],
    trash: true,
  },
  'gamblers-dice': {
    id: 'gamblers-dice', name: "Gambler's Dice", type: 'charm',
    text: '50% chance: gain 2 attack this turn. If not, take 1 harm.',
    effects: [{ kind: 'chance', p: 0.5, then: [{ kind: 'might', n: 2 }], otherwise: [{ kind: 'harm', n: 1 }] }],
  },

  // Vows (curses): cannot be played, they only clog the hand
  'oath-of-ash': {
    id: 'oath-of-ash', name: 'Oath of Ash', type: 'vow',
    text: 'Cannot be played.',
    effects: [],
    unplayable: true,
  },
  'ember-debt': {
    id: 'ember-debt', name: 'Ember Debt', type: 'vow',
    text: 'Cannot be played.',
    effects: [],
    unplayable: true,
  },

  // Hexes
  fireball: {
    id: 'fireball', name: 'Fireball', type: 'hex',
    text: 'Aim up to 2 tiles away: 2 damage there, 1 to enemies on the tiles around it.',
    effects: [{ kind: 'blast', n: 2, splash: 1 }],
  },
  'quickening-hex': {
    id: 'quickening-hex', name: 'Quickening Hex', type: 'hex',
    text: 'Gain 3 stamina this turn. Take 1 harm.',
    effects: [{ kind: 'stamina', n: 3 }, { kind: 'harm', n: 1 }],
  },
  'stillness-hex': {
    id: 'stillness-hex', name: 'Stillness Hex', type: 'hex',
    text: 'Gain 3 attack this turn. Take 1 harm.',
    effects: [{ kind: 'might', n: 3 }, { kind: 'harm', n: 1 }],
  },

  // Mounts
  horse: {
    id: 'horse', name: 'Horse', type: 'mount',
    text: 'Gain 2 stamina this turn.',
    effects: [{ kind: 'stamina', n: 2 }],
  },
  unicorn: {
    id: 'unicorn', name: 'Unicorn', type: 'mount', rare: true,
    text: 'Gain 5 stamina this turn.',
    effects: [{ kind: 'stamina', n: 5 }],
  },
  'hunting-hound': {
    id: 'hunting-hound', name: 'Hunting Hound', type: 'mount',
    text: 'Draw 1. Gain 1 attack this turn.',
    effects: [{ kind: 'draw', n: 1 }, { kind: 'might', n: 1 }],
  },
};

/** Every run starts from this deck; ids may repeat. */
export const STARTER_DECK: string[] = [
  ...Array<string>(2).fill('knife'),
  ...Array<string>(2).fill('cloak'),
  ...Array<string>(2).fill('water'),
  'berries',
];
