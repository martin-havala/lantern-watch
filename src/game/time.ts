/** Turns alternate: a day, then the night after it. The game starts on day 1. */
export const TURNS_PER_DAY = 2;

/** What the dark takes from the player each night. */
export const NIGHT_MIGHT_LOSS = 1;
export const NIGHT_STAMINA_LOSS = 2;

export const isNight = (turn: number) => turn % TURNS_PER_DAY === 0;

/** "day 3" or "night 3". */
export const timeLabel = (turn: number) => `${isNight(turn) ? 'night' : 'day'} ${Math.ceil(turn / TURNS_PER_DAY)}`;
