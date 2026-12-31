/**
 * Paper-cut toolkit. Every form is one or more flat sheets of coloured paper with a clean cut edge, stacked so that each
 * sheet drops a soft shadow on the one below. Light comes from the upper left. Returns SVG strings.
 */
export function mix(a, b, t) {
  const v = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(v(a, i) + (v(b, i) - v(a, i)) * t).toString(16).padStart(2, '0')).join('');
}
/** Papers of one material: main sheet, shaded sheet, darkest sheet, lit sheet. */
const mat = (fill, line, dark, edge) => ({ fill, line, dark, edge });
export const M = {
  rust: mat('#a0643f', '#83492f', '#5c3022', '#d39c6c'),
  ember: mat('#ab5230', '#8a3d26', '#5a271d', '#e39a60'),
  brown: mat('#846040', '#694930', '#483122', '#bd9667'),
  bark: mat('#6b4f38', '#543c2b', '#38281f', '#9c7b57'),
  sand: mat('#c0a273', '#9d7f54', '#74583a', '#e2cb9d'),
  straw: mat('#b5a05a', '#908043', '#5f5530', '#e0d298'),
  bone: mat('#d6c9a2', '#b3a47c', '#867856', '#f0e7c8'),
  leaf: mat('#8b9e57', '#6b7d43', '#43522e', '#c8cf92'),
  moss: mat('#66785a', '#4f6047', '#354131', '#a3b088'),
  teal: mat('#4b7a73', '#386059', '#25433f', '#93b8aa'),
  blue: mat('#567a92', '#426379', '#2b4456', '#a5bfc4'),
  slate: mat('#4b5568', '#3a4252', '#262b37', '#8a98a6'),
  stone: mat('#8d897f', '#6f6c67', '#4b4a50', '#c0baaa'),
  umber: mat('#6c5a5c', '#544648', '#382e32', '#a08c88'),
  skin: mat('#c08e65', '#a06f4b', '#744c34', '#e3bb90'),
  pink: mat('#c39782', '#a2765f', '#744f40', '#e4c3ae'),
  gold: mat('#c69a3e', '#a37a2c', '#73541f', '#ecd083'),
};
export const INK = '#22242a';
export const GLOW = '#f0d58a';
/** The same material further away, for limbs on the far side. */
export const far = (k) => ({ fill: mix(k.fill, k.dark, 0.55), line: mix(k.line, k.dark, 0.6), dark: k.dark, edge: mix(k.edge, k.dark, 0.6) });

/** Size of one finished pixel in drawing units. Sheets, shadows and edges are measured in it, so they match on every figure however much it is scaled. */
let unit = 1;
let ids = 0;
export function reset(size = 1) { ids = 0; unit = size; }

const f = (n) => +n.toFixed(2);
/** "x,y x,y ..." to an array of points. */
const pts = (s) => (typeof s === 'string' ? s.trim().split(/\s+/).map((p) => p.split(',').map(Number)) : s);
const str = (p) => p.map((q) => q.map(f).join(',')).join(' ');
/** Path data. A bare point list becomes a closed polygon. */
const path = (d) => (/^[\d-]/.test(d.trim()) ? `M${d.trim().split(/\s+/).join('L')}Z` : d);

/** One cut sheet: light on its upper left edge, shadow below. */
export const sheet = (d, fill) => `<path d="${path(d)}" fill="${fill}" filter="url(#sheet)"/>`;
export const disc = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" filter="url(#sheet)"/>`;
/** Small flat pieces and cut-out openings, without a shadow. */
export const shape = (d, fill) => `<path d="${path(d)}" fill="${fill}"/>`;
export const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const line = (d, c, w) => `<path d="M${d.trim().split(/\s+/).join('L')}" fill="none" stroke="${c}" stroke-width="${w * unit}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const g = (t, ...c) => `<g transform="${t}">${c.join('')}</g>`;
export function clip(d, ...c) {
  const id = `c${ids++}`;
  return `<clipPath id="${id}"><path d="${path(d)}"/></clipPath><g clip-path="url(#${id})">${c.join('')}</g>`;
}

/** Smooth samples through control points: [x, y, normalX, normalY, t]. */
function samples(points, n) {
  const p = pts(points);
  const at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
  const xy = Array.from({ length: n + 1 }, (_, k) => {
    const u = (k / n) * (p.length - 1);
    const i = Math.min(p.length - 2, Math.floor(u));
    const t = u - i;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return [0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3));
  });
  return xy.map(([x, y], k) => {
    const [a, b] = [xy[Math.max(0, k - 1)], xy[Math.min(n, k + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x, y, -(b[1] - a[1]) / l, (b[0] - a[0]) / l, k / n];
  });
}
/** Both edges of a band through points, whose full width follows the widths list. */
function sides(points, widths, n) {
  const w = (t) => {
    const u = t * (widths.length - 1);
    const i = Math.min(widths.length - 2, Math.floor(u));
    return (widths[i] + (widths[i + 1] - widths[i]) * (u - i)) / 2;
  };
  const s = samples(points, n);
  return [1, -1].map((m) => s.map(([x, y, nx, ny, t]) => [x + m * nx * w(t), y + m * ny * w(t)]));
}
/** Narrow slit cut through a sheet: mouths, gills and folds. */
export function slit(points, w, c, widths = [0, 1, 0]) {
  const [a, b] = sides(points, widths.map((x) => x * w), pts(points).length * 7);
  return shape(str([...a, ...b.reverse()]), c);
}

/** How wide one step of a stack is, in finished pixels. */
const STEP = 36;
/** Form between a lit edge a and a shaded edge b, which run the same way: a stack of up to four sheets, stepping down toward b. */
export function loft(a, b, k) {
  const [p, q] = [a, b].map((l) => samples(l, 28).map(([x, y]) => [x, y]));
  const outline = str([...p, ...q.slice().reverse()]);
  const widest = Math.max(...p.map(([x, y], i) => Math.hypot(q[i][0] - x, q[i][1] - y)));
  const n = Math.max(1, Math.min(4, Math.round(widest / (STEP * unit))));
  const papers = [[k.fill], [k.line, k.fill], [k.line, k.fill, mix(k.fill, k.edge, 0.3)], [mix(k.line, k.dark, 0.35), k.line, k.fill, mix(k.fill, k.edge, 0.3)]][n - 1];
  const upper = papers.slice(1).map((c, i) => {
    const inner = p.map(([x, y], j) => {
      const t = (1 - (i + 1) / n) * (1 - 0.5 * Math.abs((2 * j) / 28 - 1) ** 3);
      return [x + (q[j][0] - x) * t, y + (q[j][1] - y) * t];
    });
    return sheet(str([...p, ...inner.reverse()]), c);
  });
  return sheet(outline, papers[0]) + (upper.length ? clip(outline, ...upper) : '');
}
/** Limb, neck, tail or coil through points with a width at each. The side facing the light is found on its own. */
export function limb(points, widths, k) {
  const lit = samples(points, 28).reduce((sum, [, , nx, ny]) => sum - nx * 0.55 - ny * 0.85, 0) > 0;
  const [a, b] = sides(points, widths, 28);
  return lit ? loft(a, b, k) : loft(b, a, k);
}
/** Straight-cut paper point: spines, claws, feathers, flames. */
export const spike = (x, y, dx, dy, w, c, bend = 0) => {
  const l = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / l) * (w / 2), (dx / l) * (w / 2)];
  const [mx, my] = [x + dx * 0.5 - dy * bend, y + dy * 0.5 + dx * bend];
  return sheet(`${str([[x + nx, y + ny], [mx + nx * 0.75, my + ny * 0.75], [x + dx, y + dy], [mx - nx * 0.75, my - ny * 0.75], [x - nx, y - ny]])}`, c);
};
/** Fan of points, lit on the left and shaded on the right. a0..a1 in degrees. */
export const fan = (x, y, r0, r1, a0, a1, n, w, k) => Array.from({ length: n }, (_, i) => {
  const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return spike(x + c * r0, y + s * r0, c * (r1 - r0), s * (r1 - r0), w, i / n > 0.62 ? k.dark : i % 2 ? k.edge : k.fill);
}).join('');
/** Strip of water with a scalloped upper edge. */
export const wave = (x0, x1, y, h, c, n = 8) => {
  const s = (x1 - x0) / n;
  return sheet(`M${x0},${y + h} L${x0},${y}${Array.from({ length: n }, (_, i) => ` Q${x0 + (i + 0.5) * s},${y - s * 0.55} ${x0 + (i + 1) * s},${y}`).join('')} L${x1},${y + h} Z`, c);
};
/** Narrow watching eye under a sloping brow. */
export const eye = (x, y, r = 7, c = '#efe3bd') =>
  shape(`${x - r * 1.3},${y - r * 0.5} ${x + r * 0.4},${y - r * 0.35} ${x + r * 1.5},${y + r * 0.35} ${x},${y + r * 0.75}`, c) + dot(x + r * 0.35, y + r * 0.1, r * 0.48, INK) +
  slit(`${x - r * 1.7},${y - r * 0.9} ${x},${y - r * 0.75} ${x + r * 1.8},${y + r * 0.15}`, r * 0.75, INK, [0.4, 1, 0.5]);
/** Sunburst wedges from (x, y), alternating reach. */
export function rays(x, y, r0, r1, n, w, c, a0 = 0, a1 = 360) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / (a1 - a0 === 360 ? n : n - 1)) * Math.PI) / 180;
    const e = i % 2 ? r0 + (r1 - r0) * 0.7 : r1;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    out += `M${f(x + cx * r0)},${f(y + cy * r0)}L${f(x + cx * e - (cy * w) / 2)},${f(y + cy * e + (cx * w) / 2)}L${f(x + cx * e + (cy * w) / 2)},${f(y + cy * e - (cx * w) / 2)}Z`;
  }
  return sheet(out, c);
}

/** Finished picture. s: size of the shadows and cut edges, below 1 without grain; the paper grain repeats at the picture's edges, so textures tile. */
export function svg(w, h, body, bg = '', s = unit) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>
<filter id="sheet" filterUnits="userSpaceOnUse" x="-800" y="-800" width="2400" height="2400" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${f(2.6 * s)}"/><feOffset dx="${f(2.4 * s)}" dy="${f(3.6 * s)}" result="cast"/><feFlood flood-color="#14161a" flood-opacity=".55"/><feComposite in2="cast" operator="in" result="shadow"/>
<feOffset in="SourceAlpha" dx="${f(1.5 * s)}" dy="${f(1.7 * s)}" result="moved"/><feFlood flood-color="#fff4d6" flood-opacity=".34"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="moved" operator="out" result="rim"/>
<feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/><feMergeNode in="rim"/></feMerge></filter>
<filter id="grain" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".5 .7" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .09  0 0 0 0 .07  .5 0 0 0 -.17" result="n"/><feComposite in="n" in2="SourceAlpha" operator="in" result="n"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="n"/></feMerge></filter>
</defs><g${s < 0.5 ? '' : ' filter="url(#grain)"'}>${bg && `<rect width="${w}" height="${h}" fill="${bg}"/>`}${body}</g></svg>`;
}
export const figure = (draw) => () => ({ svg: svg(512, 512, `<g id="fit">${draw()}</g>`) });
