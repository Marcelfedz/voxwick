/** What the Hush sends. */
export type Kind = 'dummy';
export interface Foe { id: number; kind: Kind; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; h: number; ground: boolean; hp: number; max: number; yaw: number; born: number; hurtAt: number; burn: number }
export const makeFoe = (id: number, kind: Kind, x: number, y: number, z: number, now: number): Foe => ({ id, kind, x, y, z, vx: 0, vy: 0, vz: 0, r: 0.4, h: 1.8, ground: true, hp: 100, max: 100, yaw: 0, born: now, hurtAt: -9, burn: 0 });
/** Where a straight line first touches a foe: how far, and whether it is the head. */
export function strike(f: Foe, x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, grow = 0) {
  const r = f.r + 0.08 + grow; let lo = 0, hi = max;
  for (const [o, d, a, b] of [[x, dx, f.x - r, f.x + r], [y, dy, f.y - grow, f.y + f.h + grow], [z, dz, f.z - r, f.z + r]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; } let p = (a - o) / d, q = (b - o) / d; if (p > q) [p, q] = [q, p]; lo = Math.max(lo, p); hi = Math.min(hi, q); if (lo > hi) return null; }
  return { d: lo, head: y + dy * Math.min(hi, lo + r) > f.y + f.h * 0.7 };
}
