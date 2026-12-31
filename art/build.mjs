/** Draws the game art into public/art. Usage: node art/build.mjs [name filter] [--out dir]. Needs Google Chrome (or CHROME=path). */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { reset } from './paper.mjs';

const here = import.meta.dirname;
const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
const out = outAt < 0 ? join(here, '../public/art') : args.splice(outAt, 2)[1];
const filter = args[0] ?? '';

/** Runs in the page: centres a cut-out and scales it to fill its frame. Clipped sheets never count toward the size. */
function fitToFrame() {
  const art = document.getElementById('fit');
  const boxes = [...art.querySelectorAll('path,circle,ellipse')].filter((e) => !e.closest('[clip-path],clipPath')).map((e) => e.getBoundingClientRect());
  const [l, t] = [Math.min(...boxes.map((b) => b.left)), Math.min(...boxes.map((b) => b.top))];
  const [r, b] = [Math.max(...boxes.map((x) => x.right)), Math.max(...boxes.map((x) => x.bottom))];
  const size = document.querySelector('svg').width.baseVal.value;
  const k = (size - 28) / Math.max(r - l, b - t);
  art.setAttribute('transform', `translate(${size / 2} ${size / 2}) scale(${k}) translate(${-(l + r) / 2} ${-(t + b) / 2})`);
  return k;
}

function save(name, data) {
  const file = join(out, `${name}.webp`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(name);
}

const art = {};
for (const file of readdirSync(join(here, 'drawings'))) Object.assign(art, (await import(`./drawings/${file}`)).default);
const names = Object.keys(art).filter((n) => n.includes(filter));

const profile = mkdtempSync(join(tmpdir(), 'engrave-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank',
]);
try {
  const port = await new Promise((ok, fail) => {
    let log = '';
    chrome.on('error', fail);
    chrome.on('exit', () => fail(new Error(`Chrome quit early: ${log}`)));
    chrome.stderr.on('data', (d) => {
      const m = (log += d).match(/127\.0\.0\.1:(\d+)/);
      if (m) ok(m[1]);
    });
  });
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok) => (ws.onopen = ok));
  let id = 0;
  const send = (method, params = {}) =>
    new Promise((ok, fail) => {
      const n = ++id;
      ws.addEventListener('message', function on(e) {
        const m = JSON.parse(e.data);
        if (m.id !== n) return;
        ws.removeEventListener('message', on);
        m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result);
      });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const { frameTree } = await send('Page.getFrameTree');
  for (const name of names) {
    reset();
    const { svg, scale = 1 } = art[name]();
    const show = (body) => send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<body style="margin:0">${body.replace('<svg ', '<svg style="display:block" ')}` });
    const fit = async () => (await send('Runtime.evaluate', { expression: `(${fitToFrame})()`, returnByValue: true })).result.value;
    const [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/).map(Number);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
    await show(svg);
    if (svg.includes('id="fit"')) {
      // Drawn twice: the first pass finds the scale, the second gives every sheet and shadow the common size for that scale.
      reset(1 / (await fit()));
      await show(art[name]().svg);
      await fit();
    }
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 92 });
    save(name, data);
  }
  ws.close();
} finally {
  chrome.removeAllListeners('exit');
  const gone = new Promise((ok) => chrome.on('exit', ok));
  if (chrome.kill()) await gone;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
