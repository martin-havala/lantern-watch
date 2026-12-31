/** Stat pictograms on a 32-unit grid for a 32px slot: two or three stacked sheets each, so they stay clear when small. */
import { M, clip, disc, g, mix, sheet, svg } from '../paper.mjs';

const icon = (body) => () => ({ svg: svg(32, 32, body, '', 0.3), scale: 3 });
/** Shaded sheet with smaller, lighter sheets stacked on its left side. */
const stack = (d, k, ...upper) => sheet(d, k.line) + clip(d, ...upper.map((u, i) => sheet(u, i ? mix(k.fill, k.edge, 0.45) : k.fill)));

const HEART = 'M16,28.5 C6,20.5 2.5,15.5 2.5,10.5 C2.5,6.2 5.4,3.2 9,3.2 C12,3.2 14.6,4.8 16,7.4 C17.4,4.8 20,3.2 23,3.2 C26.6,3.2 29.5,6.2 29.5,10.5 C29.5,15.5 26,20.5 16,28.5 Z';
const SHIELD = 'M16,1.8 Q22,5 28.4,5 Q29.4,21 16,29.6 Q2.6,21 3.6,5 Q10,5 16,1.8 Z';
const FOOT = 'M9.4,12 C12,9 19,8.6 22.4,12.4 C25,16 21.4,19.4 21,23 C20.8,26.6 19.6,29.8 15.4,29.8 C11.4,29.8 11.4,26 11.4,22 C11.2,18 7.6,15 9.4,12 Z';

const ray = (a) => { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `${16 + 9 * c - 2.6 * s},${16 + 9 * s + 2.6 * c} ${16 + 15.4 * c},${16 + 15.4 * s} ${16 + 9 * c + 2.6 * s},${16 + 9 * s - 2.6 * c}`; };

export default {
  'ui/sun': icon([0, 45, 90, 135, 180, 225, 270, 315].map((a) => sheet(ray(a), a % 90 ? M.gold.line : M.ember.fill)).join('') + disc(16, 16, 9, M.gold.line) + disc(15.6, 15.5, 7.2, M.gold.fill) + disc(15, 14.8, 4, M.gold.edge)),
  'ui/moon': icon(stack('M20.6,2.6 C10.6,2.4 4,8.8 4,16.4 C4,24.4 10.6,30 18.4,29.6 C23.4,29.4 26.8,26.8 28.4,23.4 C18.6,25.4 12.4,20 12.6,13.4 C12.8,8.6 15.8,4.6 20.6,2.6 Z', M.blue, 'M0,0 L22,0 C10,8 8,20 20,30 L0,32 Z', 'M0,0 L20,0 C8,6 6,16 10,26 L0,26 Z') + sheet('24,7 25,10 28,11 25,12 24,15 23,12 20,11 23,10', M.gold.fill)),
  'ui/health': icon(stack(HEART, M.ember, 'M0,0 L14,0 L16,7.4 C24,8 25,16 14,30 L0,30 Z', 'M0,0 L10,0 C15,8 14,15 7,22 L0,22 Z')),
  'ui/shield': icon(stack(SHIELD, M.teal, 'M0,0 L16,0 L16,32 L0,32 Z') + disc(16, 14.4, 5, M.gold.line) + disc(15.7, 14, 3, M.gold.edge)),
  'ui/gold': icon(disc(16, 16, 13.6, M.gold.line) + disc(15.6, 15.5, 11, M.gold.fill) + sheet('M16,6 C17,11 21.6,13 21.6,18.4 C21.6,22.4 19,24.8 16,24.8 C13,24.8 10.4,22.4 10.4,18.4 C10.4,15.4 12.4,14 13,11.4 C14.6,11.4 15.6,9.4 16,6 Z', M.bark.line) + sheet('M16,14.4 C16.6,17 18.4,18 18.4,20.2 C18.4,22 17.4,23 16,23 C14.6,23 13.6,22 13.6,20.2 C13.6,18 15.4,17 16,14.4 Z', M.gold.edge)),
  'ui/stamina': icon([[7.6, 6.6, 3], [13, 4.4, 2.3], [17.4, 4.4, 2.1], [21.2, 6, 1.9], [24.2, 8.8, 1.7]].map(([x, y, r], i) => disc(x, y, r, i > 2 ? M.brown.line : M.brown.fill)).join('') + stack(FOOT, M.brown, 'M6,8 L18,8 C22,16 14,20 16.4,32 L6,32 Z', 'M6,8 L13,8 C15.6,14 12,18 13.4,26 L6,26 Z')),
  /** A sword, point up and to the right, broad enough to be read when small. */
  'ui/might': icon(g('translate(16.1 15.6) rotate(45) scale(0.93)', sheet('-1.9,7 1.9,7 1.9,15 -1.9,15', M.bark.fill) + disc(0, 16.4, 2.9, M.gold.line) + sheet('-4.4,7 -4.4,-14 0,-20.6 4.4,-14 4.4,7', M.slate.line) + sheet('-4.4,7 -4.4,-14 0,-20.6 0,7', M.stone.edge) + sheet('-8.6,5 8.6,5 7.4,9 -7.4,9', M.gold.fill))),
};
