/** What people built, drawn as people build: walls of long stones and lapped boards, roofs that slope, frames round doors and windows. The rules still see blocks, and each block carries its own piece, so it all breaks as before. */
import * as B from '../sim/blocks.ts';
import type { Trim, Voxels } from '../sim/voxels.ts';
import { COPPER, FACES, IRON, MARBLE } from './tiles.ts';
type V3 = number[]; type Two = [number, number];
interface Out { pos: number[]; nor: number[]; uv: number[]; info: number[]; rim: number[]; idx: number[] }
const rnd = (a: number, b: number, c: number) => { let h = Math.imul(a * 73856093 ^ b * 19349663 ^ c * 83492791, 1274126177); h ^= h >>> 13; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function quad(out: Out, p: V3[], n: V3, uv: Two[], layer: number, light: number[]) {
  const b = out.pos.length / 3, l = Math.hypot(n[0], n[1], n[2]) || 1; for (let i = 0; i < 4; i++) { out.pos.push(p[i][0], p[i][1], p[i][2]); out.nor.push(n[0] / l * 127, n[1] / l * 127, n[2] / l * 127); out.uv.push(uv[i][0], uv[i][1]); out.info.push(layer, light[i], 0, 0); out.rim.push(0, 0, 0, 0); } out.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
}
const sheet = quad;
/** Rows for each metre, how long a piece is, how far it stands out at its foot and at its head. `up` when the grain is upright. */
interface Wall { rows: number; long: number; foot: number; head: number; layer?: number; up?: boolean }
export const WALLS: Record<number, Wall> = {
  [B.SAND]: { rows: 2, long: 1.45, foot: 0.07, head: 0.07 }, [B.SHRINE]: { rows: 2, long: 2.3, foot: 0.05, head: 0.05, layer: MARBLE }, [B.PLANK]: { rows: 4, long: 2.7, foot: 0.085, head: 0.012 }, [B.METAL]: { rows: 1, long: 2.6, foot: 0.045, head: 0.045, layer: IRON }, [B.RUST]: { rows: 1, long: 1.9, foot: 0.06, head: 0.06, layer: COPPER }, [B.HULL]: { rows: 3, long: 3.4, foot: 0.08, head: 0.012 }, [B.TIMBER]: { rows: 1, long: 99, foot: 0.09, head: 0.09, up: true },
};
/** One side of one block. `at` is its bottom left corner seen from outside; `free` says whether nothing goes on to the left and to the right; `dark` is the shade of its corners. */
export function side(out: Out, kind: number, at: V3, n: V3, right: V3, y: number, free: [boolean, boolean], dark: number[]) {
  const w = WALLS[kind], layer = w.layer ?? FACES[kind][1], w0 = right[0] * at[0] + right[2] * at[2], P = (s: number, t: number, d: number): V3 => [at[0] + right[0] * s + n[0] * d, at[1] + t, at[2] + right[2] * s + n[2] * d], shade = (s: number, t: number) => (dark[0] * (1 - s) + dark[1] * s) * (1 - t) + (dark[3] * (1 - s) + dark[2] * s) * t, deep = Math.round(n[0] * at[0] + n[2] * at[2]);
  for (let i = 0; i < w.rows; i++) {
    const row = y * w.rows + i, off = ((row & 1) * 0.5 + rnd(row, deep, 3) * 0.22) * w.long, t0 = i / w.rows, t1 = (i + 1) / w.rows, gap = w.up ? 0 : 0.028;
    for (let k = Math.floor((w0 - off) / w.long); k * w.long + off < w0 + 1 - 1e-3; k++) {
      const a = k * w.long + off, b = a + w.long, real0 = a > w0 - 1e-3, real1 = b < w0 + 1 + 1e-3; let s0 = Math.max(0, a - w0), s1 = Math.min(1, b - w0); if (s1 - s0 < 0.015) continue;
      const id = rnd(k, row, deep), d = (id - 0.5) * (w.foot === w.head ? 0.03 : 0.012), foot = w.foot + d, head = w.head + d * 0.4, end0 = !real0 && free[0], end1 = !real1 && free[1]; if (end0) s0 -= foot; if (end1) s1 += foot;
      const g0 = real0 || end0 ? gap : 0, g1 = real1 || end1 ? gap : 0, lap = w.foot !== w.head, f0 = s0 + g0, f1 = s1 - g1, b0 = t0 + (lap || w.up ? 0 : gap), b1 = t1 - (lap || w.up ? 0 : gap), u = (s: number, t: number): Two => w.up ? [at[1] + t, w0 + s] : [w0 + s + id * 9, lap ? row * 0.5 + (t - t0) * 1.96 + 0.01 : at[1] + t + id * 5], L = (s: number, t: number) => shade(Math.max(0, Math.min(1, s)), t) * (0.9 + id * 0.1);
      quad(out, [P(f0, b0, foot), P(f1, b0, foot), P(f1, b1, head), P(f0, b1, head)], [n[0], lap ? 0.12 : 0, n[2]], [u(f0, b0), u(f1, b0), u(f1, b1), u(f0, b1)], layer, [L(f0, b0), L(f1, b0), L(f1, b1), L(f0, b1)]);
      const edge = (p: V3[], m: V3, k2: number, q: Two[]) => quad(out, p, m, q, layer, [0.5, 1, 1, 0.5].map((e) => e * k2 * L((s0 + s1) / 2, (t0 + t1) / 2)));
      if (!w.up) edge([P(s0, t0, 0), P(s1, t0, 0), P(f1, b0, foot), P(f0, b0, foot)].map((p) => p), [n[0] * 0.5, -1, n[2] * 0.5], 0.6, [u(s0, t0), u(s1, t0), u(f1, b0), u(f0, b0)]);
      if (!lap && !w.up) edge([P(f0, b1, head), P(f1, b1, head), P(s1, t1, 0), P(s0, t1, 0)], [n[0] * 0.6, 1, n[2] * 0.6], 1, [u(f0, b1), u(f1, b1), u(s1, t1), u(s0, t1)]);
      if (g0 || end0) edge([P(s0, t0, 0), P(f0, b0, foot), P(f0, b1, head), P(s0, t1, 0)], [n[0] * 0.6 - right[0], 0, n[2] * 0.6 - right[2]], 0.85, [u(s0, t0), u(f0, b0), u(f0, b1), u(s0, t1)]);
      if (g1 || end1) edge([P(f1, b0, foot), P(s1, t0, 0), P(s1, t1, 0), P(f1, b1, head)], [n[0] * 0.6 + right[0], 0, n[2] * 0.6 + right[2]], 0.85, [u(f1, b0), u(s1, t0), u(s1, t1), u(f1, b1)]);
    }
  }
}
// ---- roofs
export const isRoof = (k: number) => k === B.ROOF || k === B.CLOTH;
const THICK = 0.2, LIP = 0.075, OVER = 0.36;
/** A piece of roof with the sky above it, or below it in a house that stands on its head: a sheet that follows its neighbours up or down, with rows of tiles if it is not cloth. */
export function roof(v: Voxels, x: number, y: number, z: number, kind: number, light: number, out: Out, flip = false) {
  const f = flip ? -1 : 1, quad = (o: Out, p: V3[], n: V3, uv: Two[], l: number, k: number[]) => { if (!flip) { sheet(o, p, n, uv, l, k); return; } const m = p.map((q) => [q[0], 2 * y + 1 - q[1], q[2]]); sheet(o, m.reverse(), [n[0], -n[1], n[2]], [...uv].reverse(), l, [...k].reverse()); };
  const top = (a: number, c: number) => { for (const d of [1, 0, -1]) if (v.get(x + a, y + d * f, z + c) === kind && !isRoof(v.get(x + a, y + (d + 1) * f, z + c))) return d; return null; };
  const profile = (l: number | null, r: number | null) => { const a = l ?? Math.max(-1, Math.min(1, -(r ?? 0))), b = r ?? Math.max(-1, Math.min(1, -(l ?? 0))); return [a / 2, a < 0 && b < 0 ? 0 : (a + b) / 4, b / 2]; };
  const west = top(-1, 0), east = top(1, 0), north = top(0, -1), south = top(0, 1), px = profile(west, east), pz = profile(north, south), base = y + (kind === B.CLOTH ? 0.72 : 0.86), xs = [0, 0.5, 1], zs = [0, 0.5, 1], steepX = Math.abs(px[2] - px[0]) + Math.abs(px[1] - px[0]) > Math.abs(pz[2] - pz[0]) + Math.abs(pz[1] - pz[0]);
  if (west === null) xs[0] = -OVER; if (east === null) xs[2] = 1 + OVER; if (north === null) zs[0] = -OVER; if (south === null) zs[2] = 1 + OVER;
  // past the edge the sheet goes on with the slope it had
  const hx = xs.map((q, i) => i === 1 ? px[1] : px[i] + (q < 0 ? (px[0] - px[1]) * 2 * OVER : q > 1 ? (px[2] - px[1]) * 2 * OVER : 0)), hz = zs.map((q, i) => i === 1 ? pz[1] : pz[i] + (q < 0 ? (pz[0] - pz[1]) * 2 * OVER : q > 1 ? (pz[2] - pz[1]) * 2 * OVER : 0));
  const S = (i: number, k: number, d = 0): V3 => [x + xs[i], base + hx[i] + hz[k] + d, z + zs[k]], layer = FACES[kind][0], wood = FACES[kind === B.CLOTH ? B.CLOTH : B.TIMBER][1], open = !v.get(x, y - f, z), all = (l: number) => [l, l, l, l];
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
    const sx = (hx[i + 1] - hx[i]) / (xs[i + 1] - xs[i]), sz = (hz[k + 1] - hz[k]) / (zs[k + 1] - zs[k]), n = [-sx, 1, -sz], ring: Two[] = [[i, k + 1], [i + 1, k + 1], [i + 1, k], [i, k]], across = steepX ? z * 2 + k : x * 2 + i, row = steepX ? x * 2 + i : z * 2 + k, tile = Math.floor((across + (row & 1)) / 2), id = rnd(tile, row, y), flat = kind === B.CLOTH, slope = steepX ? sx : sz, low = slope > 0 ? 0 : 1;
    // the lower edge of each row of tiles lies over the next one
    const lift = (a: number, b: number) => flat ? 0 : ((steepX ? a - i : b - k) === low ? LIP : 0), u = (a: number, b: number): Two => flat ? steepX ? [z + zs[b], x + xs[a]] : [x + xs[a], z + zs[b]] : steepX ? [z + zs[b] + id * 7, x + xs[a] + id * 3] : [x + xs[a] + id * 7, z + zs[b] + id * 3], cut = (a: number, b: number) => { const e = steepX ? z * 2 + b : x * 2 + a; return flat || ((e + row) & 1) ? 1 : 0.62; };
    quad(out, ring.map(([a, b]) => S(a, b, lift(a, b))), n, ring.map(([a, b]) => u(a, b)), layer, ring.map(([a, b]) => light * cut(a, b) * (flat ? 1 : 0.86 + id * 0.14)));
    if (!flat && Math.abs(slope) > 0.05) { const e = steepX ? [[i + low, low ? k + 1 : k], [i + low, low ? k : k + 1]] : [[low ? i : i + 1, k + low], [low ? i + 1 : i, k + low]], h = LIP; quad(out, [S(e[0][0], e[0][1], -0.06), S(e[1][0], e[1][1], -0.06), S(e[1][0], e[1][1], h), S(e[0][0], e[0][1], h)], steepX ? [low ? 1 : -1, 0.2, 0] : [0, 0.2, low ? 1 : -1], [u(e[0][0], e[0][1]), u(e[1][0], e[1][1]), u(e[1][0], e[1][1]), u(e[0][0], e[0][1])], layer, all(light * 0.55)); }
    if (open || xs[i] < 0 || xs[i + 1] > 1 || zs[k] < 0 || zs[k + 1] > 1) quad(out, [ring[3], ring[2], ring[1], ring[0]].map(([a, b]) => S(a, b, -THICK)), [sx, -1, sz], [ring[3], ring[2], ring[1], ring[0]].map(([a, b]) => [x + xs[a], z + zs[b]] as Two), flat ? layer : FACES[B.PLANK][1], all(0.62));
  }
  // the edge of the sheet, and the wall that closes the triangle under it
  const below = v.get(x, y - f, z), fill = below && !isRoof(below) ? FACES[WALLS[below] || below === B.PLASTER ? below : B.TIMBER][1] : -1;
  const rims: [number | null, V3, Two[]][] = [[east, [1, 0, 0], [[2, 2], [2, 1], [2, 0]]], [west, [-1, 0, 0], [[0, 0], [0, 1], [0, 2]]], [south, [0, 0, 1], [[0, 2], [1, 2], [2, 2]]], [north, [0, 0, -1], [[2, 0], [1, 0], [0, 0]]]];
  for (const [there, n, e] of rims) { if (there !== null) continue; for (let q = 0; q < 2; q++) { const a = e[q], b = e[q + 1], pa = S(a[0], a[1]), pb = S(b[0], b[1]), along = (p: V3) => n[0] ? p[2] : p[0]; quad(out, [S(a[0], a[1], -THICK - 0.05), S(b[0], b[1], -THICK - 0.05), S(b[0], b[1], 0.07), S(a[0], a[1], 0.07)], n, [[along(pa), 0.02], [along(pb), 0.02], [along(pb), 0.3], [along(pa), 0.3]], wood, all(0.95));
    if (fill >= 0 && !v.get(x + n[0], y, z + n[2])) { const i = (p: V3): V3 => [Math.max(x, Math.min(x + 1, p[0])), p[1] - 0.02, Math.max(z, Math.min(z + 1, p[2]))], ia = i(pa), ib = i(pb); quad(out, [[ia[0], y, ia[2]], [ib[0], y, ib[2]], ib, ia], n, [[along(ia), y], [along(ib), y], [along(ib), ib[1]], [along(ia), ia[1]]], fill, all(0.8)); } } }
}
// ---- frames, beams, shutters
/** A straight piece of wood or stone from one point to another. */
export function trim(t: Trim, out: Out) {
  const d = [0, 1, 2].map((i) => t.q[i] - t.p[i]), l = Math.hypot(d[0], d[1], d[2]), u = d.map((c) => c / l), n = t.face === 'x' ? [1, 0, 0] : [0, 0, 1], s = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], layer = FACES[t.kind][1], C = (a: number, b: number, c: number): V3 => [0, 1, 2].map((i) => t.p[i] + d[i] * a + s[i] * b * t.w / 2 + n[i] * c * t.d / 2);
  const face = (c: V3[], m: V3, w: number, h: number, k: number) => { const e1 = [0, 1, 2].map((i) => c[1][i] - c[0][i]), e2 = [0, 1, 2].map((i) => c[3][i] - c[0][i]), x = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], o = t.p[0] * 3 + t.p[2] * 5 + t.p[1]; const uv: Two[] = [[o, o], [o + w, o], [o + w, o + h], [o, o + h]]; if (x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0) { c = [c[1], c[0], c[3], c[2]]; [uv[0], uv[1], uv[2], uv[3]] = [uv[1], uv[0], uv[3], uv[2]]; } quad(out, c, m, uv, layer, [k, k, k, k]); };
  for (const c of [-1, 1]) face([C(0, -1, c), C(1, -1, c), C(1, 1, c), C(0, 1, c)], n.map((q) => q * c), l, t.w, 1); for (const b of [-1, 1]) face([C(0, b, -1), C(1, b, -1), C(1, b, 1), C(0, b, 1)], s.map((q) => q * b), l, t.d, 0.85); for (const a of [0, 1]) face([C(a, -1, -1), C(a, 1, -1), C(a, 1, 1), C(a, -1, 1)], u.map((q) => q * (a ? 1 : -1)), t.w, t.d, 0.8);
}
