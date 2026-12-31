const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Length of an animation in ms: none for players who asked their system for less motion. */
export const ms = (n: number) => (calm.matches ? 0 : n);

/** Transition for windows and backdrops. */
export const fade = (_: Element, { delay = 0, duration = 200 } = {}) => ({ delay: ms(delay), duration: ms(duration), css: (t: number) => `opacity: ${t}` });
