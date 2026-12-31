import { timeLabel, TURNS_PER_DAY } from '../time';
import type { ChoiceOption, Effect, GameState, SiteDef, WeeklyDeed } from '../types';

/** Price of the first blade improvement; each one after it costs 1 gold more, at any forge. */
const TEMPER_COST = 5;
/** A week in turns. */
const WEEK = 7 * TURNS_PER_DAY;

const isReady = (s: GameState, deed: WeeklyDeed) => s.turn >= s.player.readyTurn[deed];
/** An option offered once a week, whichever place of its kind it is used at. Gone from the list until it is ready again. */
const weekly = (s: GameState, deed: WeeklyDeed, option: ChoiceOption): ChoiceOption[] =>
  isReady(s, deed) ? [{ ...option, effects: [...option.effects, { kind: 'rest', deed, turns: WEEK }] }] : [];

/** Closes a deed with a window that tells what came of it. Deeds that bring a card need none: the card itself is shown. */
const tell = (title: string, text: string): Effect => ({ kind: 'tell', title, text });
/** Health is capped, so this tells what the player really gets back. */
const healed = (s: GameState, n: number) => {
  const gain = Math.min(n, s.player.maxHealth - s.player.health);
  return gain > 0 ? `You heal ${gain}.` : 'You were in full health already.';
};

export const SITES: Record<string, SiteDef> = {
  shrine: {
    name: 'Wayside Shrine',
    weight: 1,
    build: (s, roll) => {
      const [heal, shield] = [roll(1, 3), roll(1, 3)];
      return {
        title: 'Wayside Shrine',
        text: 'A moss-covered stone with a bowl of rainwater.',
        options: [
          { label: `Drink from the bowl (heal ${heal})`, hint: 'Drink from the bowl to heal', effects: [{ kind: 'heal', n: heal }, tell('Wayside Shrine', `The water is cold and clear. ${healed(s, heal)}`)] },
          {
            label: `Leave an offering (2 gold) for ${shield} shield this turn`,
            hint: 'Leave an offering (2 gold) for shield this turn',
            cost: 2,
            effects: [{ kind: 'shield', n: shield }, tell('Wayside Shrine', `The coins sink without a ripple. You gain ${shield} shield this turn.`)],
          },
        ],
      };
    },
  },
  peddler: {
    name: 'Traveling Peddler',
    weight: 5,
    once: true,
    build: () => ({
      title: 'Traveling Peddler',
      text: 'A cart full of mismatched wares and a loud sales pitch. He moves on after one visit.',
      options: [
        { label: 'Buy a gear card (3 gold)', cost: 3, effects: [{ kind: 'gainRandom', pool: 'gear', to: 'discard' }] },
        { label: 'Buy a provision (1 gold)', cost: 1, effects: [{ kind: 'gainRandom', pool: 'provision', to: 'discard' }] },
        { label: 'Buy a hex (3 gold)', cost: 3, effects: [{ kind: 'gainRandom', pool: 'hex', to: 'discard' }] },
        { label: 'Buy a mount (4 gold)', cost: 4, effects: [{ kind: 'gainRandom', pool: 'mount', to: 'discard' }] },
      ],
    }),
  },
  mill: {
    name: 'Ruined Mill',
    weight: 1,
    build: (s, roll) => {
      const [gold, heal] = [roll(1, 5), roll(1, 2)];
      return {
        title: 'Ruined Mill',
        text: 'The wheel is gone, but the grain sacks may not be.',
        options: [
          {
            label: 'Search the grain sacks',
            effects: [
              {
                kind: 'chance',
                p: 0.5,
                then: [{ kind: 'gold', n: gold }, tell('Ruined Mill', `Under the flour dust lies a forgotten purse. You find ${gold} gold.`)],
                otherwise: [{ kind: 'harm', n: 1 }, tell('Ruined Mill', 'Nothing but mouldy grain, and a rotten floorboard gives way under you. You take 1 harm.')],
              },
            ],
          },
          {
            label: `Rest in the loft (heal ${heal}, draw 1)`,
            hint: 'Rest in the loft to heal and draw',
            effects: [{ kind: 'heal', n: heal }, { kind: 'draw', n: 1 }, tell('Ruined Mill', `The old straw is dry and warm. ${healed(s, heal)} You draw 1 card.`)],
          },
        ],
      };
    },
  },
  bell: {
    name: 'Cracked Bell Tower',
    weight: 5,
    build: (_, roll) => {
      const gold = roll(2, 6);
      return {
        title: 'Cracked Bell Tower',
        text: 'Someone left a purse beside the bell. The rope is still warm.',
        options: [
          {
            label: `Ring the bell: ${gold} gold, but gain an Ember Debt`,
            hint: 'Ring the bell for gold, but gain an Ember Debt',
            effects: [{ kind: 'gold', n: gold }, { kind: 'gainCard', cardId: 'ember-debt', to: 'discard' }],
          },
        ],
      };
    },
  },
  hermit: {
    name: "Hermit's Hut",
    weight: 5,
    build: (s) => {
      const title = "Hermit's Hut";
      if (s.hand.length === 0) return { title, text: 'The hermit looks at your empty hands. “You have nothing to trade for. Come back with a card.”', options: [] };
      return {
        title,
        text: 'The hermit will keep one card of yours for good and send a recruit back in return.',
        options: [
          {
            label: 'Trade a card from your hand for a recruit',
            effects: [{ kind: 'tradeCard', then: [{ kind: 'gainRandom', pool: 'recruit', to: 'hand' }] }],
          },
        ],
      };
    },
  },
  chapel: {
    name: 'Sunken Chapel',
    weight: 5,
    build: (s) => ({
      title: 'Sunken Chapel',
      text: isReady(s, 'prayer')
        ? 'Half the chapel is underwater. The other half has a bell rope and a ford.'
        : `Half the chapel is underwater. Your prayer still echoes; it will not be heard again until ${timeLabel(s.player.readyTurn.prayer)}.`,
      options: [
        { label: 'Learn the ford (water costs 2 stamina from now on)', effects: [{ kind: 'terrainCost', terrain: 'water', cost: 2 }, tell('Sunken Chapel', 'You find the stones under the surface. From now on you can cross water for 2 stamina per tile.')] },
        ...weekly(s, 'prayer', {
          label: 'Pray in the flooded nave (1 permanent attack, take 1 harm, once a week)',
          hint: 'Pray in the flooded nave for permanent attack, at the price of harm (once a week)',
          effects: [{ kind: 'baseMight', n: 1 }, { kind: 'harm', n: 1 }, tell('Sunken Chapel', 'The icy water bites, but something answers. Your attack grows by 1 for good. You take 1 harm.')],
        }),
      ],
    }),
  },
  forge: {
    name: 'Forge Camp',
    weight: 5,
    build: (s, roll) => {
      const cost = TEMPER_COST + s.player.tempers;
      const wage = roll(1, 3);
      return {
        title: 'Forge Camp',
        text: isReady(s, 'bellows')
          ? 'A smith is working late. Coals glow in the dark.'
          : `A smith is working late. The bellows need no hands until ${timeLabel(s.player.readyTurn.bellows)}.`,
        options: [
          {
            label: `Temper your blade (${cost} gold): 1 permanent attack`,
            hint: `Temper your blade (${cost} gold) for permanent attack`,
            cost,
            effects: [{ kind: 'baseMight', n: 1 }, { kind: 'temper' }, tell('Forge Camp', 'The smith hands your blade back, still warm. Your attack grows by 1 for good.')],
          },
          ...weekly(s, 'bellows', {
            label: `Work the bellows for ${wage} gold (once a week)`,
            hint: 'Work the bellows for gold (once a week)',
            effects: [{ kind: 'gold', n: wage }, tell('Forge Camp', `Your arms ache, but the coals glow white. The smith pays you ${wage} gold.`)],
          }),
        ],
      };
    },
  },
};

/** What a place offers, for the map tooltip. Rewards are rolled on arrival, so none is rolled or given away here. */
export function describeSite(s: GameState, kind: string): { title: string; text: string; deeds: string[] } {
  const { title, text, options } = SITES[kind].build(s, (min) => min);
  return { title, text, deeds: options.map((o) => o.hint ?? o.label) };
}
