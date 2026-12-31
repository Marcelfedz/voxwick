/** The world is a box of blocks, one metre each. Bodies are upright boxes; rays walk from block to block. */
import { AIR, KINDS } from './blocks.ts';
import type { Small, Thing } from './furnish.ts';
export const SX = 96, SY = 48, SZ = 192, CHUNK = 16;

export interface Body { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; h: number; ground: boolean }
export interface Hit { d: number; x: number; y: number; z: number; nx: number; ny: number; nz: number; kind: number }
export interface Broken { x: number; y: number; z: number; kind: number }

/** A plant bigger than a block. It stands while the block at its foot does. */
export interface Plant { kind: 'bell' | 'clock' | 'lotus' | 'reed' | 'frost' | 'palm' | 'coil' | 'parasol' | 'wire'; x: number; y: number; z: number; /** Metres tall, or long in the case of a palm's leaves. */ tall: number; seed: number }
/** Something nailed to a block: a frame, a beam, a shutter. A straight piece from `p` to `q`, `w` wide and `d` deep towards `face`; it goes when its block goes. */
export interface Trim { x: number; y: number; z: number; p: number[]; q: number[]; w: number; d: number; face: 'x' | 'z'; kind: number }
export class Voxels {
  trims: Trim[] = [];
  plants: Plant[] = []; /** Barrels, pots and the like, each on its block; and flowers and pebbles. */ things: Thing[] = []; bits: Small[] = [];
  data = new Uint8Array(SX * SY * SZ);
  /** Chunks whose picture is out of date. */
  dirty = new Set<number>();
  /** Goes up with every change, so routes know when to be worked out again. */
  revision = 0;

  static inside(x: number, y: number, z: number) { return x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ; }
  get(x: number, y: number, z: number) { return Voxels.inside(x, y, z) ? this.data[(z * SX + x) * SY + y] : AIR; }
  set(x: number, y: number, z: number, kind: number) {
    if (!Voxels.inside(x, y, z)) return;
    const i = (z * SX + x) * SY + y; if (this.data[i] === kind) return;
    this.data[i] = kind; this.revision++;
    for (const cx of new Set([(x - 1) >> 4, x >> 4, (x + 1) >> 4])) for (const cz of new Set([(z - 1) >> 4, z >> 4, (z + 1) >> 4])) if (cx >= 0 && cz >= 0 && cx < SX / CHUNK && cz < SZ / CHUNK) this.dirty.add(cz * (SX / CHUNK) + cx);
  }
  solid(x: number, y: number, z: number) { return this.get(x, y, z) !== AIR; }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: number) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, kind); }

  free(x: number, y: number, z: number, r: number, h: number) {
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let k = Math.floor(z - r); k <= Math.floor(z + r); k++) for (let j = Math.floor(y + 1e-4); j <= Math.floor(y + h - 1e-4); j++) if (this.solid(i, j, k)) return false;
    return true;
  }
  /** Height of the first floor at or below `y` in one column; -1 over the void. */
  floor(x: number, y: number, z: number) { const i = Math.floor(x), k = Math.floor(z); for (let j = Math.min(SY - 1, Math.floor(y + 1e-3)); j >= 0; j--) if (this.solid(i, j, k) && !this.solid(i, j + 1, k)) return j + 1; return -1; }
  /** The kind of block a body stands on. */
  under(b: Body) { const y = Math.floor(b.y - 0.05); for (const [i, k] of [[0, 0], [-b.r, -b.r], [b.r, -b.r], [-b.r, b.r], [b.r, b.r]]) { const q = this.get(Math.floor(b.x + i), y, Math.floor(b.z + k)); if (q) return q; } return AIR; }

  /** Moves by the body's own speed, one axis at a time, climbing one block when on the ground. Returns the landing speed. */
  move(b: Body, dt: number, gravity: number, climb = true) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.25)); let stepped = 0;
    for (let i = 0; i < n; i++) for (const axis of ['x', 'z'] as const) {
      const v = axis === 'x' ? b.vx : b.vz; if (!v) continue;
      const x = b.x + (axis === 'x' ? v * dt / n : 0), z = b.z + (axis === 'z' ? v * dt / n : 0);
      if (this.free(x, b.y, z, b.r, b.h)) { b.x = x; b.z = z; }
      else if (climb && b.ground && this.free(x, Math.floor(b.y + 1e-3) + 1, z, b.r, b.h) && this.free(b.x, Math.floor(b.y + 1e-3) + 1, b.z, b.r, b.h)) { stepped = Math.floor(b.y + 1e-3) + 1 - b.y; b.x = x; b.z = z; b.y += stepped; }
      else if (axis === 'x') b.vx = 0; else b.vz = 0;
    }
    b.vy = Math.max(-40, b.vy - gravity * dt);
    let landed = 0; const m = Math.max(1, Math.ceil(Math.abs(b.vy * dt) / 0.4)), was = b.ground; b.ground = false;
    for (let i = 0; i < m; i++) {
      const y = b.y + b.vy * dt / m;
      if (this.free(b.x, y, b.z, b.r, b.h)) { b.y = y; continue; }
      if (b.vy < 0) { b.y = Math.floor(y) + 1; b.ground = true; if (!was) landed = -b.vy; } else b.y = Math.floor(y + b.h) - b.h - 1e-3;
      b.vy = 0; break;
    }
    return { landed, stepped };
  }

  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): Hit | null {
    let i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), d = 0, nx = 0, ny = 0, nz = 0;
    const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz), ax = Math.abs(1 / dx), ay = Math.abs(1 / dy), az = Math.abs(1 / dz);
    let tx = dx ? (dx > 0 ? i + 1 - x : x - i) * ax : Infinity, ty = dy ? (dy > 0 ? j + 1 - y : y - j) * ay : Infinity, tz = dz ? (dz > 0 ? k + 1 - z : z - k) * az : Infinity;
    for (;;) {
      const kind = this.get(i, j, k); if (kind) return { d, x: i, y: j, z: k, nx, ny, nz, kind };
      if (tx < ty && tx < tz) { i += sx; d = tx; tx += ax; nx = -sx; ny = nz = 0; } else if (ty < tz) { j += sy; d = ty; ty += ay; ny = -sy; nx = nz = 0; } else { k += sz; d = tz; tz += az; nz = -sz; nx = ny = 0; }
      if (d > max) return null;
    }
  }
  sees(ax: number, ay: number, az: number, bx: number, by: number, bz: number) { const x = bx - ax, y = by - ay, z = bz - az, n = Math.hypot(x, y, z); return n < 0.01 || !this.ray(ax, ay, az, x / n, y / n, z / n, n); }

  /** Takes the breakable blocks out of a ball and says which ones went. */
  blast(x: number, y: number, z: number, r: number): Broken[] {
    const out: Broken[] = [];
    for (let i = Math.floor(x - r); i <= x + r; i++) for (let j = Math.floor(y - r); j <= y + r; j++) for (let k = Math.floor(z - r); k <= z + r; k++) {
      const kind = this.get(i, j, k); if (!kind || KINDS[kind].hard || Math.hypot(i + 0.5 - x, j + 0.5 - y, k + 0.5 - z) > r) continue;
      this.set(i, j, k, AIR); out.push({ x: i, y: j, z: k, kind });
    }
    return out;
  }
}
