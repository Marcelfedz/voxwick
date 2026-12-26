/** Frame cost of two pages in the same minute: node tools/compare.mjs <url> <js that draws one frame> ... pairs. For a busy or throttled machine. */
import { chromium } from 'playwright';
const a = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio'] }), pages = [];
for (let i = 0; i < a.length; i += 2) { const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); await p.goto(a[i]); await p.waitForFunction(() => window.__vox || window.__night, null, { timeout: 60000 }); await p.waitForTimeout(1000); pages.push([a[i], a[i + 1], p]); }
for (let round = 0; round < 3; round++) for (const [url, js, p] of pages) { await p.bringToFront(); console.log(url, await p.evaluate((js) => { const f = new Function(js), c = document.querySelector('canvas').getContext('webgl2'), px = new Uint8Array(4), t = []; for (let k = 0; k < 16; k++) { const s = performance.now(); f(); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); t.push(performance.now() - s); } return +t.sort((x, y) => x - y)[8].toFixed(1); }, js)); }
await b.close(); process.exit();
