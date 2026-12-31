/** Night versions of the ground and the places: the same cuts in moonlit paper, with every window and fire left burning. */
import { GLOW, M, dot, mix, slit } from '../paper.mjs';
import places from './places.mjs';
import terrain from './terrain.mjs';

/** Colours that give light of their own. */
const LIT = new Set([GLOW, '#dd9a4e', '#c9703a', '#f6e3b0', M.ember.fill]);
const [DARKEST, MOONLIT] = ['#141f44', '#a3b8dc'];
/** How far the day's colours move toward moonlight. Kept low: night should be noticed, not take over. */
const STRENGTH = 0.46;
/** Keeps how light a paper is and much of its own colour, so grass, sand and stone can still be told apart. */
const moonlit = (c) => {
  if (LIT.has(c)) return c;
  const [r, gr, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  return mix(c, mix(DARKEST, MOONLIT, 0.3 * r + 0.59 * gr + 0.11 * b), STRENGTH);
};
const night = (draw, extra = '') => () => {
  const { svg, ...rest } = draw();
  return { ...rest, svg: svg.replace(/#[0-9a-f]{6}/g, moonlit).replace(/<\/g><\/svg>$/, `${extra}</g></svg>`) };
};

const firefly = (x, y) => dot(x, y, 15, '#d9d98a33') + dot(x, y, 9, '#e6dd8a66') + dot(x, y, 4.5, GLOW);
const glint = (x, y, w) => slit(`${x},${y} ${x + w / 2},${y - 5} ${x + w},${y}`, 7, '#b9cdec');
const EXTRA = {
  meadow: firefly(120, 150) + firefly(392, 96) + firefly(300, 372),
  woods: firefly(200, 236) + firefly(420, 440),
  water: glint(70, 96, 74) + glint(110, 122, 44) + glint(310, 228, 66) + glint(150, 364, 58) + glint(390, 420, 72) + glint(420, 446, 40),
};

export default {
  ...Object.fromEntries(Object.entries(terrain).map(([n, draw]) => [n.replace('terrain/', 'terrain-night/'), night(draw, EXTRA[n.slice(8)])])),
  ...Object.fromEntries(Object.entries(places).filter(([n]) => n.startsWith('places/')).map(([n, draw]) => [n.replace('places/', 'places-night/'), night(draw)])),
};
