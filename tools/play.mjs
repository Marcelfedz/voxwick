#!/usr/bin/env node
/**
 * Opens the built game in the installed Chrome.
 *   --at=x:y:z:yaw[:pitch],...   a still from each spot, into shots/
 *   --colour=radius:sky          how much of the world has its colour back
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
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
