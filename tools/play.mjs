#!/usr/bin/env node
/**
 * Opens the built game in the installed Chrome.
 *   --at=x:y:z:yaw[:pitch],...   a still from each spot, into shots/
 *   --colour=radius:sky          how much of the world has its colour back
 *   --arms                       every weapon: at rest, firing, aiming, reloading; the fireball, the wall and the nova
 *   --foes                       each foe standing, warning and attacking, and the golem's three attacks
 *   --cost                       milliseconds per frame, waiting for the graphics card
 *   --size=1600x900 --nobuild --headed
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
mkdirSync('shots', { recursive: true }); if (!args.nobuild) await build({ logLevel: 'error' });
const server = await preview({ logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } }), url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ headless: !args.headed, channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const [w, h] = String(args.size ?? '1600x900').split('x').map(Number), page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); let bad = false; const said = new Set();
setTimeout(() => { console.log('time limit'); browser.close().finally(() => process.exit(1)); }, 100000).unref();
page.on('console', (m) => { if (m.type() !== 'error' && !(m.type() === 'warning' && /THREE|WebGL|shader/i.test(m.text()))) return; const k = m.text().slice(0, 60); bad ||= m.type() === 'error'; if (!said.has(k)) { said.add(k); console.log(m.type(), m.text().slice(0, 900)); } }); page.on('pageerror', (e) => { bad = true; console.log('pageerror', e.message, e.stack?.split('\n')[1]); });
const t0 = Date.now(); await page.goto(url); await page.waitForFunction(() => window.__vox, null, { timeout: 40000 }); console.log('load ms', Date.now() - t0);
if (args.colour) await page.evaluate(([r, k]) => window.__vox.colour(r, k), String(args.colour).split(':').map(Number));
if (args.at) { let n = 0; for (const p of String(args.at).split(',').map((q) => q.split(':').map(Number))) { await page.evaluate((p) => window.__vox.place(...p), p); await page.waitForTimeout(80); await page.screenshot({ path: `shots/at_${n}.png` }); console.log(`shots/at_${n++}.png`, JSON.stringify(await page.evaluate(() => window.__vox.info()))); } }
const shot = async (n) => { await page.waitForTimeout(50); await page.screenshot({ path: `shots/${n}.png` }); }, run = (n, i) => page.evaluate(([n, i]) => window.__vox.run(n, i), [n, i]);
if (args.cost) console.log(JSON.stringify(await page.evaluate(() => {
  const v = window.__vox, { picture, world, renderer } = v.parts, c = document.querySelector('#view').getContext('webgl2'), px = new Uint8Array(4), ext = c.getExtension('WEBGL_debug_renderer_info'), out = { card: c.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : c.RENDERER) };
  const time = () => { const t = []; for (let k = 0; k < 14; k++) { const a = performance.now(); v.run(1); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); t.push(performance.now() - a); } return +t.sort((a, b) => a - b)[7].toFixed(1); };
  for (const [name, p] of [['garden', [48.5, 14, 178]], ['market', [48.5, 14, 138]], ['foundry', [48.5, 18, 84]], ['court', [48.5, 18, 44]]]) { v.place(...p); out[name] = time(); }
  const passes = picture.composer.passes; passes[1].enabled = false; out.noGlow = time(); passes[1].enabled = true; world.sun.castShadow = false; out.noShadow = time(); world.sun.castShadow = true; const draw = passes[0].enabled; passes[0].enabled = false; out.noWorld = time(); passes[0].enabled = draw;
  const t = []; for (let k = 0; k < 9; k++) { const a = performance.now(); v.game().step({ mx: 0, mz: 0, yaw: 0, pitch: 0, swap: 0 }); t.push(performance.now() - a); } out.rules = +t.sort((a, b) => a - b)[4].toFixed(2); return { ...out, ...v.info() };
}), null, 1));
if (args.arms) {
  await page.evaluate(() => { const v = window.__vox, g = v.game(); v.colour(400, 1); g.arms.owned = ['ember', 'pip', 'rattle', 'longlight']; v.place(48.5, 14, 142); g.spawn('dummy', 48.5, 14, 132); });
  await run(20); await shot('w_1ember'); await run(5, { fire: true }); await shot('w_1fire'); await run(20); await run(60, { alt: true }); await shot('w_1charge'); await run(6); await shot('w_1ball'); await run(12); await shot('w_1boom'); await run(60);
  for (const [n, name] of [[2, 'pip'], [3, 'rattle'], [4, 'long']]) { await run(1, { swap: n }); await run(40); await shot(`w_${n}${name}`); await run(2, { fire: true }); await shot(`w_${n}fire`); await run(40, { alt: true }); await shot(`w_${n}aim`); await run(20); await run(1, { reload: true }); await run(n === 2 ? 26 : 40); await shot(`w_${n}reload`); await run(110); }
  await run(1, { wall: true }); await run(6); await shot('w_5wall'); await page.evaluate(() => { window.__vox.game().nova = 999; }); await run(1, { nova: true }); await run(7); await shot('w_6nova');
}
if (args.foes) {
  const set = (kind, d, y) => page.evaluate(([kind, d, y]) => { const v = window.__vox, g = v.game(); g.foes = []; g.bolts = []; g.quakes = []; g.player.hp = g.player.max = 1e6; v.place(48.5, 18, 35, 0, kind === 'mortar' ? 0.08 : -0.06); g.hurt = () => {}; const f = g.spawn(kind, 48.5, y ?? 18, 35 - d); f.rest = 1.6; }, [kind, d, y]);
  await page.evaluate(() => window.__vox.colour(400, 1));
  const only = args.foes === true ? null : String(args.foes).split(','); for (const [k, d, y] of [['husk', 3.4], ['nib', 2.6], ['brute', 5.5], ['seer', 5, 19.4]].filter((q) => !only || only.includes(q[0]))) { await set(k, d, y); await run(62); await shot(`f_${k}1`); for (let i = 0; i < 14; i++) { await run(8); if (await page.evaluate(() => window.__vox.game().foes[0]?.mood === 'warn')) break; } await run(18); await shot(`f_${k}2`); await run(k === 'brute' ? 40 : 22); await shot(`f_${k}3`); }
  if (!only || only.includes('mortar')) { await set('mortar', 15); await run(60); await shot('f_m0'); await run(100); for (const plan of ['volley', 'slam', 'gaze']) { await page.evaluate((plan) => { const f = window.__vox.game().foes[0]; f.mood = 'warn'; f.plan = plan; f.left = 0.9; }, plan); await run(40); await shot(`f_m_${plan}1`); await run(plan === 'slam' ? 78 : 62); await shot(`f_m_${plan}2`); await run(120); } }
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
