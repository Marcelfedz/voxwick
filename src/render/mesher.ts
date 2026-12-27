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
const W = CHUNK + 1, H = SY + 1, corner = new Float32Array(W * W * H * 6), stamp = new Int32Array(W * W * H); let run = 0;
/** `info` is, per corner: which picture, how dark, how much it glows, how much it sways. `rim` says which of the four edges are bare. */
export function mesh(v: Voxels, chunk: number): { solid: Shape; plants: Shape } {
  const x0 = (chunk % (SX / CHUNK)) * CHUNK, z0 = Math.floor(chunk / (SX / CHUNK)) * CHUNK, out = new Pen(), green = new Pen(); run++;
  /** Where a corner of the grid really is, and which way the ground faces there. */
  const at = (x: number, y: number, z: number) => {
    const i = ((z - z0) * W + x - x0) * H + y, o = i * 6; if (stamp[i] === run) return o; stamp[i] = run; let n = 0, gx = 0, gy = 0, gz = 0, soft = 9, rough = 9, level = 1;
    for (let a = -1; a < 1; a++) for (let b = -1; b < 1; b++) for (let c = -1; c < 1; c++) { const k = v.get(x + a, y + b, z + c); if (!k) continue; n++; gx += a * 2 + 1; gy += b * 2 + 1; gz += c * 2 + 1; soft = Math.min(soft, SOFT[k]); rough = Math.min(rough, ROUGH[k]); level = Math.min(level, LEVEL[k]); }
    const q = soft * (4 - n) / 16, lim = (t: number) => Math.max(-0.34, Math.min(0.34, t)); corner[o] = x + lim(gx * q) + (rnd(x, y, z, 1) - 0.5) * 2 * rough; corner[o + 1] = y + lim(gy * q) + (rnd(x, y, z, 2) - 0.5) * 1.6 * rough * level; corner[o + 2] = z + lim(gz * q) + (rnd(x, y, z, 3) - 0.5) * 2 * rough;
    const l = soft ? Math.hypot(gx, gy, gz) : 0; corner[o + 3] = l ? -gx / l : 0; corner[o + 4] = l ? -gy / l : 0; corner[o + 5] = l ? -gz / l : 0; return o;
  };
  for (let z = z0; z < z0 + CHUNK; z++) for (let x = x0; x < x0 + CHUNK; x++) for (let y = 0; y < SY; y++) {
    const kind = v.get(x, y, z); if (!kind) continue; const glow = KINDS[kind].glow ?? 0, soft = SOFT[kind] > 0;
    for (let f = 0; f < 6; f++) {
      const [n, corners] = SIDES[f], a = x + n[0], b = y + n[1], c = z + n[2]; if (v.get(a, b, c)) continue;
      const base = out.pos.length / 3, dark: number[] = [], s = f < 2 ? [1, 2] : f < 4 ? [0, 2] : [0, 1], [right, up] = ALONG[f];
      for (let q = 0; q < 4; q++) {
        const p = corners[q], d1 = [0, 0, 0], d2 = [0, 0, 0]; d1[s[0]] = p[s[0]] * 2 - 1; d2[s[1]] = p[s[1]] * 2 - 1;
        const e = v.get(a + d1[0], b + d1[1], c + d1[2]) ? 1 : 0, g = v.get(a + d2[0], b + d2[1], c + d2[2]) ? 1 : 0, h = v.get(a + d1[0] + d2[0], b + d1[1] + d2[1], c + d1[2] + d2[2]) ? 1 : 0, o = at(x + p[0], y + p[1], z + p[2]);
        dark.push(SHADE[e && g ? 0 : 3 - e - g - h]); out.pos.push(corner[o], corner[o + 1], corner[o + 2]);
        let nx = n[0], ny = n[1], nz = n[2]; if (soft && kind !== B.CRYSTAL) { nx += corner[o + 3] * 3; ny += corner[o + 4] * 3; nz += corner[o + 5] * 3; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; } out.nor.push(nx * 127, ny * 127, nz * 127);
        // pictures run on from block to block: they follow the place in the world
        const wx = x + p[0], wy = y + p[1], wz = z + p[2]; out.uv.push(right[0] * wx + right[1] * wy + right[2] * wz, up[0] * wx + up[1] * wy + up[2] * wz);
        out.info.push(FACES[kind][f === 2 ? 0 : f === 3 ? 2 : 1], glow ? 1 : dark[q], glow, 0);
      }
      // which edges of this face are bare: left, right, bottom, top
      const bare = soft ? [0, 0, 0, 0] : [right.map((q) => -q), right, up.map((q) => -q), up].map((d) => v.get(x + d[0], y + d[1], z + d[2]) || v.get(a + d[0], b + d[1], c + d[2]) ? 0 : 255); for (let q = 0; q < 4; q++) out.rim.push(...bare);
      if (dark[0] + dark[2] > dark[1] + dark[3]) out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else out.idx.push(base, base + 1, base + 3, base + 1, base + 2, base + 3);
      const crop = f === 2 ? GROWS[kind] : undefined, light = (dark[0] + dark[1] + dark[2] + dark[3]) / 4;
      if (crop) { const [picture, many, tall, wide] = crop, thick = rnd(x >> 2, 0, z >> 2, 5) * 0.8 + rnd(x, 1, z, 6) * 0.7; for (let i = 0; i < Math.round(many * thick); i++) { const u = rnd(x, i, z, 7), w = rnd(x, i, z, 8), o00 = at(x, y + 1, z), o10 = at(x + 1, y + 1, z), o01 = at(x, y + 1, z + 1), o11 = at(x + 1, y + 1, z + 1), mix = (k: number) => (corner[o00 + k] * (1 - u) + corner[o10 + k] * u) * (1 - w) + (corner[o01 + k] * (1 - u) + corner[o11 + k] * u) * w, r = rnd(x, i, z, 9) * 6.28, h = tall * (0.55 + rnd(x, i, z, 10) * 0.9); green.blade(mix(0), mix(1) - 0.02, mix(2), Math.cos(r), Math.sin(r), h, h * 0.45 * (rnd(x, i, z, 11) - 0.5), wide, picture, light, glow, rnd(x, i, z, 12) * 0.98 + 0.01); } }
      if (kind === B.LEAF || kind === B.BLOSSOM || kind === B.PINE || kind === B.FROND) for (let i = 0; i < 2; i++) { const r = rnd(x * 7 + f, y, z, i) * 6.28, u = rnd(x, y * 7 + f, z, i + 3), w = rnd(x, y, z * 7 + f, i + 5), p = [0, 1, 2].map((k) => corners[0][k] + right[k] * u + up[k] * w), tilt = [n[0] * 0.6 + (rnd(x, y, z, r + 1) - 0.5) * 0.9, n[1] * 0.6 - 0.12, n[2] * 0.6 + (rnd(x, y, z, r + 2) - 0.5) * 0.9]; green.blade(x + p[0] - n[0] * 0.24, y + p[1] - n[1] * 0.24, z + p[2] - n[2] * 0.24, Math.cos(r), Math.sin(r), 0.62, 0.1, 0.17, kind === B.LEAF ? PETAL : kind === B.PINE ? NEEDLES : kind === B.FROND ? LEAVES : PETAL + 1, light, 0, rnd(x, y, z, i + f * 3) * 0.98 + 0.01, tilt); }
    }
  }
  return { solid: out.done(), plants: green.done() };
}
