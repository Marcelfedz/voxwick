import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AIR, CORE, STONE } from '../src/sim/blocks.ts';
import { idle, newPlayer, walk, type Input, type Moved } from '../src/sim/player.ts';
import { BRIDGE_BLOCK, bridgeBlocks, buildSunbreak, ISLANDS, PADS, PRISMS, START } from '../src/sim/sunbreak.ts';
import { Voxels } from '../src/sim/voxels.ts';

const flat = () => { const v = new Voxels(); v.box(0, 9, 0, 95, 9, 191, STONE); return v; };
const at = (x: number, y: number, z: number) => Object.assign(newPlayer(), { x, y, z });
const run = (p: ReturnType<typeof newPlayer>, v: Voxels, i: Partial<Input>, n: number, said: Moved[] = []) => { for (let k = 0; k < n; k++) walk(p, { ...idle(), ...i }, v, 1 / 60, (m) => said.push(m)); return said; };

test('running reaches full speed, and stops', () => { const v = flat(), p = at(48, 10, 100); run(p, v, { mz: 1 }, 60); assert.ok(Math.abs(-p.vz - 7.6) < 0.3, String(p.vz)); run(p, v, {}, 40); assert.ok(Math.abs(p.vz) < 0.1); });
test('one block is a step, two are a wall, and a jump clears the two', () => {
  const v = flat(); v.box(40, 10, 90, 56, 10, 90, STONE); v.box(40, 10, 80, 56, 11, 80, STONE); const p = at(48, 10, 95); run(p, v, { mz: 1 }, 180); assert.ok(p.z > 80.9 && p.z < 82, String(p.z));
  run(p, v, { mz: 1, jump: true }, 20); run(p, v, { mz: 1 }, 1); run(p, v, { mz: 1, jump: true }, 40); run(p, v, { mz: 1 }, 20); assert.ok(p.z < 80, String(p.z));
});
test('a slide is faster than running and a jump keeps the speed', () => { const v = flat(), p = at(48, 10, 150); run(p, v, { mz: 1 }, 60); run(p, v, { mz: 1, slide: true }, 5); assert.ok(-p.vz > 9.5); run(p, v, { mz: 1, slide: true, jump: true }, 20); assert.ok(-p.vz > 9 && !p.ground); });
test('a dash covers at least three metres and then has to rest', () => { const v = flat(), p = at(48, 10, 100); const said = run(p, v, { dash: true }, 30); assert.ok(p.z < 97, String(p.z)); assert.equal(said.filter((m) => m.t === 'dash').length, 1); });
test('falling off brings you back to firm ground', () => { const v = new Voxels(); v.box(40, 9, 90, 56, 9, 110, STONE); const p = at(48, 10, 100); let n = 0; while (n++ < 400 && !run(p, v, { mz: 1 }, 1).some((m) => m.t === 'fell')); assert.ok(n < 400 && p.z >= 90 && p.y === 10, `${n} ${p.z} ${p.y}`); });
test('rays stop at the face of a block', () => { const v = flat(); v.set(48, 11, 90, STONE); const h = v.ray(48.5, 11.5, 100, 0, 0, -1, 50)!; assert.equal(h.d, 9); assert.equal(h.nz, 1); assert.equal(v.ray(48.5, 14.5, 100, 0, 0, -1, 50), null); });
test('blasts break blocks but never the core', () => { const v = flat(); v.set(48, 9, 100, CORE); const n = v.blast(48.5, 10, 100.5, 2).length; assert.ok(n > 5); assert.equal(v.get(48, 9, 100), CORE); assert.equal(v.get(47, 9, 100), AIR); });
test('Sunbreak: start, beacons, pads and prisms are in open air on solid ground', () => {
  const v = buildSunbreak(); assert.ok(v.free(START.x, START.y, START.z, 0.34, 1.75)); assert.equal(v.floor(START.x, START.y, START.z), START.y);
  for (const i of ISLANDS) assert.ok(v.solid(i.beacon.x, i.y, i.beacon.z) && !v.solid(i.beacon.x, i.y + 1, i.beacon.z), i.name);
  for (const p of PADS) assert.ok(v.free(p.x + 0.5, p.y, p.z + 0.5, 0.34, 1.75), `pad ${p.x},${p.z}`);
  for (const p of PRISMS) { assert.ok(v.free(p.x, p.y - 0.3, p.z, 0.2, 0.6), `prism ${p.x},${p.z}`); assert.ok(v.floor(p.x, p.y, p.z) > p.y - 2, `prism in the air ${p.x},${p.z}: ${v.floor(p.x, p.y, p.z)}`); }
});
test('the islands are apart until the bridges appear', () => {
  const v = buildSunbreak(), reach = () => { const seen = new Set<number>(), todo = [[48, 14, 179]]; let far = 999; while (todo.length) { const [x, y, z] = todo.pop()!; const k = (z * 96 + x) * 48 + y; if (seen.has(k)) continue; seen.add(k); far = Math.min(far, z); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const d of [1, 0, -1, -2, -3]) if (v.solid(x + a, y + d - 1, z + b) && !v.solid(x + a, y + d, z + b) && !v.solid(x + a, y + d + 1, z + b)) { todo.push([x + a, y + d, z + b]); break; } } return far; };
  assert.ok(reach() > 145); for (const k of [0, 1, 2]) for (const b of bridgeBlocks(k)) if (!v.solid(b.x, b.y, b.z)) v.set(b.x, b.y, b.z, BRIDGE_BLOCK); assert.ok(reach() < 12, String(reach()));
});
