/** One map of steps towards Wick, shared by everyone on foot: each standing place knows how far it is from him. */
import { LAVA, WATER } from './blocks.ts';
import { SX, SY, SZ, type Voxels } from './voxels.ts';
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export class Nav {
  private far = new Uint16Array(SX * SY * SZ); private stamp = new Uint16Array(SX * SY * SZ); private run = 0; private queue = new Int32Array(30000);
  static key(x: number, y: number, z: number) { return (z * SX + x) * SY + y; }
  private stands(v: Voxels, x: number, y: number, z: number) { const k = v.get(x, y - 1, z); return k !== 0 && k !== LAVA && k !== WATER && !v.solid(x, y, z) && !v.solid(x, y + 1, z); }
  /** Spreads out from a point; the search stops after `most` places. */
  fill(v: Voxels, px: number, py: number, pz: number, most = 12000) {
    const x0 = Math.floor(px), z0 = Math.floor(pz), y0 = v.floor(px, py + 0.5, pz); if (y0 < 1) return false; if (++this.run > 65000) { this.stamp.fill(0); this.run = 1; }
    let a = 0, b = 0; const add = (x: number, y: number, z: number, d: number) => { const k = Nav.key(x, y, z); if (this.stamp[k] === this.run) return; this.stamp[k] = this.run; this.far[k] = d; this.queue[b++] = k; }; add(x0, y0, z0, 0);
    while (a < b && b < Math.min(most, 29990)) { const k = this.queue[a++], y = k % SY, r = (k - y) / SY, x = r % SX, z = (r - x) / SX, d = this.far[k] + 1; for (const [i, j] of SIDES) { const p = x + i, q = z + j; if (p < 1 || q < 1 || p >= SX - 1 || q >= SZ - 1) continue; for (let h = y + 3; h >= y - 1; h--) if (h > 0 && this.stands(v, p, h, q)) { if (h <= y || !v.solid(x, h + 1, z)) add(p, h, q, d); break; } } } // they can drop three, climb one
    return true;
  }
  dist(x: number, y: number, z: number) { const i = Math.floor(x), k = Math.floor(z), j = Math.floor(y + 0.2); for (const h of [j, j - 1, j + 1]) { const q = Nav.key(i, h, k); if (i >= 0 && k >= 0 && i < SX && k < SZ && h >= 0 && h < SY && this.stamp[q] === this.run) return this.far[q]; } return Infinity; }
  /** Which way to walk from here, or null when there is no way. */
  way(x: number, y: number, z: number) { let best = this.dist(x, y, z), bx = 0, bz = 0; for (const [i, k] of [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = this.dist(x + i, y, z + k); if (d >= best) continue; if (i && k && (this.dist(x + i, y, z) === Infinity || this.dist(x, y, z + k) === Infinity)) continue; best = d; bx = Math.floor(x) + i + 0.5 - x; bz = Math.floor(z) + k + 0.5 - z; } const n = Math.hypot(bx, bz); return n ? { x: bx / n, z: bz / n } : null; }
}
