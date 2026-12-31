/** Places on the map, the backing of card pictures and the dawn scene. */
import { GLOW, M, disc, dot, fan, far, figure, g, limb, line, loft, rays, shape, sheet, slit, spike, svg, wave } from '../paper.mjs';
import { firTree, grass1, grass2, hill, hill1, hill2, roundTree, tree1, tree2, tuft } from './terrain.mjs';

/** Flat wall or plank. */
const face = (x0, x1, top, bottom, k) => sheet(`${x0},${top} ${x1},${top} ${x1},${bottom} ${x0},${bottom}`, k.fill);
/** Roof of stacked courses: lit slope on the left, shaded slope on the right. */
const roof = (left, apex, right, y, h, k) => loft(`${left + (apex - left) * 0.98},${y} ${apex},${y}`, `${left},${y + h} ${apex + (right - apex) * 0.2},${y + h}`, k) + loft(`${apex},${y} ${apex + 2},${y}`, `${apex + (right - apex) * 0.2},${y + h} ${right},${y + h}`, far(k));
/** Small arched opening, lit from inside. */
const arch = (x, y, w, h, c = GLOW) => shape(`M${x - w / 2},${y} L${x - w / 2},${y - h * 0.6} Q${x - w / 2},${y - h} ${x},${y - h} Q${x + w / 2},${y - h} ${x + w / 2},${y - h * 0.6} L${x + w / 2},${y} Z`, c);
const house = (x, y, w, h, wall, top, lit = true) =>
  face(x, x + w * 0.62, y - h, y, wall) + face(x + w * 0.62, x + w, y - h, y, far(wall)) + roof(x - w * 0.1, x + w * 0.42, x + w * 1.1, y - h * 1.95, h, top) + arch(x + w * 0.3, y, w * 0.2, h * 0.62, M.bark.dark) + (lit ? arch(x + w * 0.8, y - h * 0.28, w * 0.14, h * 0.34) : '');

const places = {
  hamlet: () =>
    g('translate(66 312) scale(1.5)', roundTree(tree1)) + house(300, 436, 150, 90, M.sand, M.moss) + face(196, 222, 150, 220, M.stone) + house(96, 440, 220, 122, M.bone, M.rust) + g('translate(452 392) scale(.75)', firTree(tree2)),
  bell: () =>
    face(176, 280, 230, 466, M.stone) + face(280, 336, 230, 466, far(M.stone)) + face(160, 284, 212, 236, M.sand) + face(284, 352, 212, 236, far(M.sand)) +
    shape('184,214 184,120 328,120 328,214', M.bark.dark) + face(180, 198, 116, 214, M.stone) + face(314, 332, 116, 214, far(M.stone)) +
    loft('250,130 232,150 228,176 212,198', '262,130 280,150 284,176 300,198', M.gold) + dot(256, 202, 8, M.gold.dark) + line('256,118 256,132', M.bark.dark, 5) + roof(150, 256, 362, 34, 86, M.moss) + arch(230, 466, 48, 90, M.bark.dark) + arch(306, 340, 20, 44) + line('232,240 224,290 238,330', M.gold.dark, 4) +
    spike(176, 466, -30, -34, 10, M.leaf.fill) + spike(180, 466, -10, -44, 10, M.leaf.edge) + spike(336, 466, 26, -36, 10, M.leaf.line),
  chapel: () =>
    face(212, 300, 214, 432, M.bone) + face(300, 420, 262, 432, far(M.bone)) + loft('300,196 420,196', '300,264 440,264', M.slate) + face(116, 212, 200, 432, M.bone) + face(182, 216, 200, 432, far(M.bone)) +
    roof(100, 166, 232, 74, 128, M.slate) + line('166,78 166,34', M.bark.dark, 7) + line('150,50 182,50', M.bark.dark, 7) + arch(152, 432, 46, 96, M.bark.dark) + arch(152, 288, 24, 52) + arch(256, 356, 26, 66) + arch(338, 372, 26, 62) + arch(386, 372, 26, 62) +
    wave(70, 462, 432, 24, M.blue.line, 8) + wave(94, 438, 450, 22, M.blue.fill, 8),
  forge: () =>
    slit('352,96 372,60 350,34 378,4', 22, M.stone.edge, [0.5, 1, 0.7, 0]) + face(322, 370, 96, 260, M.stone) + face(360, 384, 96, 260, far(M.stone)) +
    face(96, 300, 260, 442, M.stone) + face(300, 420, 260, 442, far(M.stone)) + roof(66, 236, 446, 144, 118, M.rust) +
    arch(200, 442, 130, 150, M.bark.dark) + fan(200, 440, 0, 104, 214, 326, 9, 30, { fill: M.ember.fill, edge: '#dd9a4e', dark: M.ember.fill }) + fan(200, 440, 0, 62, 234, 306, 5, 20, { fill: GLOW, edge: GLOW, dark: '#dd9a4e' }) +
    loft('306,384 330,376 414,376', '334,398 350,402 392,398', M.slate) + face(350, 384, 398, 424, M.slate) + face(334, 400, 422, 442, M.bark),
  hermit: () =>
    face(330, 362, 110, 200, M.stone) + slit('346,104 360,74 344,50', 14, M.stone.edge, [0.5, 1, 0]) +
    loft('52,436 100,260 250,150 400,250 462,436', '250,436 256,420 262,410 268,420 276,436', M.leaf) + shape('M176,436 A80,84 0 0 1 336,436 Z', M.bark.dark) + loft('190,436 200,376 256,362 312,376 322,436', '246,436 250,430 256,428 262,430 266,436', M.brown) + dot(300, 412, 6, GLOW) + dot(134, 350, 27, M.bark.dark) + dot(134, 350, 20, GLOW) + line('134,330 134,370', M.bark.dark, 5) + line('114,350 154,350', M.bark.dark, 5) + dot(390, 356, 24, M.bark.dark) + dot(390, 356, 17, GLOW) + line('390,338 390,374', M.bark.dark, 5) +
    g('translate(196 156) scale(.7)', tuft(grass2)) + g('translate(78 398) scale(.8)', tuft(grass1)) + g('translate(438 402) scale(.7)', tuft(grass2)),
  mill: () => {
    const sail = (a) => g(`translate(250 176) rotate(${a})`, line('0,0 0,-168', M.bark.fill, 9) + loft('6,-164 7,-100 6,-40', '50,-160 46,-100 40,-44', M.bone));
    return loft('190,190 176,300 150,480', '262,190 264,300 268,480', M.sand) + loft('262,190 264,300 268,480', '312,190 326,300 352,480', far(M.sand)) + roof(172, 250, 330, 112, 80, M.rust) + arch(220, 480, 52, 92, M.bark.dark) + arch(228, 320, 26, 46) + arch(300, 390, 20, 40) + [38, 128, 218, 308].map(sail).join('') + dot(250, 176, 15, M.bark.dark) + dot(247, 173, 6, M.sand.edge);
  },
  peddler: () => {
    const wheel = (x, k) => dot(x, 392, 52, k.dark) + dot(x, 392, 40, k.fill) + rays(x, 392, 0, 42, 12, 8, k.dark) + dot(x, 392, 11, M.sand.edge);
    const stripes = Array.from({ length: 6 }, (_, i) => loft(`${108 + i * 50},130 ${84 + i * 56},236`, `${158 + i * 50},130 ${140 + i * 56},236`, i % 2 ? M.bone : M.teal) + slit(`${84 + i * 56},236 ${112 + i * 56},256 ${140 + i * 56},236`, 20, i % 2 ? M.bone.fill : M.teal.fill, [0.4, 1, 0.4])).join('');
    return limb('410,322 466,316 494,300', [16, 13, 11], M.brown) + wheel(362, far(M.brown)) + limb('122,240 122,310', [14, 14], M.bark) + limb('386,240 386,310', [14, 14], M.bark) + shape('130,240 378,240 378,300 130,300', M.bark.dark) +
      [[160, M.rust], [196, M.straw], [232, M.leaf]].map(([x, k]) => loft(`${x - 16},274 ${x},256 ${x + 16},274`, `${x - 16},300 ${x},304 ${x + 16},300`, k)).join('') + loft('272,250 262,274 268,302', '288,250 300,274 294,302', M.blue) + loft('326,260 316,280 322,302', '342,260 354,280 346,302', M.sand) + face(96, 412, 296, 366, M.brown) + stripes + wheel(166, M.brown) + dot(430, 262, 14, GLOW) + line('430,232 430,252', M.bark.dark, 5) + line('388,236 430,232', M.bark.dark, 6);
  },
  shrine: () =>
    face(140, 300, 420, 466, M.stone) + face(300, 378, 420, 466, far(M.stone)) + loft('186,420 178,280 194,190 230,150', '286,420 288,280 288,200 288,150', M.stone) + loft('288,420 288,280 288,200 286,150', '336,420 340,280 324,196 296,150', far(M.stone)) + roof(148, 260, 374, 84, 84, M.moss) +
    arch(252, 378, 82, 144, M.bark.dark) + fan(252, 330, 20, 60, 190, 350, 9, 10, { fill: M.gold.fill, edge: GLOW, dark: M.gold.fill }) + loft('212,348 252,342 292,348', '232,376 252,380 272,376', M.blue) + spike(252, 344, 0, -46, 22, GLOW) + spike(252, 344, 0, -28, 12, '#dd9a4e') +
    [[160, 418], [350, 420]].map(([x, y]) => fan(x, y, 0, 44, 220, 320, 6, 10, M.leaf)).join(''),
};

const CARD = [384, 256];
/** Card picture on two backing sheets. */
export const card = (bg, floor, draw) => () => ({ svg: svg(...CARD, sheet('M-20,196 Q100,176 200,192 Q300,206 404,184 L404,280 L-20,280 Z', floor) + draw(), bg) });

function dawn() {
  const at = (x, y, k, d) => g(`translate(${x} ${y}) scale(${k})`, d);
  const sky = rays(384, 300, 100, 760, 32, 38, '#d2a872', 180, 360) + disc(384, 300, 92, GLOW) + disc(384, 300, 72, '#f6e3b0');
  return { svg: svg(768, 512, sky +
    at(130, 330, 1.7, hill(hill2)) + at(650, 330, 1.8, hill(hill2)) + at(400, 356, 1.6, hill(hill1)) + sheet('M-20,376 Q200,346 420,372 Q620,350 790,372 L790,530 L-20,530 Z', '#55623f') + sheet('M-20,420 Q240,396 460,426 Q640,440 790,414 L790,530 L-20,530 Z', '#626f4b') +
    [[60, 350, 1.1, tree1], [120, 366, 0.9, tree2], [700, 344, 1.2, tree2], [640, 360, 0.9, tree1]].map(([x, y, k, t]) => at(x, y, k, t === tree1 ? roundTree(t) : firTree(t))).join('') + at(190, 190, 0.52, places.bell()) + at(410, 200, 0.5, places.chapel()) + at(250, 210, 0.62, places.hamlet()) + at(590, 284, 0.36, places.hermit()) +
    [[50, 462], [170, 484], [236, 452], [610, 486], [540, 508], [722, 502], [352, 516], [96, 512]].map(([x, y], i) => at(x, y - 16, 0.5, tuft(i % 2 ? ['#8b9a62', '#a89a62', '#47563a'] : ['#a3a873', '#7f9159', '#47563a']))).join(''), '#bf8f5f') };
}

export default {
  ...Object.fromEntries(Object.entries(places).map(([n, draw]) => [`places/${n}`, figure(draw)])),
  hamlet: dawn,
};
