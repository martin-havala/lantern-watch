/** Ground textures. Every motif is drawn again at each neighbouring tile, so the 512px square repeats exactly with no seam. */
import { clip, g, sheet, svg, wave } from '../paper.mjs';

const N = 512;
/** Lays motifs on a half-drop lattice, 2 across, wrapped over the edges. fn(row) returns the motif for a row. */
const lattice = (rows, fn) => {
  let out = '';
  for (let r = -1; r <= rows + 1; r++)
    for (let c = -1; c <= 2; c++) {
      const row = (r + rows) % rows;
      out += g(`translate(${c * 256 + (row % 2 ? 192 : 64)} ${((r + 0.5) * N) / rows})`, fn(row));
    }
  return out;
};
const ground = (bg, motif) => () => ({ svg: svg(N, N, motif, bg) });

/** Grass cut in one go: two sheets of straight points. */
export const tuft = (k) =>
  sheet('-34,48 -58,-14 -28,16 -26,-42 -6,8 12,-46 16,14 52,-20 34,48', k[1]) + sheet('-26,50 -36,8 -14,26 -2,-20 10,26 30,2 26,50', k[0]);
/** Round crown of three stacked sheets. */
export const roundTree = (k) =>
  sheet('-5,64 -4,10 4,10 5,64', k.trunk) + sheet('M0,-60 C34,-60 48,-26 46,0 C44,26 24,36 0,36 C-24,36 -44,26 -46,0 C-48,-26 -34,-60 0,-60 Z', k.shade) +
  sheet('M-6,-56 C20,-56 30,-28 28,-4 C26,16 12,26 -8,26 C-28,26 -41,16 -42,-4 C-42,-28 -30,-56 -6,-56 Z', k.leaf) + sheet('M-12,-48 C4,-48 10,-30 8,-14 C6,0 -4,8 -16,8 C-28,8 -35,0 -35,-12 C-35,-30 -26,-48 -12,-48 Z', k.light);
/** Fir of three stacked tiers, each folded down the middle. */
export const firTree = (k) =>
  sheet('-5,64 -4,30 4,30 5,64', k.trunk) + [[44, 48, 58], [16, 40, 52], [-12, 31, 48]].map(([y, w, h]) => sheet(`0,${y - h} ${w},${y} 0,${y + 5} ${-w},${y}`, k.shade) + clip(`0,${y - h} 0,${y + 5} ${-w},${y}`, sheet(`0,${y - h} 0,${y + 5} ${-w},${y}`, y === 16 ? k.light : k.leaf))).join('');
/** Hill of stacked sheets stepping down to the right. */
export function hill(k) {
  const d = 'M-128,46 Q-92,-46 0,-48 Q92,-46 128,46 Z';
  return sheet(d, k.dark) + clip(d, sheet('M-140,60 L-128,46 Q-92,-46 0,-48 Q66,-42 94,60 Z', k.line), sheet('M-140,60 L-128,46 Q-92,-46 0,-48 Q34,-34 52,60 Z', k.fill), sheet('M-140,60 L-128,46 Q-92,-46 -14,-49 Q0,-26 4,60 Z', k.edge));
}
function reeds(k) {
  const cat = (x, y, l) => sheet(`${x - 2},54 ${x * 1.15 - 2},${y - 14} ${x * 1.15 + 2},${y - 14} ${x + 2},54`, k.stem) + sheet(`M${x * 1.14 - 7},${y + 6} Q${x * 1.14},${y - 5} ${x * 1.14 + 7},${y + 6} L${x * 1.08 + 7},${y + l} Q${x * 1.08},${y + l + 7} ${x * 1.08 - 7},${y + l} Z`, k.head);
  return sheet('-14,54 -56,-10 -30,10 -34,-46 2,54', k.leaf) + sheet('-2,54 30,-40 32,8 56,-6 14,54', k.stem) + cat(-13, -48, 32) + cat(10, -70, 36) + sheet('M-52,58 Q-26,44 0,50 Q26,44 52,58 Q26,66 0,62 Q-26,66 -52,58 Z', k.water);
}
const crag = (k) =>
  sheet('-104,46 -58,-14 -40,-8 -14,46', k.mid) + sheet('-104,46 -58,-14 -46,46', k.light) + sheet('10,46 44,-28 104,46', k.dark) + sheet('10,46 44,-28 52,46', k.mid) +
  sheet('-44,50 -6,-54 26,-22 60,50', k.dark) + sheet('-44,50 -6,-54 4,-8 -4,50', k.light);
/** Water: rows of scalloped strips, each lying over the one behind. */
const waves = (papers) => Array.from({ length: 11 }, (_, i) => wave(i % 2 ? -128 : -64, i % 2 ? 640 : 704, (i - 0.6) * 64, 90, papers[(i + 4) % 4], 6)).join('');

export const tree1 = { leaf: '#66785a', shade: '#3c4c39', light: '#84936c', trunk: '#8f8465' };
export const tree2 = { leaf: '#4d6f69', shade: '#35504c', light: '#5f827a', trunk: '#7d765b' };
export const hill1 = { fill: '#94764b', line: '#83663f', dark: '#6f5335', edge: '#a98a5a' };
export const hill2 = { fill: '#84805a', line: '#717150', dark: '#5d6246', edge: '#99936a' };
export const grass1 = ['#8b9a62', '#7d7c4e'];
export const grass2 = ['#94985f', '#6f8152'];

export default {
  'terrain/meadow': ground('#626f4b', lattice(4, (r) => g('scale(.8)', tuft(r % 2 ? grass1 : grass2)))),
  'terrain/woods': ground('#48533a', lattice(4, (r) => (r % 2 ? firTree(tree2) : g('scale(.95)', roundTree(tree1))))),
  'terrain/hills': ground('#9f8153', lattice(4, (r) => g('translate(0 14)', hill(r % 2 ? hill2 : hill1)))),
  'terrain/marsh': ground('#4b5355', lattice(4, () => g('scale(.9)', reeds({ stem: '#72836a', leaf: '#55695a', head: '#94603f', water: '#5f7680' })))),
  'terrain/water': ground('#375167', waves(['#3a556c', '#426078', '#37516a', '#4a6a81'])),
  'terrain/rock': ground('#66645f', lattice(4, () => g('scale(.95)', crag({ mid: '#7a776f', dark: '#54535a', light: '#94908a' })))),
};
