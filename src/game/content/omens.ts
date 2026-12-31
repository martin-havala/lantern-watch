import type { OmenDef } from '../types';

/** Day and night have the same four effects under names of their own, so the odds never change. */
export const OMENS: OmenDef[] = [
  {
    name: 'Clear Dawn',
    when: 'day',
    text: 'The hamlet wakes rested. Heal 1.',
    effects: [{ kind: 'heal', n: 1 }],
  },
  {
    name: 'Bitter Wind',
    text: 'A cold wind finds every gap in your coat. Take 1 harm.',
    effects: [{ kind: 'harm', n: 1 }],
  },
  {
    name: 'Harvest Moon',
    when: 'night',
    text: 'Traders pay well under a full moon. Gain 2 gold.',
    effects: [{ kind: 'gold', n: 2 }],
  },
  {
    name: 'Restless Night',
    when: 'night',
    text: 'Strange dreams point the way. Draw 1.',
    effects: [{ kind: 'draw', n: 1 }],
  },
  {
    name: 'Quiet Night',
    when: 'night',
    text: 'For once nothing stirs, and you sleep a little. Heal 1.',
    effects: [{ kind: 'heal', n: 1 }],
  },
  {
    name: 'Market Day',
    when: 'day',
    text: 'Traders pass early and pay well. Gain 2 gold.',
    effects: [{ kind: 'gold', n: 2 }],
  },
  {
    name: 'Good Tidings',
    when: 'day',
    text: 'A traveller tells you of the road ahead. Draw 1.',
    effects: [{ kind: 'draw', n: 1 }],
  },
];
