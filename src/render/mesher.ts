/**
 * Turns one column of the world into triangles. The rules of the game see blocks; the eye should not.
 * Every corner of the grid is moved according to the eight blocks round it, so steps of earth, leaves and tiles become slopes, and built things keep straight edges.
 */
import * as B from '../sim/blocks.ts';
import { KINDS } from '../sim/blocks.ts';
import { CHUNK, SX, SY, type Voxels } from '../sim/voxels.ts';
import { BLADE, FACES, FERN, LEAVES, NEEDLES, PETAL } from './tiles.ts';
// normal, then the four corners seen from outside, counter-clockwise from the bottom left
const SIDES: [number[], number[][]][] = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];
/** The directions of the picture on each side: to the right and up. */
const ALONG = SIDES.map(([, c]) => [[0, 1, 2].map((k) => c[1][k] - c[0][k]), [0, 1, 2].map((k) => c[3][k] - c[0][k])]);
const SHADE = [0.36, 0.6, 0.82, 1];
/** How much of a slope a kind makes of its steps, and how uneven its corners are. What is not here is built, and stays square. */
const SOFT = new Float32Array(64), ROUGH = new Float32Array(64), LEVEL = new Float32Array(64).fill(1);
for (const [k, s, r] of [[B.GRASS, 1, 0.24], [B.PATH, 1, 0.24], [B.DIRT, 1, 0.1], [B.STONE, 1, 0.2], [B.CORE, 1, 0.16], [B.LEAF, 1.15, 0.26], [B.BLOSSOM, 1.15, 0.26], [B.ROOF, 1, 0], [B.CLOTH, 0.9, 0], [B.LOG, 0.9, 0.05], [B.CRYSTAL, 1.2, 0.12], [B.SNOW, 1, 0.2], [B.GLACIER, 1.1, 0.16], [B.PINE, 1.1, 0.14], [B.BONE, 0.95, 0.03], [B.SAIL, 0.9, 0.05], [B.ICE, 0.6, 0], [B.MOSS, 1, 0.24], [B.ROOT, 1.05, 0.14], [B.FROND, 1.15, 0.28], [B.MUSH, 1.2, 0.04], [B.GIRDER, 0.95, 0]] as const) { SOFT[k] = s; ROUGH[k] = r; }
LEVEL[B.GRASS] = LEVEL[B.PATH] = LEVEL[B.SNOW] = LEVEL[B.MOSS] = 0.25;
/** `level` keeps the ups and downs small where people walk. */
export const soften = (kind: number, soft: number, rough: number, level = 1) => { SOFT[kind] = soft; ROUGH[kind] = rough; LEVEL[kind] = level; };
/** What grows on top of a kind: picture, how many, how tall, how wide. */
const GROWS: Record<number, [number, number, number, number]> = { [B.GRASS]: [BLADE, 10, 0.27, 0.042], [B.MOSS]: [FERN, 7, 0.46, 0.06] };
export const grows = (kind: number, picture: number, many: number, tall: number, wide: number) => { GROWS[kind] = [picture, many, tall, wide]; };
const rnd = (x: number, y: number, z: number, s: number) => { let h = Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791 ^ s * 2654435761, 1274126177); h ^= h >>> 13; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export interface Shape { pos: Float32Array; nor: Int8Array; uv: Float32Array; info: Float32Array; rim: Uint8Array; idx: Uint32Array }
class Pen {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; info: number[] = []; rim: number[] = []; idx: number[] = [];
  done(): Shape { return { pos: new Float32Array(this.pos), nor: new Int8Array(this.nor), uv: new Float32Array(this.uv), info: new Float32Array(this.info), rim: new Uint8Array(this.rim), idx: new Uint32Array(this.idx) }; }
  /** One blade: a triangle that can be seen from both sides, lit as if it were the ground. */
  blade(x: number, y: number, z: number, dx: number, dz: number, tall: number, lean: number, wide: number, picture: number, light: number, glow: number, tone: number, n: number[] = [0, 1, 0]) {
    const b = this.pos.length / 3; this.pos.push(x - dx * wide, y, z - dz * wide, x + dx * wide, y, z + dz * wide, x - dz * lean + n[0] * tall, y + n[1] * tall, z + dx * lean + n[2] * tall);
    for (let i = 0; i < 3; i++) { this.nor.push(n[0] * 127, n[1] * 127, n[2] * 127); this.uv.push(tone, i === 2 ? 0.98 : 0.02); this.info.push(picture, light * (i === 2 ? 1 : 0.62), glow, i === 2 ? 1 : 0); this.rim.push(0, 0, 0, 0); } this.idx.push(b, b + 1, b + 2, b, b + 2, b + 1);
  }
}
/** Leaves and thin trunks do not fill their block, so the block next to them is drawn as if they were not there. */
const LEAFY: Record<number, number> = { [B.LEAF]: PETAL, [B.BLOSSOM]: PETAL + 1, [B.PINE]: NEEDLES, [B.FROND]: LEAVES }, THIN = new Uint8Array(64); for (const k of [B.LOG, ...Object.keys(LEAFY).map(Number)]) THIN[k] = 1;
/** A ball of twenty faces, each cut in four. */
const BALL = (() => { const t = (1 + Math.sqrt(5)) / 2, p = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((q) => q.map((c) => c / Math.hypot(1, t))), mid = new Map<string, number>(), half = (a: number, b: number) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let i = mid.get(k); if (i === undefined) { const m = p[a].map((c, n) => c + p[b][n]), l = Math.hypot(...m); i = p.push(m.map((c) => c / l)) - 1; mid.set(k, i); } return i; }, f: number[][] = [];
  for (const [a, b, c] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]) { const x = half(a, b), y = half(b, c), z = half(c, a); f.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } return { p, f }; })();
/** A round tuft of leaves. What faces the inside of the crown is left out. */
function tuft(v: Voxels, x: number, y: number, z: number, kind: number, out: Pen, green: Pen) {
  const leaf = (a: number, b: number, c: number) => LEAFY[v.get(a, b, c)] !== undefined, open = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter(([a, b, c]) => !leaf(x + a, y + b, z + c)); if (!open.length) return; const near = 6 - open.length; if ((x + y + z) & 1 && near > 1) return;
  let gx = 0, gy = 0, gz = 0, deep = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) if (leaf(x + a, y + b, z + c)) { gx -= a; gy -= b; gz -= c; if (b > 0) deep++; } const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
  const pine = kind === B.PINE, r = (near < 2 ? 0.75 : pine ? 1.0 : 1.18) + rnd(x, y, z, 21) * 0.28, cx = x + 0.5 + (rnd(x, y, z, 22) - 0.5) * 0.5, cy = y + 0.5 + (rnd(x, y, z, 23) - 0.5) * 0.4, cz = z + 0.5 + (rnd(x, y, z, 24) - 0.5) * 0.5, shade = Math.max(0.34, 1 - deep * 0.014), at = new Map<number, number>(), layer = FACES[kind][0];
  const put = (i: number) => { let n = at.get(i); if (n !== undefined) return n; const [a, b, c] = BALL.p[i], w = r * (0.92 + rnd(x * 5 + i, y, z, 25) * 0.16), px = cx + a * w, py = cy + b * w * (pine ? 0.7 : 0.88), pz = cz + c * w; let nx = a + gx * 0.9, ny = b + gy * 0.9, nz = c + gz * 0.9; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q; n = out.pos.length / 3; out.pos.push(px, py, pz); out.nor.push(nx * 127, ny * 127, nz * 127); out.uv.push(px + pz * 0.7, py * 1.2 + pz * 0.3); out.info.push(layer, shade * (0.72 + (b + 1) * 0.14), 0, 0); out.rim.push(0, 0, 0, 0); at.set(i, n); return n; };
  BALL.f.forEach(([a, b, c], i) => { const mx = (BALL.p[a][0] + BALL.p[b][0] + BALL.p[c][0]) / 3, my = (BALL.p[a][1] + BALL.p[b][1] + BALL.p[c][1]) / 3, mz = (BALL.p[a][2] + BALL.p[b][2] + BALL.p[c][2]) / 3; if (mx * gx + my * gy + mz * gz < -0.45 && near > 2) return; out.idx.push(put(a), put(b), put(c));
    // small leaves lie on it like scales and break the outline
    if (i % 3 || mx * gx + my * gy + mz * gz < -0.1) return; const s = rnd(x * 3 + i, y, z, 26), t = s * 6.28, n = [mx * 0.5 + Math.cos(t) * 0.6, my * 0.5 + (pine ? -0.35 : 0.1), mz * 0.5 + Math.sin(t) * 0.6]; green.blade(cx + mx * r * 1.0, cy + my * r * 0.86, cz + mz * r * 1.0, -Math.sin(t), Math.cos(t), pine ? 0.42 : 0.34, 0, pine ? 0.05 : 0.1, LEAFY[kind], Math.min(1, shade * (0.85 + my * 0.2)), 0, s * 0.98 + 0.01, n); });
}
/** A trunk, a bough or a post: round pieces that join the middle of one block to the next, wider where they meet the ground. */
function bough(v: Voxels, x: number, y: number, z: number, out: Pen) {
  const log = (a: number, b: number, c: number) => v.get(a, b, c) === B.LOG, thick = (a: number, b: number, c: number) => { let n = 0; while (n < 7 && log(a, b - n - 1, c)) n++; const side = !n && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([i, k]) => log(a + i, b - 1, c + k)); return side ? 0.2 : 0.34 - n * 0.016; };
  const mid = (a: number, b: number, c: number) => [a + 0.5 + (rnd(a, b, c, 31) - 0.5) * 0.16, b + 0.5, c + 0.5 + (rnd(a, b, c, 32) - 0.5) * 0.16], p = mid(x, y, z), r = thick(x, y, z), layer = FACES[B.LOG][1];
  const tube = (a: number[], ra: number, b: number[], rb: number, flare = false) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = d.map((q) => q / l), s = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], e = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], el = Math.hypot(...e), /** Upright pieces share level rings, so one ends exactly where the next begins. */ up = Math.abs(u[1]) > 0.5, f = up ? [0, 0, -Math.sign(u[1])] : e.map((q) => q / el), g = up ? [-1, 0, 0] : [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], base = out.pos.length / 3;
    for (let i = 0; i <= 9; i++) { const t = i / 9 * Math.PI * 2, c = Math.cos(t), n = Math.sin(t); for (const [o, w, end] of [[a, ra, 0], [b, rb * (flare ? 1 + 0.4 * Math.max(0, Math.sin(t * 3 + x)) : 1), 1]] as const) { const q = f.map((k, j) => k * c + g[j] * n); out.pos.push(o[0] + q[0] * w, o[1] + q[1] * w, o[2] + q[2] * w); out.nor.push(q[0] * 127, q[1] * 127, q[2] * 127); out.uv.push(i / 9 * 2, end * l + y); out.info.push(layer, flare && end ? 0.6 : 0.92, 0, 0); out.rim.push(0, 0, 0, 0); } } for (let i = 0; i < 9; i++) { const k = base + i * 2; out.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } };
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if ((b > 0 || (b === 0 && (a > 0 || (a === 0 && c > 0)))) && log(x + a, y + b, z + c)) { const flat = Math.abs(a) + Math.abs(b) + Math.abs(c); if (flat > 1 && ((a && log(x + a, y, z)) || (b && log(x, y + b, z)) || (c && log(x, y, z + c)))) continue; tube(p, r, mid(x + a, y + b, z + c), thick(x + a, y + b, z + c)); }
  let turns = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if ((a || c) && log(x + a, y + b, z + c)) turns = true;
  if (turns) { const ball = out.pos.length / 3; for (const [a, b, c] of BALL.p) { out.pos.push(p[0] + a * r, p[1] + b * r, p[2] + c * r); out.nor.push(a * 127, b * 127, c * 127); out.uv.push(a + 0.5, y + 0.5 + b * r); out.info.push(layer, 0.92, 0, 0); out.rim.push(0, 0, 0, 0); } for (const [a, b, c] of BALL.f) out.idx.push(ball + a, ball + b, ball + c); } // it closes the elbows
  if (!log(x, y - 1, z) && v.get(x, y - 1, z) && !THIN[v.get(x, y - 1, z)]) tube(p, r, [p[0], y - 0.08, p[2]], r * 1.75, true); if (!log(x, y + 1, z) && v.get(x, y + 1, z) && !THIN[v.get(x, y + 1, z)]) tube(p, r, [p[0], y + 1.02, p[2]], r * 1.15);
}
const W = CHUNK + 1, H = SY + 1, corner = new Float32Array(W * W * H * 6), stamp = new Int32Array(W * W * H); let run = 0;
/** `info` is, per corner: which picture, how dark, how much it glows, how much it sways. `rim` says which of the four edges are bare. */
export function mesh(v: Voxels, chunk: number): { solid: Shape; plants: Shape } {
  const x0 = (chunk % (SX / CHUNK)) * CHUNK, z0 = Math.floor(chunk / (SX / CHUNK)) * CHUNK, out = new Pen(), green = new Pen(); run++;
  /** The block that fills a place, if any does. */ const full = (x: number, y: number, z: number) => { const k = v.get(x, y, z); return THIN[k] ? 0 : k; };
  /** Where a corner of the grid really is, and which way the ground faces there. */
  const at = (x: number, y: number, z: number) => {
    const i = ((z - z0) * W + x - x0) * H + y, o = i * 6; if (stamp[i] === run) return o; stamp[i] = run; let n = 0, gx = 0, gy = 0, gz = 0, soft = 9, rough = 9, level = 1;
    for (let a = -1; a < 1; a++) for (let b = -1; b < 1; b++) for (let c = -1; c < 1; c++) { const k = full(x + a, y + b, z + c); if (!k) continue; n++; gx += a * 2 + 1; gy += b * 2 + 1; gz += c * 2 + 1; soft = Math.min(soft, SOFT[k]); rough = Math.min(rough, ROUGH[k]); level = Math.min(level, LEVEL[k]); }
    const q = soft * (4 - n) / 16, lim = (t: number) => Math.max(-0.34, Math.min(0.34, t)); corner[o] = x + lim(gx * q) + (rnd(x, y, z, 1) - 0.5) * 2 * rough; corner[o + 1] = y + lim(gy * q) + (rnd(x, y, z, 2) - 0.5) * 1.6 * rough * level; corner[o + 2] = z + lim(gz * q) + (rnd(x, y, z, 3) - 0.5) * 2 * rough;
    const l = soft ? Math.hypot(gx, gy, gz) : 0; corner[o + 3] = l ? -gx / l : 0; corner[o + 4] = l ? -gy / l : 0; corner[o + 5] = l ? -gz / l : 0; return o;
  };
  for (let z = z0; z < z0 + CHUNK; z++) for (let x = x0; x < x0 + CHUNK; x++) for (let y = 0; y < SY; y++) {
    const kind = v.get(x, y, z); if (!kind) continue; if (kind === B.LOG) { bough(v, x, y, z, out); continue; } if (THIN[kind]) { tuft(v, x, y, z, kind, out, green); continue; } const glow = KINDS[kind].glow ?? 0, soft = SOFT[kind] > 0;
    for (let f = 0; f < 6; f++) {
      const [n, corners] = SIDES[f], a = x + n[0], b = y + n[1], c = z + n[2]; if (full(a, b, c)) continue;
      const base = out.pos.length / 3, dark: number[] = [], s = f < 2 ? [1, 2] : f < 4 ? [0, 2] : [0, 1], [right, up] = ALONG[f];
      for (let q = 0; q < 4; q++) {
        const p = corners[q], d1 = [0, 0, 0], d2 = [0, 0, 0]; d1[s[0]] = p[s[0]] * 2 - 1; d2[s[1]] = p[s[1]] * 2 - 1;
        const e = full(a + d1[0], b + d1[1], c + d1[2]) ? 1 : 0, g = full(a + d2[0], b + d2[1], c + d2[2]) ? 1 : 0, h = full(a + d1[0] + d2[0], b + d1[1] + d2[1], c + d1[2] + d2[2]) ? 1 : 0, o = at(x + p[0], y + p[1], z + p[2]);
        dark.push(SHADE[e && g ? 0 : 3 - e - g - h]); out.pos.push(corner[o], corner[o + 1], corner[o + 2]);
        let nx = n[0], ny = n[1], nz = n[2]; if (soft && kind !== B.CRYSTAL) { nx += corner[o + 3] * 3; ny += corner[o + 4] * 3; nz += corner[o + 5] * 3; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; } out.nor.push(nx * 127, ny * 127, nz * 127);
        // pictures run on from block to block: they follow the place in the world
        const wx = x + p[0], wy = y + p[1], wz = z + p[2]; out.uv.push(right[0] * wx + right[1] * wy + right[2] * wz, up[0] * wx + up[1] * wy + up[2] * wz);
        out.info.push(FACES[kind][f === 2 ? 0 : f === 3 ? 2 : 1], glow ? 1 : dark[q], glow, 0);
      }
      // which edges of this face are bare: left, right, bottom, top
      const bare = soft ? [0, 0, 0, 0] : [right.map((q) => -q), right, up.map((q) => -q), up].map((d) => full(x + d[0], y + d[1], z + d[2]) || full(a + d[0], b + d[1], c + d[2]) ? 0 : 255); for (let q = 0; q < 4; q++) out.rim.push(...bare);
      if (dark[0] + dark[2] > dark[1] + dark[3]) out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else out.idx.push(base, base + 1, base + 3, base + 1, base + 2, base + 3);
      const crop = f === 2 ? GROWS[kind] : undefined, light = (dark[0] + dark[1] + dark[2] + dark[3]) / 4;
      if (crop) { const [picture, many, tall, wide] = crop, thick = rnd(x >> 2, 0, z >> 2, 5) * 0.8 + rnd(x, 1, z, 6) * 0.7; for (let i = 0; i < Math.round(many * thick); i++) { const u = rnd(x, i, z, 7), w = rnd(x, i, z, 8), o00 = at(x, y + 1, z), o10 = at(x + 1, y + 1, z), o01 = at(x, y + 1, z + 1), o11 = at(x + 1, y + 1, z + 1), mix = (k: number) => (corner[o00 + k] * (1 - u) + corner[o10 + k] * u) * (1 - w) + (corner[o01 + k] * (1 - u) + corner[o11 + k] * u) * w, r = rnd(x, i, z, 9) * 6.28, h = tall * (0.55 + rnd(x, i, z, 10) * 0.9); green.blade(mix(0), mix(1) - 0.02, mix(2), Math.cos(r), Math.sin(r), h, h * 0.45 * (rnd(x, i, z, 11) - 0.5), wide, picture, light, glow, rnd(x, i, z, 12) * 0.98 + 0.01); } }
    }
  }
  return { solid: out.done(), plants: green.done() };
}
