import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AIR, CORE, STONE } from '../src/sim/blocks.ts';
import { idle, newPlayer, walk, type Input, type Moved } from '../src/sim/player.ts';
import { BRIDGE_BLOCK, bridgeBlocks, type Realm, type Spot } from '../src/sim/realm.ts';
import { ASKS } from '../src/sim/people.ts';
import { REALMS } from '../src/sim/realms.ts';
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
/** Places Wick can stand on: walking, double jumps, long drops, and pads tried in every direction. */
function reach(v: Voxels, r: Realm, from: Spot, hop: number, pads = true) {
  const seen = new Set<number>(), todo: number[][] = [[Math.floor(from.x), Math.floor(from.y), Math.floor(from.z)]], stand = (x: number, y: number, z: number) => v.solid(x, y - 1, z) && !v.solid(x, y, z) && !v.solid(x, y + 1, z) && y > 0; const flown = new Set<number>();
  while (todo.length) {
    const [x, y, z] = todo.pop()!, k = (z * 96 + x) * 48 + y; if (seen.has(k)) continue; seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = hop; d >= -14; d--) if (stand(x + a, y + d, z + b)) { let clear = true; for (let j = 1; j <= d; j++) if (v.solid(x, y + j + 1, z)) clear = false; for (let j = d; j < 1; j++) if (v.solid(x + a, y + j, z + b)) clear = false; if (clear) todo.push([x + a, y + d, z + b]); }
    if (hop > 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const n of [2, 3]) for (let d = 5 - n; d >= -3; d--) if (stand(x + a * n, y + d, z + b * n)) { let clear = true; for (let q = 0; q <= n; q++) for (let j = Math.max(1, d); j <= Math.max(2, d + 1); j++) if (v.solid(x + a * q, y + j, z + b * q)) clear = false; if (clear) todo.push([x + a * n, y + d, z + b * n]); }
    if (pads) r.pads.forEach((p, i) => { if (flown.has(i) || Math.abs(p.x - x) > 1 || Math.abs(p.z - z) > 1 || p.y !== y) return; flown.add(i); for (let a = 0; a < 17; a++) for (const again of [0, 1]) { const q = at(p.x + 0.5, p.y, p.z + 0.5); for (let n = 0; n < 240; n++) { const t = a / 16 * Math.PI * 2; walk(q, { ...idle(), mx: a === 16 ? 0 : Math.sin(t), mz: a === 16 ? 0 : Math.cos(t), jump: !!again && n === 45 }, v, 1 / 60, () => {}, n < 3 ? r.pads : []); if (n > 5 && q.ground) { todo.push([Math.floor(q.x), Math.floor(q.y), Math.floor(q.z)]); break; } } } });
  }
  return (q: Spot, near = 1) => { for (let a = -near; a <= near; a++) for (let b = -near; b <= near; b++) for (let c = -2; c <= 1; c++) if (seen.has(((Math.floor(q.z) + b) * 96 + Math.floor(q.x) + a) * 48 + Math.floor(q.y) + c)) return true; return false; };
}
for (const r of REALMS) {
  test(`${r.name}: beacons, pads and the start are in open air on solid ground`, () => {
    const v = r.build(), s = r.start; assert.ok(v.free(s.x, s.y, s.z, 0.34, 1.75)); assert.equal(v.floor(s.x, s.y, s.z), s.y); assert.equal(r.bridges.length, r.islands.length - 1);
    for (const i of r.islands) assert.ok(v.solid(i.beacon.x, i.y, i.beacon.z) && !v.solid(i.beacon.x, i.y + 1, i.beacon.z), i.name); for (const p of r.pads) assert.ok(v.free(p.x + 0.5, p.y, p.z + 0.5, 0.34, 1.75), `pad ${p.x},${p.z}`);
  });
  test(`${r.name}: people, chests, prisms and every step of every job can be reached`, () => {
    const v = r.build(); for (const b of r.bridges) for (const q of bridgeBlocks(b)) if (!v.solid(q.x, q.y, q.z)) v.set(q.x, q.y, q.z, BRIDGE_BLOCK); const walks = reach(v, r, r.start, 1, false), can = reach(v, r, r.start, 3), wrong: string[] = [];
    for (const f of r.folk) { if (!v.free(f.x, f.y, f.z, 0.3, 1.7) || v.floor(f.x, f.y + 0.5, f.z) !== f.y) wrong.push(`${f.name} stands badly: floor ${v.floor(f.x, f.y + 0.5, f.z)}`); if (!walks(f)) wrong.push(`${f.name} cannot be walked to`); } for (const i of r.islands) if (!walks({ x: i.beacon.x + 2, y: i.y, z: i.beacon.z })) wrong.push(`no way to ${i.name}`);
    assert.equal(r.forges.length, r.islands.length - 1); for (const q of r.forges) { if (!v.free(q.x, q.y, q.z, 2.2, 3) || v.floor(q.x, q.y + 0.5, q.z) !== q.y) wrong.push(`the forge at ${q.x},${q.z} has no room`); if (!walks(q)) wrong.push(`the forge at ${q.x},${q.z} cannot be walked to`); }
    for (const c of r.chests) { if (!v.free(c.x, c.y, c.z, 0.3, 0.8) || v.floor(c.x, c.y + 0.5, c.z) !== c.y) wrong.push(`chest ${c.id}: floor ${v.floor(c.x, c.y + 0.5, c.z)}`); if (!can(c)) wrong.push(`chest ${c.id} is out of reach`); }
    r.prisms.forEach((p, i) => { if (!v.free(p.x, p.y - 0.3, p.z, 0.2, 0.6)) wrong.push(`prism ${i} is inside something: floor ${v.floor(p.x, 47, p.z)}`); if (!can(p)) wrong.push(`prism ${i} is out of reach`); });
    for (const j of r.jobs) j.spots.forEach((q, i) => { const y = q.y || v.floor(q.x, 47, q.z); if (!v.free(q.x, y + 0.2, q.z, 0.2, 0.5)) wrong.push(`${j.id} ${i} is inside something`); if (j.kind !== 'light' && !can({ x: q.x, y, z: q.z })) wrong.push(`${j.id} ${i} is out of reach at ${q.x},${y},${q.z}`); }); assert.deepEqual(wrong, []);
  });
  test(`${r.name}: every errand can be done on its own island`, () => {
    const v = r.build(); for (const b of r.bridges) for (const q of bridgeBlocks(b)) if (!v.solid(q.x, q.y, q.z)) v.set(q.x, q.y, q.z, BRIDGE_BLOCK); const walks = reach(v, r, r.start, 1, false), can = reach(v, r, r.start, 3), wrong: string[] = []; assert.equal(r.plot.length, r.islands.length - 1); assert.ok(r.purpose);
    r.plot.forEach((c, n) => { const i = r.islands[n]; assert.ok(c.steps.length >= 2 && c.steps.length <= 5, c.name); c.steps.forEach((s, k) => { const at = `${c.name} ${k}`;
      for (const w of s.do === 'wake' ? s.who : 'who' in s ? [s.who as string] : []) { const f = r.folk.find((q) => q.id === w); if (!f) wrong.push(`${at}: nobody is ${w}`); else if (f.zone !== n) wrong.push(`${at}: ${w} is on another island`); }
      const spots = s.do === 'carry' ? [s.from, s.to] : s.do === 'lead' ? [s.to] : 'spots' in s ? s.spots : [], low = s.do === 'carry' || s.do === 'lead'; spots.forEach((q, j) => { const y = v.floor(q.x, q.y + 0.6, q.z); if (y !== q.y || !v.free(q.x, q.y, q.z, 0.34, 1.75)) wrong.push(`${at} spot ${j} (${q.x},${q.y},${q.z}): floor ${y}, sky ${v.floor(q.x, 47, q.z)}`); if (!(low ? walks : can)(q, low ? 0 : 1)) wrong.push(`${at} spot ${j} (${q.x},${q.y},${q.z}) is out of reach`); if (Math.hypot((q.x - i.x) / i.rx, (q.z - i.z) / i.rz) > 1.02) wrong.push(`${at} spot ${j} is off the island`); if (s.do === 'work') for (const o of [...r.chests, ...r.folk, ...r.forges]) if (Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) < 2.4) wrong.push(`${at} spot ${j} is on top of ${'id' in o ? o.id : 'the forge'}`); });
    }); }); for (const f of r.folk) assert.ok(ASKS[f.id]?.length, f.id); assert.deepEqual(wrong, []);
  });
  test(`${r.name}: the islands are apart until the bridges appear`, () => { const v = r.build(), a = reach(v, r, r.start, 3); r.islands.forEach((i, n) => { if (n) assert.ok(!a({ x: i.beacon.x + 2, y: i.y, z: i.beacon.z }), i.name); }); });
  test(`${r.name}: every id is used once and every job has someone who asks`, () => { const all = [...r.chests, ...r.folk, ...r.jobs].map((q) => q.id); assert.equal(new Set(all).size, all.length); for (const j of r.jobs) assert.ok(r.folk.some((f) => f.job === j.id), j.id); for (const k of ['start', 'shoot', 'beacon', 'lighting', 'boss', 'half', 'free', 'end', 'fallen', ...r.islands.slice(1, -1).flatMap((_, i) => [`arrive${i + 1}`, `lit${i}`])]) assert.ok(r.lines[k], k); });
  test(`${r.name}: races and lanterns leave time to spare`, () => { for (const j of r.jobs) if (j.time) { const from = r.folk.find((f) => f.job === j.id)!; let n = 0, a: { x: number; z: number } = from; const left = [...j.spots]; while (left.length) { if (j.kind === 'light') left.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); const q = left.shift()!; n += Math.hypot(q.x - a.x, q.z - a.z); a = q; } assert.ok(n / 7.6 < j.time * 0.72, `${j.id}: ${(n / 7.6).toFixed(0)} s of running in ${j.time}`); } });
  test(`${r.name}: plants stand on firm ground and out of the way`, () => { const v = r.build(); assert.ok(v.plants.length > 6); for (const p of v.plants) { assert.ok(v.solid(p.x, p.y, p.z), `${p.kind} ${p.x},${p.z}`); if (p.kind === 'palm') continue; assert.ok(v.solid(p.x, p.y - 1, p.z), `${p.kind} ${p.x},${p.z} floats`); for (const q of [...r.folk, ...r.forges, ...r.pads.map((a) => ({ ...a, x: a.x + 0.5, z: a.z + 0.5 })), ...r.jobs.filter((j) => j.kind === 'race').flatMap((j) => j.spots)]) assert.ok(Math.hypot(q.x - p.x - 0.5, q.z - p.z - 0.5) > 1.9, `${p.kind} ${p.x},${p.z} is on top of ${q.x},${q.z}`); } });
}
