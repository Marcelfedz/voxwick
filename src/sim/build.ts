/** Tools for building worlds: islands, trees, houses, paths. */
import { AIR, CORE, CRYSTAL, GRASS, LAMP, PAINT, PATH, PLANK, PLASTER, ROOF, SAND, SHRINE, STEM, STONE, TIMBER } from './blocks.ts';
import type { Island } from './realm.ts';
import type { Plant, Voxels } from './voxels.ts';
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
/** A plant with a stem one bumps into; the rest of it is only to look at. */
export function plant(v: Voxels, kind: Plant['kind'], x: number, z: number, y: number, tall: number) { for (let j = 0; j < Math.min(3, tall - 1); j++) v.set(x, y + j, z, STEM); v.plants.push({ kind, x, y, z, tall, seed: hash(x, z, 77) }); }
const nail = (v: Voxels, x: number, y: number, z: number, face: 'x' | 'z', p: number[], q: number[], w: number, d: number, kind: number) => { v.trims.push({ x, y, z, face, p, q, w, d, kind }); };
/** The beam at the corner of a house; `i` and `k` say which corner of the block. */
export function corner(v: Voxels, x: number, z: number, y: number, h: number, i: number, k: number) { for (let j = 0; j < h; j++) nail(v, x, y + j, z, 'x', [x + i, y + j, z + k], [x + i, y + j + 1, z + k], 0.42, 0.42, TIMBER); }
/** A hole in a wall gets a frame, a sill and shutters; a door gets posts and an arch. `out` is which way is outside. */
export function frame(v: Voxels, x: number, y: number, z: number, along: 'x' | 'z', wide: number, high: number, out: 1 | -1, door = false) {
  const face = along === 'x' ? 'z' : 'x', s0 = along === 'x' ? x : z, d0 = (along === 'x' ? z : x) + (out > 0 ? 1.06 : -0.06), P = (s: number, h: number, d = 0) => along === 'x' ? [s0 + s, y + h, d0 + d * out] : [d0 + d * out, y + h, s0 + s], hold = (s: number, h: number) => along === 'x' ? [x + s, y + h, z] as const : [x, y + h, z + s] as const, put = (a: readonly [number, number, number], p: number[], q: number[], w: number, d: number, kind: number) => nail(v, ...a, face, p, q, w, d, kind);
  put(hold(-1, 0), P(-0.08, door ? 0 : -0.1), P(-0.08, high + 0.08), 0.2, 0.3, TIMBER); put(hold(wide, 0), P(wide + 0.08, door ? 0 : -0.1), P(wide + 0.08, high + 0.08), 0.2, 0.3, TIMBER); put(hold(0, high), P(-0.32, high + 0.1), P(wide + 0.32, high + 0.1), 0.26, 0.4, TIMBER);
  if (door) { put(hold(0, high), P(0, high - 0.62), P(0.62, high), 0.2, 0.26, TIMBER); put(hold(wide - 1, high), P(wide, high - 0.62), P(wide - 0.62, high), 0.2, 0.26, TIMBER); return; }
  put(hold(0, -1), P(-0.3, -0.07, 0.08), P(wide + 0.3, -0.07, 0.08), 0.16, 0.5, SAND); put(hold(0, high), P(wide / 2, 0), P(wide / 2, high), 0.09, 0.1, TIMBER);
  for (const s of [-1, 1]) put(hold(s < 0 ? -1 : wide, 0), P(s < 0 ? -0.5 : wide + 0.5, -0.02, 0.05), P(s < 0 ? -0.5 : wide + 0.5, high + 0.02, 0.05), 0.62, 0.1, PAINT);
}
/** Stone below, plaster and beams above, a steep roof and a chimney; or boards from top to bottom when `wall` is planks. */
export function house(v: Voxels, x: number, z: number, y: number, w: number, d: number, h: number, wall: number, door: 'n' | 's' | 'e' | 'w') {
  const x1 = x + w - 1, z1 = z + d - 1, mx = (x + x1) >> 1, mz = (z + z1) >> 1, half = wall === SAND, upper = half ? PLASTER : wall;
  v.box(x, y, z, x1, y + h - 1, z1, upper); v.box(x, y, z, x1, y + (half ? 1 : 0), z1, SAND); v.box(x + 1, y, z + 1, x1 - 1, y + h - 1, z1 - 1, AIR);
  for (const [a, b, i, k] of [[x, z, 0, 0], [x1, z, 1, 0], [x, z1, 0, 1], [x1, z1, 1, 1]]) corner(v, a, b, y, h, i, k);
  for (const [a, b] of [[mx, z], [mx, z1]]) v.box(a, y + 2, b, a + 1, y + 2, b, AIR);
  for (const a of [x, x1]) v.box(a, y + 2, mz, a, y + 2, mz + 1, AIR);
  const [a, b] = door === 'n' ? [mx, z] : door === 's' ? [mx, z1] : door === 'w' ? [x, mz] : [x1, mz];
  v.box(a, y, b, a + (door === 'n' || door === 's' ? 1 : 0), y + 2, b + (door === 'e' || door === 'w' ? 1 : 0), AIR);
  // a pitched roof along the longer side; the eye sees slopes, the feet climb steps
  const long = w >= d, a0 = (long ? z : x) - 1, a1 = (long ? z1 : x1) + 1, mid = (a0 + a1) >> 1, peak = Math.min(mid - a0, a1 - mid); v.box(x, y + h, z, x1, y + h, z1, PLANK);
  for (let c = a0; c <= a1; c++) { const up = Math.min(c - a0, a1 - c); if (long) { if (up) v.box(x, y + h, c, x1, y + h + up - 1, c, upper); v.box(x, y + h + up, c, x1, y + h + up, c, ROOF); } else { if (up) v.box(c, y + h, z, c, y + h + up - 1, z1, upper); v.box(c, y + h + up, z, c, y + h + up, z1, ROOF); } }
  v.set(mx, y + h - 1, mz, LAMP);
  for (const [side, at, dir] of [['n', z, -1], ['s', z1, 1], ['w', x, -1], ['e', x1, 1]] as const) {
    const along = side === 'n' || side === 's' ? 'x' : 'z', face = along === 'x' ? 'z' : 'x', s0 = along === 'x' ? x : z, s1 = along === 'x' ? x1 : z1, m = along === 'x' ? mx : mz, d0 = at + (dir > 0 ? 1.03 : -0.03), P = (s: number, j: number) => along === 'x' ? [s, y + j, d0] : [d0, y + j, s], C = (s: number, j: number) => along === 'x' ? [s, y + j, at] as const : [at, y + j, s] as const, is = (s: number, j: number) => v.get(...C(s, j)) === upper;
    frame(v, along === 'x' ? m : at, y + (side === door ? 0 : 2), along === 'x' ? at : m, along, 2, side === door ? 3 : 1, dir, side === door);
    for (let s = s0; s <= s1; s++) { if (half && is(s, 2)) nail(v, ...C(s, 2), face, P(s, 2.02), P(s + 1, 2.02), 0.24, 0.22, TIMBER); if (is(s, h - 1)) nail(v, ...C(s, h - 1), face, P(s, h - 0.08), P(s + 1, h - 0.08), 0.26, 0.24, TIMBER); }
    if (half) for (const [s, k] of [[s0, 1], [s1, -1]]) if (is(s, 2) && is(s, h - 1)) nail(v, ...C(s, 2), face, P(k > 0 ? s : s + 1, 2.1), P(k > 0 ? s + 0.95 : s + 0.05, h - 0.15), 0.2, 0.16, TIMBER);
    // the gable: a post up the middle and a round of light
    if ((along === 'x') !== long && peak > 1) { const c = mid + (a1 - a0) % 2 * 0.5 + 0.5; nail(v, ...C(mid, h), face, P(c, h + 0.1), P(c, h + peak + 0.4), 0.2, 0.18, TIMBER); }
  }
  { const cx = long ? x + 1.5 : x + (w >> 1) + 1.6, cz = long ? z + (d >> 1) + 1.6 : z + 1.5, top = y + h + peak + 2.1; nail(v, Math.floor(cx), y + h, Math.floor(cz), 'x', [cx, y + h + 1, cz], [cx, top, cz], 0.95, 0.95, SAND); nail(v, Math.floor(cx), y + h, Math.floor(cz), 'x', [cx, top, cz], [cx, top + 0.18, cz], 1.2, 1.2, STONE); for (const o of [-0.22, 0.22]) nail(v, Math.floor(cx), y + h, Math.floor(cz), 'x', [cx, top + 0.18, cz + o], [cx, top + 0.6, cz + o], 0.3, 0.3, ROOF); }
}
/** A thin post of wood, solid like any block. `more` is how far it goes on into what it holds. */
export function post(v: Voxels, x: number, z: number, y: number, tall: number, wide = 0.26, more = 0) { v.box(x, y, z, x, y + tall - 1, z, STEM); for (let j = 0; j < tall; j++) nail(v, x, y + j, z, 'x', [x + 0.5, y + j, z + 0.5], [x + 0.5, y + j + 1 + (j === tall - 1 ? more : 0), z + 0.5], wide, wide, TIMBER); nail(v, x, y, z, 'x', [x + 0.5, y, z + 0.5], [x + 0.5, y + 0.22, z + 0.5], wide * 1.9, wide * 1.9, STONE); }
/** A stall under a tent of cloth or a little roof of tiles, on thin posts. */
export function stall(v: Voxels, x: number, z: number, y: number, cover: number) {
  for (const [a, b] of [[0, 0], [3, 0], [0, 2], [3, 2]]) post(v, x + a, z + b, y, 3, 0.24, 0.4);
  for (let b = -1; b <= 3; b++) { const up = Math.min(b + 1, 3 - b); v.box(x, y + 3 + up, z + b, x + 3, y + 3 + up, z + b, cover); } v.box(x + 1, y, z + 1, x + 2, y, z + 1, PLANK);
}
/** A low square of steps with room for the beacon in the middle. */
export function shrine(v: Voxels, i: Island) {
  const { x, z } = i.beacon; v.box(x - 3, i.y - 1, z - 3, x + 3, i.y - 1, z + 3, SHRINE); v.box(x - 3, i.y, z - 3, x + 3, i.y + 4, z + 3, AIR); v.box(x - 1, i.y, z - 1, x + 1, i.y, z + 1, SHRINE);
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { v.box(x + a, i.y, z + b, x + a, i.y + 2, z + b, SHRINE); v.set(x + a, i.y + 3, z + b, LAMP); }
}
export const path = (v: Voxels, y: number, x0: number, z0: number, x1: number, z1: number, wide: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let t = 0; t <= n; t++) { const x = Math.round(x0 + (x1 - x0) * t / n), z = Math.round(z0 + (z1 - z0) * t / n); for (let a = -wide; a <= wide; a++) for (let b = -wide; b <= wide; b++) if (v.get(x + a, y - 1, z + b) === GRASS && hash(x + a, z + b, 5) > 0.14) v.set(x + a, y - 1, z + b, PATH); } };

