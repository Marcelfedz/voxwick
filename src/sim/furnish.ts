/** What people left lying about. The things one bumps into stand on a block and go with it; the small ones are only to look at. */
import { GRASS, METAL, MOSS, PLANK, RUST, SAND, SNOW, STEM, STREET } from './blocks.ts';
import { hash, noise } from './build.ts';
import type { Realm, Spot } from './realm.ts';
import { slabs } from './routes.ts';
import type { Voxels } from './voxels.ts';
export type Stuff = 'barrel' | 'crate' | 'pot' | 'hay' | 'drum' | 'cogs' | 'vent' | 'urn' | 'rubble' | 'snowman' | 'fish' | 'net' | 'pod' | 'screen' | 'vending' | 'bin' | 'sign' | 'speaker';
export type Bit = 'daisy' | 'bluebell' | 'pebble' | 'tuft' | 'shell' | 'fern' | 'spore' | 'bolt' | 'paper' | 'shard';
export interface Thing { kind: Stuff; x: number; y: number; z: number; turn: number }
export interface Small { kind: Bit; x: number; y: number; z: number; size: number; seed: number }
/** For each island: what stands against the walls, and what stands anywhere. */
const HERE: Record<string, [Stuff[], Stuff[]][]> = {
  sunbreak: [[['barrel', 'pot'], ['pot', 'hay']], [['barrel', 'crate', 'pot', 'pot'], ['hay', 'pot', 'crate']], [['drum', 'cogs', 'drum'], ['cogs', 'vent', 'drum']], [['urn', 'rubble'], ['rubble', 'urn']]],
  glasswater: [[['barrel', 'fish'], ['snowman', 'net']], [['fish', 'barrel', 'net', 'crate'], ['snowman', 'fish', 'net']], [['net'], ['net', 'snowman']], [[], []]],
  rustroot: [[['drum', 'cogs'], ['pod', 'drum']], [['pod', 'crate'], ['pod', 'crate']], [['screen', 'crate', 'drum'], ['screen', 'pod', 'vent']], [['pod'], ['pod', 'urn']]],
  neonhollow: [[['vending', 'bin'], ['bin', 'sign', 'speaker']], [['vending', 'bin', 'speaker', 'sign'], ['sign', 'bin', 'speaker']], [['bin', 'crate', 'drum'], ['drum', 'sign', 'crate']], [['speaker'], ['bin', 'sign']]],
};
const SMALL: Record<number, Bit[]> = { [GRASS]: ['daisy', 'bluebell', 'pebble', 'daisy', 'bluebell'], [SNOW]: ['shard', 'shell', 'pebble', 'shard'], [MOSS]: ['fern', 'spore', 'fern', 'daisy'], [METAL]: ['bolt'], [RUST]: ['bolt'], [SAND]: ['pebble', 'tuft', 'shell'], [STREET]: ['paper', 'bolt'], [PLANK]: [] };
/** Everywhere something has to stay clear, and how clear. */
function busy(r: Realm): [Spot, number][] {
  const out: [Spot, number][] = [[r.start, 4]]; for (const i of r.islands) out.push([{ x: i.beacon.x + 0.5, y: i.y, z: i.beacon.z + 0.5 }, 7]); for (const q of r.folk) out.push([q, 2.6]); for (const q of r.forges) out.push([q, 4.2]); for (const q of r.chests) out.push([q, 2.6]); for (const q of r.pads) out.push([{ x: q.x + 0.5, y: q.y, z: q.z + 0.5 }, 4]); for (const j of r.jobs) for (const q of j.spots) out.push([q, 2.4]); for (const q of r.routes) out.push([slabs(q)[0], 6]);
  for (const c of r.plot) for (const s of c.steps) { if ('spots' in s) for (const q of s.spots) out.push([q, 2.6]); if (s.do === 'carry') out.push([s.from, 3], [s.to, 3]); if (s.do === 'lead') out.push([s.to, 3]); } out.push([{ x: r.boss.at.x, y: r.boss.at.y, z: r.boss.at.z }, r.id === 'glasswater' ? 20 : 13]); return out;
}
export function furnish(r: Realm, v: Voxels): Voxels {
  const no = busy(r), clear = (x: number, z: number, k = 1) => no.every(([q, d]) => Math.hypot(q.x - x, q.z - z) > d * k), rails = r.rails ?? [];
  r.islands.forEach((i, n) => { const [wall, open] = HERE[r.id]?.[n] ?? [[], []], made: Spot[] = []; let many = 0; const most = Math.round(i.rx * i.rz / (n === 1 ? 22 : 26));
    for (let k = 0; k < 900 && many < most; k++) { const x = Math.floor(i.x + (hash(k, n, 301) * 2 - 1) * i.rx), z = Math.floor(i.z + (hash(k, n, 302) * 2 - 1) * i.rz), y = v.floor(x + 0.5, i.y + 1.2, z + 0.5); if (y < i.y || y > i.y + 1 || Math.abs(x - 48) < 4 || !clear(x + 0.5, z + 0.5) || made.some((q) => Math.hypot(q.x - x, q.z - z) < 2.3) || rails.some((q) => q.zone === n && Math.abs((q.axis === 'x' ? z + 0.5 : x + 0.5) - q.lane) < 3)) continue; if (v.solid(x, y, z) || v.solid(x, y + 1, z) || !SMALL[v.get(x, y - 1, z)]) continue;
      const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => v.solid(x + a, y, z + b) && v.solid(x + a, y + 1, z + b)), list = sides.length ? wall : k % 3 ? [] : open; if (!list.length || sides.length > 1 || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => sides.some((s) => s[0] === a && s[1] === b) || (v.floor(x + a + 0.5, y + 0.5, z + b + 0.5) === y && !v.solid(x + a, y + 1, z + b)))) continue; /* never in a doorway or a corner */
      const s = sides[0], kind = list[Math.floor(hash(x, z, 303) * list.length)]; v.set(x, y, z, STEM); v.things.push({ kind, x, y, z, turn: s ? Math.atan2(s[0], s[1]) : hash(x, z, 304) * 6.28 }); made.push({ x, y, z }); many++; }
    for (let x = i.x - i.rx; x <= i.x + i.rx; x++) for (let z = i.z - i.rz; z <= i.z + i.rz; z++) { const y = v.floor(x + 0.5, i.y + 4.2, z + 0.5), list = y >= i.y ? SMALL[v.get(x, y - 1, z)] : undefined; if (!list?.length) continue; const thick = list[0] === 'bolt' || list[0] === 'paper' ? 0.05 : noise(x / 4, z / 4, 311) > 0.56 ? 0.34 : 0.05; if (hash(x, z, 305) > thick || !no.every(([q, d]) => d > 10 || Math.hypot(q.x - x - 0.5, q.z - z - 0.5) > 1.2)) continue; v.bits.push({ kind: list[Math.floor(noise(x / 3, z / 3, 306) * 0.999 * list.length + hash(x, z, 307)) % list.length], x: x + 0.2 + hash(x, z, 308) * 0.6, y, z: z + 0.2 + hash(x, z, 309) * 0.6, size: 0.75 + hash(x, z, 310) * 0.6, seed: hash(x, z, 312) }); }
  }); return v;
}
