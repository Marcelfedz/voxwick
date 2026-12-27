#!/usr/bin/env node
/**
 * Opens the built game in the installed Chrome.
 *   --at=x:y:z:yaw[:pitch],...   a still from each spot, into shots/
 *   --realm=id                   which world the rest happens in
 *   --side                       people asleep and awake, a chest, and each kind of job
 *   --spells                     every spell, small and big
 *   --colour                     with every beacon lit
 *   --arms                       every weapon: at rest, firing, aiming, reloading; the fireball, the wall and the nova
 *   --foes                       each foe standing, warning and attacking, and the golem's three attacks
 *   --screens                    title, start, pause, falling and the end, with real clicks and keys
 *   --story[=zone]               the bot plays, with a still every few seconds
 *   --survival                   the bot in the endless mode, and the three gifts
 *   --sound                      loudness of the music, of shots and of a fight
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
if (args.realm) await page.evaluate((id) => { const v = window.__vox; v.manual(true); v.start('story', id); }, args.realm);
if (args.at) { let n = 0; for (const p of String(args.at).split(',').map((q) => q.split(':').map(Number))) { await page.evaluate(([p, c]) => { window.__vox.place(...p); if (c) { window.__vox.colour(); window.__vox.place(...p); } }, [p, !!args.colour]); await page.waitForTimeout(80); await page.screenshot({ path: `shots/at_${n}.png` }); console.log(`shots/at_${n++}.png`, JSON.stringify(await page.evaluate(() => window.__vox.info()))); } }
const shot = async (n) => { await page.waitForTimeout(50); await page.screenshot({ path: `shots/${n}.png` }); }, run = (n, i) => page.evaluate(([n, i]) => window.__vox.run(n, i), [n, i]);
if (args.cost) console.log(JSON.stringify(await page.evaluate(() => {
  const v = window.__vox, { picture, world, renderer } = v.parts, c = document.querySelector('#view').getContext('webgl2'), px = new Uint8Array(4), ext = c.getExtension('WEBGL_debug_renderer_info'), out = { card: c.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : c.RENDERER) };
  const time = () => { const t = []; for (let k = 0; k < 14; k++) { const a = performance.now(); v.run(1); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); t.push(performance.now() - a); } return +t.sort((a, b) => a - b)[7].toFixed(1); };
  for (const [name, p] of [['garden', [48.5, 14, 178]], ['market', [48.5, 14, 138]], ['foundry', [48.5, 18, 84]], ['court', [48.5, 18, 44]]]) { v.place(...p); out[name] = time(); }
  picture.glow = false; out.noGlow = time(); picture.glow = true; world.sun.castShadow = false; out.noShadow = time(); world.sun.castShadow = true; world.scene.visible = false; out.noWorld = time(); world.scene.visible = true; out.again = time();
  const t = []; for (let k = 0; k < 9; k++) { const a = performance.now(); v.game().step({ mx: 0, mz: 0, yaw: 0, pitch: 0, swap: 0 }); t.push(performance.now() - a); } out.rules = +t.sort((a, b) => a - b)[4].toFixed(2); return { ...out, ...v.info() };
}), null, 1));
if (args.arms) {
  await page.evaluate(() => { const v = window.__vox, g = v.game(); g.hurt = () => {}; g.arms.owned = ['ember', 'pip', 'rattle', 'longlight']; v.place(48.5, 14, 142); v.colour(); g.spawn('dummy', 48.5, 14, 132); });
  await run(20); await shot('w_1ember'); await run(5, { fire: true }); await shot('w_1fire'); await run(20); await run(60, { alt: true }); await shot('w_1charge'); await run(6); await shot('w_1ball'); await run(12); await shot('w_1boom'); await run(60);
  for (const [n, name] of [[2, 'pip'], [3, 'rattle'], [4, 'long']]) { await run(1, { swap: n }); await run(40); await shot(`w_${n}${name}`); await run(2, { fire: true }); await shot(`w_${n}fire`); await run(40, { alt: true }); await shot(`w_${n}aim`); await run(20); await run(1, { reload: true }); await run(n === 2 ? 26 : 40); await shot(`w_${n}reload`); await run(110); }
  await run(1, { wall: true }); await run(6); await shot('w_5wall'); await page.evaluate(() => { window.__vox.game().nova = 999; }); await run(1, { nova: true }); await run(7); await shot('w_6nova');
}
if (args.foes) {
  const set = (kind, d, y) => page.evaluate(([kind, d, y]) => { const v = window.__vox, g = v.game(); g.foes = []; g.bolts = []; g.quakes = []; g.player.hp = g.player.max = 1e6; v.place(48.5, 18, 35, 0, kind === 'mortar' ? 0.08 : -0.06); g.hurt = () => {}; const f = g.spawn(kind, 48.5, y ?? 18, 35 - d); f.rest = 1.6; }, [kind, d, y]);
  await page.evaluate(() => window.__vox.colour());
  const only = args.foes === true ? null : String(args.foes).split(','); for (const [k, d, y] of [['husk', 3.4], ['nib', 2.6], ['brute', 5.5], ['seer', 5, 19.4]].filter((q) => !only || only.includes(q[0]))) { await set(k, d, y); await run(62); await shot(`f_${k}1`); for (let i = 0; i < 14; i++) { await run(8); if (await page.evaluate(() => window.__vox.game().foes[0]?.mood === 'warn')) break; } await run(18); await shot(`f_${k}2`); await run(k === 'brute' ? 40 : 22); await shot(`f_${k}3`); }
  if (!only || only.includes('mortar')) { await set('mortar', 15); await run(60); await shot('f_m0'); await run(100); for (const plan of ['volley', 'slam', 'gaze']) { await page.evaluate((plan) => { const f = window.__vox.game().foes[0]; f.mood = 'warn'; f.plan = plan; f.left = 0.9; }, plan); await run(40); await shot(`f_m_${plan}1`); await run(plan === 'slam' ? 78 : 62); await shot(`f_m_${plan}2`); await run(120); } }
}
const ok = (n, c, more = '') => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : more); if (!c) bad = true; }, screen = () => page.evaluate(() => window.__vox.menu.screen);
if (args.screens) {
  await page.waitForTimeout(900); await shot('u_1title'); await page.click('[data-go=worlds]'); await page.waitForTimeout(500); await shot('u_1worlds'); await page.click('[data-go=title]'); await page.click('[data-go="intro:sunbreak"]'); await page.waitForTimeout(2600); await shot('u_1intro'); await page.click('[data-go="play:sunbreak"]'); await page.waitForTimeout(1500); await shot('u_2start'); ok('the story starts', await screen() === 'play'); const at = () => page.evaluate(() => { const p = window.__vox.game().player; return { x: p.x, z: p.z, yaw: p.yaw, mana: window.__vox.game().arms.mana }; });
  let a = await at(); await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW'); let c = await at(); ok('W runs forward', c.z < a.z - 1, JSON.stringify([a, c])); await page.mouse.move(900, 450); await page.mouse.move(1000, 450); await page.waitForTimeout(200); a = c; c = await at(); ok('the mouse turns', Math.abs(c.yaw - a.yaw) > 0.02, JSON.stringify([a, c])); await page.mouse.down(); await page.waitForTimeout(300); await page.mouse.up(); ok('a click fires', (await at()).mana < 100); await page.keyboard.press('Digit2'); await page.waitForTimeout(300); ok('2 draws the pistol', await page.evaluate(() => window.__vox.game().arms.hand) === 'pip');
  await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(400); await shot('u_3pause'); ok('letting the mouse go pauses', await screen() === 'pause'); await page.waitForTimeout(1300); await page.click('[data-go=resume]'); await page.waitForTimeout(300); ok('and it resumes', await screen() === 'play');
  await page.evaluate(() => window.__vox.game().hurt(500, 48, 150)); await page.waitForFunction(() => window.__vox.menu.screen === 'down', null, { timeout: 20000 }); await shot('u_4down'); await page.waitForTimeout(1300); await page.click('[data-go=again]'); await page.waitForTimeout(400); ok('getting up gives the health back', await page.evaluate(() => window.__vox.game().player.hp) === 100);
  await page.evaluate(() => { const g = window.__vox.game(); g.story.zone = 3; g.story.bossDone = true; g.story.light(g); }); await page.waitForFunction(() => window.__vox.menu.screen === 'end', null, { timeout: 40000 }); await shot('u_5end'); ok('the end card appears', true); ok('the journey is kept', await page.evaluate(() => JSON.parse(localStorage.getItem('voxwick')).journey.pasts.sunbreak?.done === true)); await page.reload(); await page.waitForFunction(() => window.__vox); await page.waitForTimeout(500); await shot('u_6back'); ok('and is there after a reload', (await page.textContent('#menu')).includes('Continue')); await page.click('[data-go=worlds]'); await page.waitForTimeout(400); await shot('u_7worlds');
}
if (args.sound) {
  const hear = (ms) => page.evaluate((ms) => new Promise((done) => { let peak = 0, sum = 0, n = 0; const t = performance.now(), f = () => { const l = window.__vox.level(); peak = Math.max(peak, l.peak); sum += l.rms ** 2; n++; if (performance.now() - t < ms) setTimeout(f, 20); else done({ peak: +peak.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4) }); }; f(); }), ms);
  await page.click('[data-go="intro:sunbreak"]'); await page.click('[data-go="play:sunbreak"]'); await page.waitForTimeout(8000); const calm = await hear(2500); await page.keyboard.press('Digit2'); await page.waitForTimeout(400); const fire = hear(2200); for (let i = 0; i < 7; i++) { await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(200); } const shots = await fire; await page.evaluate(() => { const g = window.__vox.game(); g.hurt = () => {}; for (let i = 0; i < 5; i++) g.spawn('husk', 46 + i, 14, 168); g.nova = 999; }); const row = hear(6000); await page.waitForTimeout(1500); await page.keyboard.press('KeyQ'); const fight = await row; console.log(JSON.stringify({ calm, shots, fight })); ok('music is there', calm.rms > 0.002); ok('shots are heard over it', shots.peak > calm.peak * 1.3); ok('nothing clips', fight.peak < 0.99);
}
if (args.side) {
  const at = (x, y, z, tx, tz, pitch = -0.1) => page.evaluate(([x, y, z, yaw, pitch]) => { const v = window.__vox, g = v.game(); g.hurt = () => {}; g.foes = []; g.bolts = []; v.place(x, y, z, yaw, pitch); }, [x, y, z, Math.atan2(-(tx - x), -(tz - z)), pitch]);
  const r = await page.evaluate(() => { const v = window.__vox; v.manual(true); if (v.menu.screen !== 'play') v.start('story'); v.colour(); const g = v.game(); g.gain = () => {}; g.spawn = ((was) => (...a) => { const f = was.apply(g, a); f.left = 1e9; return f; })(g.spawn); g.story.zone = g.story.last; g.story.entered = g.story.last; g.story.boss = 0; const r = v.game().realm, vx = v.game().voxels, up = (q) => q.y || vx.floor(q.x, 47, q.z); return { folk: r.folk, chests: r.chests, jobs: r.jobs.map((j) => ({ ...j, spots: j.spots.map((q) => ({ ...q, y: up(q) })) })), islands: r.islands }; });
  const by = async (q, d) => page.evaluate(([q, d]) => { const v = window.__vox.game().voxels; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d, y = v.floor(x, q.y + 1.2, z); if (Math.abs(y - q.y) < 2 && v.free(x, y, z, 0.4, 1.8) && v.sees(x, y + 1.5, z, q.x, q.y + 0.9, q.z)) return [x, y, z]; } return [q.x, q.y + 3, q.z + d]; }, [q, d]);
  let n = 0; for (const f of r.folk) { const p = await by(f, 2.6); await at(...p, f.x, f.z, -0.22); if (!n) { await run(20); await shot('x_0asleep'); } await run(75, { use: true }); await run(30); await shot(`x_1${f.id}`); n++; }
  for (const c of r.chests) { const p = await by(c, 2.3); await at(...p, c.x, c.z, -0.5); await run(4); if (n === r.folk.length) await shot('x_2shut'); await page.evaluate((id) => { const s = window.__vox.game().story; if (id === 'vault') window.__vox.game().realm.prisms.forEach((_, i) => s.prisms.add(i)); }, c.id); await run(50, { use: true }); await run(30); await shot(`x_2${c.id}`); n++; }
  for (const j of r.jobs) { await page.evaluate((id) => { const g = window.__vox.game(), s = g.story; s.tasks = []; s.jobs.delete(id); s.lines = []; s.accept(g, g.realm.jobs.find((q) => q.id === id)); }, j.id); const q = j.spots[0], p = await by(q, j.kind === 'gather' ? 3 : 7); await page.evaluate(([p, yaw]) => window.__vox.place(...p, yaw, -0.08), [p, Math.atan2(-(q.x - p[0]), -(q.z - p[2]))]); await run(66); await shot(`x_3${j.id}`); }
}
if (args.spells) {
  await page.evaluate(() => { const v = window.__vox; v.place(48.5, 14, 140); v.colour(); const g = v.game(); g.hurt = () => {}; for (const s of ['volt', 'rime', 'thorn']) g.study(s); g.foes = []; for (const x of [46.5, 48.5, 50.5]) { const f = g.spawn('dummy', x, 14, 131); f.hp = f.max = 4000; } }); await run(1, { swap: 1 }); await run(60);
  for (const s of ['ember', 'volt', 'rime', 'thorn']) { await page.evaluate(() => { window.__vox.game().arms.mana = 100; }); await run(9, { fire: true }); await shot(`y_${s}1`); await run(30); await run(55, { alt: true }); await shot(`y_${s}2`); await run(s === 'volt' ? 16 : 26); await shot(`y_${s}3`); await run(50); await shot(`y_${s}4`); await run(80); await run(1, { swap: 1 }); await run(20); }
}
if (args.survival) {
  await page.evaluate(() => { const v = window.__vox; v.manual(true); v.start('survival'); }); for (let k = 0; k < 7; k++) { await page.evaluate(() => window.__vox.bot(230)); await shot(`v_${k}`); }
  await page.evaluate(() => { window.__vox.game().gain(400); window.__vox.run(2); }); await shot('v_offer'); const was = await page.evaluate(() => window.__vox.game().taken.size); await run(1, { swap: 2 }); ok('2 takes the second gift', await page.evaluate(() => [...window.__vox.game().taken.values()].reduce((a, b) => a + b, 0)) > was);
}
if (args.story) {
  const z = args.story === true ? 0 : +args.story; await page.evaluate((z) => { const v = window.__vox; v.manual(true); v.start(); const g = v.game(); g.rand(); if (z) { const s = g.story; for (let n = 0; n < z; n++) s.light(g); s.entered = z - 1; for (let k = 0; k < 400; k++) { s.step(g, 0.03, false); g.events = []; } s.lines = []; const at = [0, [48.5, 14, 156], [48.5, 14, 99], [48.5, 18, 57]][z]; v.place(...at); v.colour(); } }, z);
  let n = 0; for (; n < 16; n++) { await page.evaluate(() => window.__vox.bot(170)); await shot(`s_${String(n).padStart(2, '0')}`); if (await page.evaluate(() => { const g = window.__vox.game(); if (g.down) g.story.again(g); return g.story.won; })) { await page.evaluate(() => window.__vox.bot(120)); await shot('s_99'); break; } }
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
