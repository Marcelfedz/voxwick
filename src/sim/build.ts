/** Tools for building worlds: islands, trees, houses, paths. */
import { AIR, CORE, CRYSTAL, GRASS, LAMP, LOG, PATH, PLANK, ROOF, SHRINE, STONE, TIMBER } from './blocks.ts';
import type { Island } from './realm.ts';
import type { Voxels } from './voxels.ts';
export const hash = (x: number, z: number, s = 0) => { let h = Math.imul(x * 374761393 + z * 668265263 + s * 974711, 1274126177); h ^= h >>> 15; return ((h * 2246822519) >>> 0) / 4294967296; };
/** Smooth noise, 0 to 1. */
export function noise(x: number, z: number, s = 0) { const i = Math.floor(x), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - i), v = f(z - k), a = hash(i, k, s), b = hash(i + 1, k, s), c = hash(i, k + 1, s), d = hash(i + 1, k + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }

/** How far inside the island's edge a column is: 1 in the middle, 0 at the rim. */
export const inland = (i: Island, x: number, z: number) => 1 - Math.hypot((x - i.x) / i.rx, (z - i.z) / i.rz) - (noise(x / 5, z / 5, 3) - 0.5) * 0.22;

export function island(v: Voxels, i: Island, top: number, under: number) {
  for (let x = i.x - i.rx - 4; x <= i.x + i.rx + 4; x++) for (let z = i.z - i.rz - 4; z <= i.z + i.rz + 4; z++) {
    const t = inland(i, x, z); if (t <= 0) continue;
    const deep = Math.min(i.y - 1, 3 + Math.floor(t * 9 + noise(x / 3, z / 3, 7) * 4));
    for (let d = 1; d <= deep; d++) v.set(x, i.y - d, z, d === 1 ? top : d < 3 ? under : d === 3 ? CORE : hash(x, z, d) > 0.985 ? CRYSTAL : STONE);
  }
}
export function tree(v: Voxels, x: number, z: number, y: number, tall: number, leaf: number) {
  // the trunk leans one way half way up, then opens into boughs, each with its own cloud of leaves
  const turn = hash(x, z, 1) * 6.28, lx = Math.round(Math.cos(turn)), lz = Math.round(Math.sin(turn)), bend = Math.max(2, tall >> 1); for (let j = 0; j < tall; j++) v.set(x + (j >= bend ? lx : 0), y + j, z + (j >= bend ? lz : 0), LOG);
  const cx = x + lx, cz = z + lz, cloud = (px: number, py: number, pz: number, r: number) => { const n = Math.ceil(r); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (let c = -n; c <= n; c++) if (Math.hypot(a, b * 1.25, c) <= r && !v.get(px + a, py + b, pz + c)) v.set(px + a, py + b, pz + c, leaf); };
  for (let k = 0; k < 3; k++) { const a = turn + 0.6 + k * 2.09 + hash(x, z, k + 2) * 0.6, far = 2 + (k & 1), up = tall - 1 + (k === 1 ? 1 : 0); for (let q = 1; q <= far; q++) v.set(Math.round(cx + Math.cos(a) * q), y + up - far + q, Math.round(cz + Math.sin(a) * q), LOG); cloud(Math.round(cx + Math.cos(a) * far), y + up + 1, Math.round(cz + Math.sin(a) * far), 1.75 + hash(z, x, k) * 0.5); }
  cloud(cx, y + tall + 1, cz, 2.3);
}
export function house(v: Voxels, x: number, z: number, y: number, w: number, d: number, h: number, wall: number, door: 'n' | 's' | 'e' | 'w') {
  const x1 = x + w - 1, z1 = z + d - 1, mx = (x + x1) >> 1, mz = (z + z1) >> 1;
  v.box(x, y, z, x1, y + h - 1, z1, wall); v.box(x + 1, y, z + 1, x1 - 1, y + h - 1, z1 - 1, AIR);
  for (const [a, b] of [[x, z], [x1, z], [x, z1], [x1, z1]]) v.box(a, y, b, a, y + h - 1, b, TIMBER);
  for (const [a, b] of [[mx, z], [mx, z1]]) v.box(a, y + 2, b, a + 1, y + 2, b, AIR);
  for (const a of [x, x1]) v.box(a, y + 2, mz, a, y + 2, mz + 1, AIR);
  const [a, b] = door === 'n' ? [mx, z] : door === 's' ? [mx, z1] : door === 'w' ? [x, mz] : [x1, mz];
  v.box(a, y, b, a + (door === 'n' || door === 's' ? 1 : 0), y + 2, b + (door === 'e' || door === 'w' ? 1 : 0), AIR);
  // a pitched roof along the longer side; the eye sees slopes, the feet climb steps
  const long = w >= d, a0 = (long ? z : x) - 1, a1 = (long ? z1 : x1) + 1; v.box(x, y + h, z, x1, y + h, z1, PLANK);
  for (let c = a0; c <= a1; c++) { const up = Math.min(c - a0, a1 - c); for (let j = 0; j < up; j++) if (c > a0 && c < a1) long ? v.box(x, y + h + j, c, x1, y + h + j, c, j ? wall : PLANK) : v.box(c, y + h + j, z, c, y + h + j, z1, j ? wall : PLANK); for (let j = Math.max(0, up - 1); j <= up; j++) long ? v.box(x - 1, y + h + j, c, x1 + 1, y + h + j, c, ROOF) : v.box(c, y + h + j, z - 1, c, y + h + j, z1 + 1, ROOF); }
  v.set(mx, y + h - 1, mz, LAMP);
}
/** A low square of steps with room for the beacon in the middle. */
export function shrine(v: Voxels, i: Island) {
  const { x, z } = i.beacon; v.box(x - 3, i.y - 1, z - 3, x + 3, i.y - 1, z + 3, SHRINE); v.box(x - 3, i.y, z - 3, x + 3, i.y + 4, z + 3, AIR); v.box(x - 1, i.y, z - 1, x + 1, i.y, z + 1, SHRINE);
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { v.box(x + a, i.y, z + b, x + a, i.y + 2, z + b, SHRINE); v.set(x + a, i.y + 3, z + b, LAMP); }
}
export const path = (v: Voxels, y: number, x0: number, z0: number, x1: number, z1: number, wide: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let t = 0; t <= n; t++) { const x = Math.round(x0 + (x1 - x0) * t / n), z = Math.round(z0 + (z1 - z0) * t / n); for (let a = -wide; a <= wide; a++) for (let b = -wide; b <= wide; b++) if (v.get(x + a, y - 1, z + b) === GRASS && hash(x + a, z + b, 5) > 0.14) v.set(x + a, y - 1, z + b, PATH); } };

