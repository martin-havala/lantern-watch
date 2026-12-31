/** One picture for every card, named after the card's id. */
import { GLOW, INK, M, clip, disc, dot, eye, fan, g, limb, line, loft, rays, sheet, slit, spike, wave } from '../paper.mjs';
import { card } from './places.mjs';

const GREEN = ['#48533a', '#56623f'];
const SAND = ['#9f8153', '#b09160'];
const NIGHT = ['#375167', '#43607a'];
const SLATE = ['#4b5355', '#5a6463'];

/** Weapons are drawn pointing up with the hand at (0, 0), then turned. The fold down the middle splits light and shade. */
const blade = (len, w) => sheet(`${-w},0 ${-w},${-len + w * 1.8} 0,${-len} ${w},${-len + w * 1.8} ${w},0`, M.stone.line) + sheet(`${-w},0 ${-w},${-len + w * 1.8} 0,${-len} 0,0`, M.stone.edge);
const sword = (len, w) => sheet('-7,4 7,4 6,46 -6,46', M.bark.fill) + disc(0, 50, 11, M.gold.fill) + blade(len, w) + sheet('-38,-6 0,-12 38,-6 34,10 0,5 -34,10', M.gold.fill);

/** Head and neck in profile, facing right. */
const horse = (k, mane, extra = '') =>
  fan(150, 150, 20, 96, 150, 268, 7, 44, mane) + extra + spike(196, 62, -8, -50, 26, k.line) +
  loft('70,270 104,164 152,88 208,50 262,92 306,152', '246,270 214,212 212,162 234,150 262,172 292,184', k) +
  spike(212, 62, 4, -50, 26, k.edge) + limb('206,56 172,78 142,122 116,178', [18, 34, 36, 8], mane) + eye(240, 100, 9) + dot(292, 156, 5, INK) + slit('266,172 282,170 298,170', 5, k.dark);

const crumbs = (list, c) => list.map(([x, y, r]) => dot(x, y, r, c)).join('');

/** Shoulders and head in profile, facing right. The head is one sheet, so hats and beards lie on top of it. */
const bust = (coat, skin = M.skin) =>
  sheet('156,150 214,150 222,206 146,206', skin.line) + loft('156,184 104,204 84,240 76,290', '212,184 266,204 288,240 298,290', coat) +
  sheet('M160,58 C184,40 220,46 230,74 L231,92 L250,118 L236,125 L239,136 L232,141 L234,154 Q226,170 200,166 L168,158 C146,128 142,82 160,58 Z', skin.fill) +
  sheet('M174,104 C184,96 194,102 192,116 C190,128 180,130 176,122 Z', skin.edge);
const look = (x = 218, y = 98) => slit(`${x - 13},${y - 11} ${x},${y - 14} ${x + 13},${y - 9}`, 7, M.bark.dark, [0.6, 1, 0.5]) + dot(x + 3, y, 4.5, INK);
/** Leaf with a fold down the middle, growing up from (0, 0). */
const leaf = (x, y, a, s, k = M.leaf) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, sheet('M0,0 C-26,-22 -24,-58 0,-88 C24,-58 26,-22 0,0 Z', k.line) + sheet('M0,0 C-26,-22 -24,-58 0,-88 Z', k.fill));
/** Flame standing on (x, y). */
const flame = (x, y, s, c) => g(`translate(${x} ${y}) scale(${s})`, sheet('M4,-100 C10,-66 40,-52 40,-20 C40,6 22,16 0,16 C-22,16 -40,4 -40,-20 C-40,-42 -24,-50 -20,-68 C-10,-64 -6,-58 -4,-50 C4,-62 6,-80 4,-100 Z', c));
const FIRE = ['#c9703a', '#dd9a4e'];
const HEX = ['#3a3344', '#483f55'];
const runes = () => rays(192, 128, 104, 122, 24, 9, M.umber.edge) + disc(192, 128, 102, M.umber.line) + disc(191, 127, 90, M.umber.dark);
/** Die seen from above one corner, (x, y) being the corner nearest to the viewer, e the edge. */
const die = (x, y, e, a, k, pips) => {
  const [h, v] = [e * 0.87, e * 0.5];
  const spots = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.24, 0.24], [0.5, 0.5], [0.76, 0.76]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.27, 0.22], [0.27, 0.5], [0.27, 0.78], [0.73, 0.22], [0.73, 0.5], [0.73, 0.78]] };
  const side = (m, n, c, ink) => sheet(`0,0 ${m[0]},${m[1]} ${m[0] + m[2]},${m[1] + m[3]} ${m[2]},${m[3]}`, c) + g(`matrix(${m.join(' ')} 0 0)`, ...spots[n].map(([p, q]) => dot(p, q, 0.105, ink)));
  return g(`translate(${x} ${y}) rotate(${a})`, side([-h, -v, 0, -e], pips[1], k.fill, k.dark), side([h, -v, 0, -e], pips[2], k.line, k.dark), g(`translate(0 ${-e})`, side([-h, -v, h, -v], pips[0], k.edge, k.dark)));
};

export default {
  'cards/knife': card(...GREEN, () => g('translate(140 176) rotate(56) scale(1.25)', sheet('-9,0 9,0 11,58 -7,62', M.bark.fill) + dot(1, 18, 3.5, M.gold.edge) + dot(2, 42, 3.5, M.gold.edge) + sheet('M-14,0 L-14,-74 Q-12,-112 16,-134 L16,0 Z', M.stone.line) + sheet('M4,0 L4,-122 L16,-134 L16,0 Z', M.stone.edge) + sheet('-18,-5 20,-5 20,6 -18,6', M.gold.fill))),
  'cards/sword': card(...SLATE, () => g('translate(116 192) rotate(54)', sword(216, 17))),
  'cards/double-sword': card('#5c3a30', '#6b463a', () => g('translate(108 196) rotate(48)', sword(208, 16)) + g('translate(276 196) rotate(-48)', sword(208, 16))),
  'cards/axe': card(...GREEN, () => g('translate(132 226) rotate(34)', limb('4,16 -4,-90 0,-206', [15, 12, 14], M.bark) + sheet('-6,-190 -34,-178 -34,-160 -6,-150', M.stone.line) + sheet('M4,-196 L40,-212 Q86,-168 44,-112 L4,-142 Z', M.stone.fill) + sheet('M40,-212 Q86,-168 44,-112 Q62,-166 40,-212 Z', M.stone.edge) + sheet('-9,-198 10,-198 10,-140 -9,-140', M.bark.line))),
  'cards/arrow': card(...NIGHT, () => g('translate(76 200) rotate(60)', sheet('-3.5,0 3.5,0 3.5,-240 -3.5,-240', M.sand.fill) + [0, 22, 44].map((d) => sheet(`-3,${-8 - d} -26,${14 - d} -26,${-12 - d} -3,${-36 - d}`, d === 22 ? M.bone.fill : M.rust.fill) + sheet(`3,${-8 - d} 26,${14 - d} 26,${-12 - d} 3,${-36 - d}`, d === 22 ? M.bone.line : M.rust.line)).join('') + sheet('0,-290 20,-232 0,-244 -20,-232', M.stone.line) + sheet('0,-290 0,-244 -20,-232', M.stone.edge))),
  'cards/fireball': card('#2f3442', '#3b4152', () => fan(240, 146, 20, 214, 172, 240, 7, 58, { fill: M.ember.line, edge: M.ember.fill, dark: M.ember.line }) + fan(240, 146, 20, 158, 178, 234, 5, 46, { fill: '#c9703a', edge: '#dd9a4e', dark: '#c9703a' }) + disc(240, 146, 68, M.ember.fill) + disc(237, 143, 52, '#c9703a') + disc(234, 140, 36, '#dd9a4e') + disc(231, 137, 19, GLOW) + crumbs([[88, 176, 5], [120, 206, 4], [164, 34, 4], [330, 206, 5], [324, 74, 4]], '#dd9a4e')),
  'cards/berries': card(...SAND, () => limb('196,20 188,54 194,92', [9, 8, 7], M.bark) + loft('190,56 140,24 78,54', '190,60 140,86 78,56', M.leaf) + loft('196,58 246,30 306,64', '196,62 244,92 306,66', M.moss) + [[142, 120, 31], [244, 122, 31], [194, 108, 32], [112, 172, 30], [274, 174, 30], [168, 172, 33], [224, 176, 32], [196, 218, 29]].map(([x, y, r], i) => disc(x, y, r, i % 3 ? M.ember.fill : M.ember.line) + dot(x - r * 0.35, y - r * 0.38, r * 0.2, M.ember.edge)).join('')),
  'cards/soup': card(...GREEN, () => [[148, 0], [192, -12], [236, 0]].map(([x, d]) => slit(`${x},${92 + d} ${x - 14},${70 + d} ${x + 10},${48 + d} ${x - 2},${22 + d}`, 10, M.bone.fill, [0.2, 1, 0.8, 0])).join('') + limb('250,118 296,70 326,34', [12, 11, 17], M.bark) + loft('76,130 92,190 140,228 192,232', '308,130 292,190 244,228 192,234', M.rust) + sheet('M76,130 A116,30 0 1 1 308,130 A116,30 0 1 1 76,130 Z', M.rust.edge) + sheet('M92,131 A100,22 0 1 1 292,131 A100,22 0 1 1 92,131 Z', M.gold.fill) + [[142, 128, 11, M.ember.fill], [186, 138, 12, M.ember.fill], [226, 126, 10, M.leaf.fill], [166, 118, 7, M.leaf.fill], [252, 136, 8, M.ember.fill]].map(([x, y, r, c]) => disc(x, y, r, c)).join('')),
  'cards/water': card('#9f8153', '#b09160', () => sheet('172,20 212,20 208,52 176,52', M.bark.fill) + loft('174,48 170,82 138,112 132,170 142,236', '210,48 214,82 246,112 252,170 242,236', M.blue) + sheet('M137,140 Q164,128 192,140 Q220,152 247,140 L250,176 L240,232 L144,232 L134,176 Z', M.blue.edge) + sheet('168,60 216,60 218,72 166,72', M.sand.edge) + slit('150,160 148,190 154,218', 8, '#dfe9e6') + sheet('M306,120 C312,142 330,156 330,176 C330,192 320,200 306,200 C292,200 282,192 282,176 C282,156 300,142 306,120 Z', M.blue.fill) + slit('292,172 292,184 300,192', 5, M.blue.edge) + sheet('M76,152 C80,168 94,178 94,194 C94,206 86,212 76,212 C66,212 58,206 58,194 C58,178 72,168 76,152 Z', M.blue.fill)),
  'cards/horse': card(...GREEN, () => horse(M.rust, M.bark)),
  'cards/unicorn': card('#3a3f5c', '#474d6e', () => rays(214, 96, 120, 250, 30, 12, '#565d80') + horse(M.bone, { fill: M.teal.fill, line: M.teal.line, dark: M.teal.line, edge: M.teal.edge }, sheet('226,62 244,62 288,-6', M.gold.line)) + sheet('222,64 236,58 288,-6', M.gold.edge) + crumbs([[60, 60, 4], [96, 30, 3], [330, 96, 4], [350, 40, 3], [318, 214, 3]], GLOW)),
  'cards/hunting-hound': card(...SLATE, () => loft('84,270 112,176 162,108 216,82 254,108 322,132', '240,270 222,206 230,174 258,178 292,172 320,156', M.sand) + loft('206,88 168,112 160,168 174,206', '224,96 222,130 212,172 180,208', M.bark) + sheet('108,190 226,204 230,226 100,212', M.ember.fill) + disc(212, 226, 11, M.gold.fill) + eye(246, 118, 9) + disc(320, 138, 11, INK) + slit('262,166 290,162 312,154', 5, M.sand.dark)),
  'cards/cloak': card(...NIGHT, () => loft('160,70 116,120 92,190 78,244', '192,78 192,130 192,190 192,250', M.slate) + loft('192,78 192,130 192,190 192,250', '224,70 268,120 292,190 306,244', M.teal) + sheet('192,92 206,250 178,250', M.slate.dark) + loft('146,92 142,44 192,14', '192,98 190,72 192,44', M.slate) + loft('192,14 242,44 238,92', '192,44 194,72 192,98', M.teal) + sheet('M168,88 C166,58 178,40 192,38 C206,40 218,58 216,88 C206,100 178,100 168,88 Z', M.slate.dark) + disc(192, 104, 13, M.gold.line) + disc(191, 103, 8, M.gold.edge)),
  'cards/wooden-shield': card(...GREEN, () => disc(192, 130, 104, M.bark.line) + clip('M192,38 A92,92 0 1 1 191.9,38 Z', [0, 1, 2, 3, 4].map((i) => sheet(`${98 + i * 38},30 ${134 + i * 38},30 ${134 + i * 38},230 ${98 + i * 38},230`, [M.sand.fill, M.brown.edge, M.sand.line, M.brown.edge, M.brown.fill][i])).join('')) + [0, 60, 120, 180, 240, 300].map((a) => dot(192 + 98 * Math.cos((a * Math.PI) / 180), 130 + 98 * Math.sin((a * Math.PI) / 180), 4, M.sand.edge)).join('') + disc(192, 130, 32, M.bark.fill) + disc(190, 128, 21, M.gold.fill) + disc(188, 126, 9, M.gold.edge)),
  'cards/iron-shield': card(...SLATE, () => sheet('M192,14 Q240,36 290,36 Q300,176 192,246 Q84,176 94,36 Q144,36 192,14 Z', M.stone.dark) + sheet('M192,30 Q236,50 276,50 Q282,168 192,230 Z', M.stone.line) + sheet('M192,30 Q148,50 108,50 Q102,168 192,230 Z', M.stone.edge) + sheet('180,34 204,34 204,222 192,230 180,222', M.stone.fill) + sheet('106,98 278,98 276,122 108,122', M.stone.fill) + [[122, 110], [150, 110], [234, 110], [262, 110], [192, 56], [192, 176], [192, 204]].map(([x, y]) => disc(x, y, 5, M.stone.edge)).join('') + disc(192, 110, 27, M.ember.line) + disc(190, 108, 18, M.ember.fill)),
  'cards/oath-of-ash': card('#4b3a34', '#5a463e', () => g('rotate(-6 192 130)', sheet('104,20 280,20 284,206 262,196 240,212 216,198 192,214 168,198 144,212 122,196 100,206', M.bone.line) + sheet('112,28 272,28 274,186 110,186', M.bone.fill) + [54, 78, 102, 126].map((y, i) => slit(`130,${y} 190,${y - 2} ${i === 3 ? 208 : 254},${y}`, 6, M.bone.dark, [0.5, 1, 0.4])).join('')) + disc(226, 172, 38, M.ember.line) + disc(224, 170, 28, M.ember.fill) + sheet('M224,146 C228,160 242,166 242,178 C242,188 234,194 224,194 C214,194 206,188 206,178 C206,168 214,164 216,156 C220,156 223,152 224,146 Z', M.ember.dark)),

  // Recruits
  'cards/ferryman': card('#4a6a72', '#3f5d6c', () =>
    disc(300, 62, 30, M.sand.edge) + wave(-20, 404, 188, 90, M.blue.line, 7) +
    limb('246,18 232,120 214,236', [8, 8, 8], M.bark) +
    loft('160,84 138,130 128,206', '188,84 210,130 218,206', M.slate) + limb('176,104 206,122 232,108', [26, 22, 16], M.slate) + disc(236, 106, 9, M.skin.fill) +
    sheet('M156,92 C146,56 160,30 182,28 C204,30 214,48 210,70 L200,94 Z', M.slate.fill) + sheet('M184,46 C198,46 206,56 206,68 L214,76 L204,80 L200,92 C186,92 178,70 184,46 Z', M.skin.fill) + dot(199, 65, 3.5, INK) +
    sheet('M54,164 L92,184 L272,184 L326,154 Q318,222 262,232 L118,232 Q70,222 54,164 Z', M.bark.fill) + sheet('M54,164 L92,184 L272,184 L326,154 L323,172 L276,202 L90,202 L60,182 Z', M.brown.edge) +
    wave(-20, 404, 222, 60, M.blue.fill, 8)),
  'cards/scout': card(...GREEN, () =>
    bust(M.moss) + sheet('M150,196 C120,130 124,40 180,30 C214,28 236,44 240,66 C214,60 196,78 196,108 C196,140 206,160 220,176 C204,200 170,206 150,196 Z', M.leaf.line) + sheet('M150,196 C120,130 124,40 180,30 C196,30 208,34 216,40 C176,48 162,90 168,130 C172,160 182,184 196,198 C180,204 162,202 150,196 Z', M.leaf.fill) +
    slit('206,87 219,83 232,88', 7, M.bark.dark, [0.6, 1, 0.5]) + sheet('226,90 270,84 270,108 226,104', M.gold.fill) + sheet('266,78 318,70 318,116 266,112', M.bark.fill) + sheet('314,64 362,56 362,126 314,120', M.gold.fill) + sheet('354,55 366,53 366,129 354,127', M.gold.edge) +
    limb('250,270 296,206 286,126', [52, 40, 28], M.moss) + sheet('M268,128 L272,104 Q288,96 304,104 L304,130 Q286,142 268,128 Z', M.skin.fill) + slit('272,114 288,110 303,114', 4, M.skin.line)),
  'cards/militia-sergeant': card(...NIGHT, () =>
    limb('318,276 316,150 314,64', [11, 11, 11], M.bark) + sheet('314,4 334,46 314,74 294,46', M.stone.line) + sheet('314,4 314,74 294,46', M.stone.edge) +
    bust(M.rust) + look() + limb('246,136 232,140 206,146 194,160', [4, 15, 13, 3], M.bark) +
    sheet('M150,72 C150,30 176,14 198,16 C226,18 238,42 238,72 Z', M.stone.fill) + sheet('M150,72 C150,30 176,14 198,16 C176,28 168,46 168,72 Z', M.stone.edge) + sheet('M114,88 Q150,62 196,64 Q246,64 274,88 Q196,80 114,88 Z', M.stone.line) + slit('150,82 156,130 190,166', 7, M.bark.line, [1, 1, 1]) +
    [204, 224].map((y) => sheet(`98,${y} 126,${y + 16} 154,${y} 154,${y + 11} 126,${y + 27} 98,${y + 11}`, M.gold.edge)).join('')),
  'cards/bowyer': card(...SAND, () =>
    bust(M.teal) + sheet('M174,140 C190,146 206,128 240,132 L236,154 Q232,186 206,182 Q180,172 174,140 Z', M.rust.fill) + slit('214,142 228,139 240,141', 5, M.rust.dark) + look() +
    sheet('M146,82 C146,40 178,26 208,34 L262,76 Q200,64 146,82 Z', M.leaf.line) + sheet('M146,82 C146,40 178,26 208,34 C178,44 164,58 160,79 Z', M.leaf.fill) + g('translate(164 70) rotate(-52)', sheet('M0,0 C-12,-24 -8,-62 8,-84 C16,-54 14,-22 0,0 Z', M.ember.fill)) +
    limb('240,270 292,232 330,140', [54, 42, 24], M.teal) + slit('290,18 290,130 290,242', 4, M.bone.edge, [1, 1, 1]) + limb('290,14 316,42 346,96 346,162 316,216 290,246', [5, 12, 17, 17, 12, 5], M.bark) + disc(341, 130, 15, M.skin.fill)),
  'cards/mercenary': card('#5c3a30', '#6b463a', () =>
    g('translate(116 172) rotate(-32)', sword(150, 14)) + bust(M.slate) +
    sheet('M168,126 C186,140 206,128 238,134 L236,152 Q228,184 200,178 Q170,166 168,126 Z', M.bark.dark) + slit('214,145 226,142 238,144', 5, M.skin.line) +
    sheet('M146,92 C146,50 178,36 206,42 C224,46 232,60 232,76 Q190,66 172,94 Q160,104 152,112 Z', M.bark.dark) + slit('150,92 190,86 234,74', 8, INK, [1, 1, 1]) + sheet('M206,84 L232,80 Q236,104 222,110 Q208,106 206,84 Z', INK) +
    limb('80,232 128,200 188,212 236,196 288,226', [30, 44, 48, 44, 28], M.brown) + [[96, 224], [122, 216], [150, 220], [178, 226], [206, 224], [234, 214], [262, 218]].map(([x, y], i) => spike(x, y, i * 3 - 8, 34, 24, i % 2 ? M.brown.edge : M.brown.fill)).join('')),

  // More gear
  'cards/battle-standard': card(...SLATE, () =>
    limb('110,276 110,140 110,20', [12, 12, 12], M.bark) + disc(110, 18, 12, M.gold.fill) + sheet('86,34 316,34 316,46 86,46', M.bark.fill) +
    sheet('M118,44 L306,44 L306,214 L259,184 L212,216 L165,184 L118,214 Z', M.ember.line) + sheet('M130,44 L294,44 L294,190 L259,168 L212,199 L165,168 L130,190 Z', M.ember.fill) + sheet('118,58 306,58 306,68 118,68', M.gold.fill) +
    disc(212, 122, 42, M.gold.fill) + flame(212, 138, 0.52, M.ember.line)),
  'cards/whetstone': card(...SAND, () =>
    sheet('58,186 104,160 330,160 296,186', M.stone.edge) + sheet('58,186 296,186 296,236 58,236', M.stone.fill) + sheet('296,186 330,160 330,208 296,236', M.stone.line) +
    fan(112, 168, 0, 72, 165, 285, 7, 9, { fill: FIRE[1], edge: GLOW, dark: FIRE[0] }) +
        g('translate(330 104) rotate(-106)', sheet('-9,0 9,0 11,66 -9,66', M.bark.fill) + dot(1, 20, 3.5, M.gold.edge) + dot(1, 46, 3.5, M.gold.edge) + sheet('M-15,0 L-15,-200 Q-4,-216 16,-238 L16,0 Z', M.stone.edge) + sheet('M-15,0 L-15,-200 Q-10,-208 -2,-218 L-2,0 Z', M.stone.line) + sheet('-19,-5 20,-5 20,7 -19,7', M.gold.fill)) + crumbs([[26, 92, 4], [70, 66, 4], [118, 74, 3], [22, 148, 3]], GLOW)),

  // More provisions
  'cards/hardtack': card(...GREEN, () => {
    const biscuit = (k, lit) => sheet('M-72,-66 Q0,-74 72,-66 Q80,0 72,66 Q0,74 -72,66 Q-80,0 -72,-66 Z', k) + sheet('M-62,-57 Q0,-64 62,-57 Q68,0 62,57 Q0,64 -62,57 Q-68,0 -62,-57 Z', lit) + [-36, 0, 36].map((x) => [-34, 0, 34].map((y) => dot(x, y, 5.5, M.brown.line)).join('')).join('');
    return g('translate(250 118) rotate(17)', biscuit(M.brown.fill, M.sand.line)) + g('translate(142 138) rotate(-9)', biscuit(M.sand.line, M.sand.fill)) + sheet('250,232 262,196 296,190 322,204 318,232', M.sand.line) + sheet('256,226 266,202 294,197 312,208 308,226', M.sand.edge) + crumbs([[230, 234, 5], [342, 226, 5], [336, 200, 3]], M.sand.edge);
  }),
  'cards/herb-poultice': card('#7c5a44', '#8b684e', () =>
    leaf(160, 126, -42, 1.05) + leaf(178, 120, -12, 1.2, M.moss) + leaf(142, 134, -68, 0.85, M.moss) + limb('216,130 262,66 292,22', [22, 18, 30], M.sand) +
    loft('88,128 98,180 142,220 192,222', '296,128 286,180 242,220 192,224', M.stone) + sheet('78,116 306,116 302,138 82,138', M.stone.edge) + sheet('144,218 240,218 256,240 128,240', M.stone.line) +
    g('translate(192 178)', leaf(0, 32, 0, 0.7, M.leaf)) + leaf(330, 232, 40, 0.6) + leaf(66, 234, -58, 0.55, M.moss)),

  // Charms
  'cards/lucky-coin': card(...NIGHT, () =>
    [[78, 1], [306, -1]].map(([x, m]) => slit(`${x},196 ${x - 22 * m},138 ${x},76`, 11, M.gold.line) + slit(`${x - 26 * m},176 ${x - 40 * m},138 ${x - 26 * m},98`, 8, M.gold.line)).join('') +
    disc(198, 134, 92, M.gold.dark) + disc(192, 130, 92, M.gold.fill) + Array.from({ length: 24 }, (_, i) => dot(192 + 81 * Math.cos((i * Math.PI) / 12), 130 + 81 * Math.sin((i * Math.PI) / 12), 4, M.gold.edge)).join('') + disc(192, 130, 68, M.gold.line) + disc(191, 129, 61, M.gold.fill) + flame(192, 152, 0.86, M.gold.edge) + flame(192, 154, 0.42, M.gold.line) +
    [[318, 38, 20], [64, 38, 14], [342, 208, 12]].map(([x, y, r]) => sheet(`${x},${y - r} ${x + r * 0.25},${y - r * 0.25} ${x + r},${y} ${x + r * 0.25},${y + r * 0.25} ${x},${y + r} ${x - r * 0.25},${y + r * 0.25} ${x - r},${y} ${x - r * 0.25},${y - r * 0.25}`, GLOW)).join('')),
  'cards/bright-lantern': card('#2f3442', '#3b4152', () =>
    rays(192, 140, 84, 230, 20, 26, '#4a4a4e') + disc(192, 140, 94, '#6b5f48') + slit('158,62 164,20 192,8 220,20 226,62', 9, M.bark.edge, [1, 1, 1]) +
    sheet('150,82 234,82 244,202 140,202', '#dd9a4e') + sheet('162,88 222,88 230,198 154,198', GLOW) + flame(192, 184, 0.7, FIRE[0]) + flame(192, 188, 0.38, '#f6e3b0') +
    sheet('150,82 160,82 152,202 140,202', M.bark.fill) + sheet('224,82 234,82 244,202 232,202', M.bark.line) + sheet('192,42 252,86 132,86', M.gold.fill) + sheet('192,42 192,86 132,86', M.gold.edge) + sheet('128,198 256,198 264,222 120,222', M.gold.fill) + sheet('112,218 272,218 272,232 112,232', M.gold.line)),
  'cards/saints-token': card(...GREEN, () =>
    slit('118,-10 150,34 188,52', 7, M.ember.line, [1, 1, 1]) + slit('266,-10 234,34 196,52', 7, M.ember.fill, [1, 1, 1]) + disc(192, 46, 13, M.stone.fill) +
    sheet('M192,48 C246,48 274,92 274,142 C274,198 240,240 192,240 C144,240 110,198 110,142 C110,92 138,48 192,48 Z', M.stone.edge) + sheet('M192,62 C236,62 260,98 260,142 C260,190 232,226 192,226 C152,226 124,190 124,142 C124,98 148,62 192,62 Z', M.teal.line) +
    clip('M192,62 C236,62 260,98 260,142 C260,190 232,226 192,226 C152,226 124,190 124,142 C124,98 148,62 192,62 Z', disc(192, 106, 34, M.gold.fill), loft('176,128 150,160 142,234', '208,128 234,160 242,234', M.bone), sheet('M168,132 C160,92 176,82 192,82 C208,82 224,92 216,132 Q192,146 168,132 Z', M.bone.line), sheet('M178,106 C178,92 206,92 206,106 C206,122 200,130 192,130 C184,130 178,122 178,106 Z', M.skin.fill), sheet('192,144 204,186 192,196 180,186', M.skin.fill))),
  'cards/gamblers-dice': card('#5c3a30', '#6b463a', () => die(136, 224, 88, -8, M.bone, [5, 3, 1]) + die(268, 186, 76, 14, M.ember, [6, 2, 5])),

  // More vows
  'cards/ember-debt': card('#332f38', '#413a42', () =>
    flame(192, 92, 0.98, FIRE[0]) + flame(158, 96, 0.6, M.ember.fill) + flame(230, 96, 0.64, M.ember.fill) + flame(192, 98, 0.58, FIRE[1]) +
    loft('160,98 112,140 100,196 132,238', '224,98 272,140 284,196 252,238', M.brown) + sheet('M144,74 Q168,92 192,80 Q216,92 240,74 L226,104 L158,104 Z', M.brown.edge) + limb('150,106 192,112 234,106', [12, 13, 12], M.gold) +
    slit('128,196 156,180 170,204 196,186', 8, FIRE[1]) + slit('206,214 230,188 258,194', 7, FIRE[1]) + slit('180,146 196,162 220,152', 6, FIRE[0]) +
    [[74, 228], [308, 230], [336, 222]].map(([x, y]) => disc(x, y, 18, M.gold.line) + disc(x - 1, y - 1, 11, M.gold.fill)).join('') + crumbs([[96, 74, 4], [118, 36, 3], [280, 62, 4], [306, 104, 3], [262, 24, 3]], FIRE[1])),

  // Hexes
  'cards/quickening-hex': card(...HEX, () =>
    runes() + [[62, 176, 74], [44, 204, 72]].map(([x, y, l]) => slit(`${x},${y} ${x + l * 0.6},${y} ${x + l},${y}`, 9, M.teal.edge)).join('') +
    fan(168, 122, 6, 104, 178, 238, 5, 26, { fill: M.teal.fill, edge: M.teal.edge, dark: M.teal.fill }) +
    loft('164,44 166,110 152,160 144,202', '226,44 224,112 238,150 252,202', M.rust) + sheet('M144,166 L222,142 Q246,172 288,178 Q306,186 304,204 L144,204 Z', M.rust.fill) + sheet('144,200 306,200 304,216 206,216 200,212 188,218 144,218', M.bark.dark) + sheet('154,40 236,40 234,66 156,66', M.rust.edge) + limb('150,144 188,146 230,132', [11, 12, 11], M.gold)),
  'cards/stillness-hex': card(...HEX, () =>
    runes() + sheet('M192,46 A82,82 0 1 0 272,150 A66,66 0 1 1 192,46 Z', M.umber.fill) +
    [[128, 166, -20, 30], [158, 178, -10, 36], [192, 182, 0, 38], [226, 178, 10, 36], [256, 166, 20, 30]].map(([x, y, a, b]) => spike(x, y - 6, a, b, 13, M.teal.edge)).join('') +
    sheet('M100,132 Q144,82 192,82 Q240,82 284,132 Q240,184 192,184 Q144,184 100,132 Z', M.teal.line) + sheet('M100,132 Q144,82 192,82 Q240,82 284,132 Q240,164 192,164 Q144,164 100,132 Z', M.teal.fill) + sheet('M100,132 Q144,82 192,82 Q240,82 284,132 Q240,112 192,112 Q144,112 100,132 Z', M.teal.edge) + disc(192, 58, 9, GLOW)),
};
