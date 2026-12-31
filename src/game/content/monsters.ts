import type { MonsterDef } from '../types';

/** `hp` on the boss is a placeholder; the real value comes from the difficulty. */
export const MONSTERS: Record<string, MonsterDef> = {
  rat: {
    name: 'Rat', terrains: ['meadow', 'woods', 'hills'],
    hp: 2, dmg: 1, gold: [0, 1], reach: 1,
  },
  mole: {
    name: 'Mole', terrains: ['meadow', 'hills'],
    hp: 2, dmg: 1, gold: [0, 1], reach: 1,
  },
  crow: {
    name: 'Crow', terrains: ['meadow', 'woods', 'hills'],
    hp: 1, dmg: 1, gold: [0, 1], reach: 1,
  },
  hedgehog: {
    name: 'Hedgehog', terrains: ['woods', 'hills'],
    hp: 3, dmg: 1, gold: [0, 1], reach: 1,
  },
  frog: {
    name: 'Frog', terrains: ['marsh'],
    hp: 2, dmg: 1, gold: [0, 1], reach: 1,
  },
  snake: {
    name: 'Snake', terrains: ['woods', 'marsh'],
    hp: 3, dmg: 1, gold: [1, 2], reach: 1,
    special: { kind: 'poison', chance: 0.5 },
  },
  bear: {
    name: 'Bear', terrains: ['woods', 'hills'],
    hp: 4, dmg: 2, gold: [1, 2], reach: 1,
  },
  bull: {
    name: 'Bull', terrains: ['meadow', 'hills'],
    hp: 5, dmg: 2, gold: [2, 2], reach: 1,
  },
  shark: {
    name: 'Shark', terrains: ['water'],
    hp: 4, dmg: 2, gold: [2, 2], reach: 1, aquatic: true,
  },
  satyr: {
    name: 'Satyr', terrains: ['woods', 'meadow'],
    hp: 7, dmg: 3, gold: [3, 3], reach: 1,
    special: { kind: 'charm', chance: 0.05 },
  },
  hydra: {
    name: 'Hydra', terrains: ['marsh', 'woods'],
    hp: 7, dmg: 3, gold: [4, 4], reach: 1,
    special: { kind: 'freeze', chance: 0.05 },
  },
  'ashen-colossus': {
    name: 'Ashen Colossus', terrains: [],
    hp: 0, dmg: 2, gold: [0, 0], reach: 1, boss: true,
  },
};
