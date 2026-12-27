/** World 1, Sunbreak: garden, market, foundry and the golem's court, each on its own floating island. North is -z. */
import { AIR, BLOSSOM, CLOTH, CORE, CRYSTAL, DIRT, GRASS, LAMP, LAVA, LEAF, LIGHT, LOG, METAL, PAD, PANEL, PATH, PLANK, ROOF, RUST, SAND, SHRINE, STONE, TIMBER } from './blocks.ts';
import { SX, SY, SZ, Voxels } from './voxels.ts';

export interface Island { name: string; x: number; z: number; rx: number; rz: number; y: number; beacon: { x: number; z: number } }
export const ISLANDS: Island[] = [
  { name: 'The Garden', x: 48, z: 168, rx: 21, rz: 18, y: 14, beacon: { x: 48, z: 159 } },
  { name: 'The Market', x: 48, z: 118, rx: 35, rz: 24, y: 14, beacon: { x: 48, z: 103 } },
  { name: 'The Foundry', x: 48, z: 71, rx: 30, rz: 17, y: 18, beacon: { x: 48, z: 61 } },
  { name: "Mortar's Court", x: 48, z: 26, rx: 25, rz: 21, y: 18, beacon: { x: 48, z: 10 } },
];
export const START = { x: 48.5, y: 14, z: 179.5, yaw: 0 };
/** Bridges appear, block by block, when the beacon before them is lit. */
export const BRIDGES = [{ x: 48, z0: 151, z1: 141, y0: 14, y1: 14 }, { x: 48, z0: 95, z1: 87, y0: 14, y1: 18 }, { x: 48, z0: 55, z1: 46, y0: 18, y1: 18 }];
/** A pad throws whoever steps on it with this speed. */
export interface Pad { x: number; z: number; y: number; vx: number; vy: number; vz: number }
export const PADS: Pad[] = [
  { x: 27, z: 126, y: 14, vx: 0, vy: 18, vz: -6 }, { x: 70, z: 112, y: 14, vx: 0, vy: 17.5, vz: 4 }, { x: 80, z: 118, y: 14, vx: 5.5, vy: 17, vz: 0 },
  { x: 22, z: 71, y: 18, vx: 5, vy: 18.6, vz: 0 }, { x: 74, z: 71, y: 18, vx: -5, vy: 18.6, vz: 0 }, { x: 28, z: 26, y: 18, vx: 4, vy: 18, vz: 0 }, { x: 68, z: 26, y: 18, vx: -4, vy: 18, vz: 0 },
];
/** Hidden prisms, one per island and two off the path. */
export const PRISMS = [{ x: 48.5, y: 21.9, z: 182.9 }, { x: 91.5, y: 14.9, z: 118.5 }, { x: 24.5, y: 24.9, z: 115.5 }, { x: 48.5, y: 28.9, z: 71.5 }, { x: 48.5, y: 24.9, z: 38.5 }];

const hash = (x: number, z: number, s = 0) => { let h = Math.imul(x * 374761393 + z * 668265263 + s * 974711, 1274126177); h ^= h >>> 15; return ((h * 2246822519) >>> 0) / 4294967296; };
/** Smooth noise, 0 to 1. */
export function noise(x: number, z: number, s = 0) { const i = Math.floor(x), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - i), v = f(z - k), a = hash(i, k, s), b = hash(i + 1, k, s), c = hash(i, k + 1, s), d = hash(i + 1, k + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }

/** How far inside the island's edge a column is: 1 in the middle, 0 at the rim. */
const inland = (i: Island, x: number, z: number) => 1 - Math.hypot((x - i.x) / i.rx, (z - i.z) / i.rz) - (noise(x / 5, z / 5, 3) - 0.5) * 0.22;

function island(v: Voxels, i: Island, top: number, under: number) {
  for (let x = i.x - i.rx - 4; x <= i.x + i.rx + 4; x++) for (let z = i.z - i.rz - 4; z <= i.z + i.rz + 4; z++) {
    const t = inland(i, x, z); if (t <= 0) continue;
    const deep = Math.min(i.y - 1, 3 + Math.floor(t * 9 + noise(x / 3, z / 3, 7) * 4));
    for (let d = 1; d <= deep; d++) v.set(x, i.y - d, z, d === 1 ? top : d < 3 ? under : d === 3 ? CORE : hash(x, z, d) > 0.985 ? CRYSTAL : STONE);
  }
}
function tree(v: Voxels, x: number, z: number, y: number, tall: number, leaf: number) {
  for (let j = 0; j < tall; j++) v.set(x, y + j, z, LOG);
  for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) for (let c = -3; c <= 3; c++) if (Math.hypot(a, b * 1.35, c) < 2.75 + hash(x + a, z + c, b) * 0.6 && !v.get(x + a, y + tall + b, z + c)) v.set(x + a, y + tall + b, z + c, leaf);
}
function house(v: Voxels, x: number, z: number, y: number, w: number, d: number, h: number, wall: number, door: 'n' | 's' | 'e' | 'w') {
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
function shrine(v: Voxels, i: Island) {
  const { x, z } = i.beacon; v.box(x - 3, i.y - 1, z - 3, x + 3, i.y - 1, z + 3, SHRINE); v.box(x - 3, i.y, z - 3, x + 3, i.y + 4, z + 3, AIR); v.box(x - 1, i.y, z - 1, x + 1, i.y, z + 1, SHRINE);
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { v.box(x + a, i.y, z + b, x + a, i.y + 2, z + b, SHRINE); v.set(x + a, i.y + 3, z + b, LAMP); }
}
const path = (v: Voxels, y: number, x0: number, z0: number, x1: number, z1: number, wide: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let t = 0; t <= n; t++) { const x = Math.round(x0 + (x1 - x0) * t / n), z = Math.round(z0 + (z1 - z0) * t / n); for (let a = -wide; a <= wide; a++) for (let b = -wide; b <= wide; b++) if (v.get(x + a, y - 1, z + b) === GRASS && hash(x + a, z + b, 5) > 0.14) v.set(x + a, y - 1, z + b, PATH); } };

export function buildSunbreak() {
  const v = new Voxels(), [garden, market, foundry, court] = ISLANDS;
  // ---- the garden: a hill on each side, blossom trees and the arch Wick arrives through
  island(v, garden, GRASS, DIRT);
  for (let x = 28; x < 69; x++) for (let z = 150; z < 187; z++) if (inland(garden, x, z) > 0.12) { const side = Math.abs(x - 48), up = Math.floor(Math.max(0, side - 8) * 0.42 * noise(x / 6, z / 6, 11) * 1.6); for (let j = 0; j < Math.min(4, up); j++) v.set(x, 14 + j, z, j === Math.min(4, up) - 1 ? GRASS : DIRT); }
  path(v, 14, 48, 181, 48, 152, 1);
  v.box(44, 14, 182, 45, 20, 183, SAND); v.box(51, 14, 182, 52, 18, 183, SAND); v.box(44, 20, 182, 50, 20, 183, SAND); v.box(54, 14, 182, 55, 15, 183, SAND); v.set(46, 19, 182, LAMP);
  for (const [x, z, t, l] of [[39, 176, 5, BLOSSOM], [58, 178, 6, BLOSSOM], [36, 165, 6, LEAF], [62, 167, 5, BLOSSOM], [57, 157, 4, LEAF], [38, 156, 5, BLOSSOM]]) tree(v, x, z, Math.max(14, v.floor(x, 30, z)), t, l);
  v.box(43, 14, 170, 44, 14, 171, STONE); v.box(52, 14, 166, 54, 15, 166, SAND); v.box(41, 14, 163, 43, 15, 163, SAND); shrine(v, garden);
  // ---- the market: three streets, houses with open windows, stalls and a tower
  island(v, market, GRASS, DIRT);
  path(v, 14, 48, 142, 48, 96, 2); path(v, 14, 20, 120, 76, 120, 1); path(v, 14, 30, 108, 66, 108, 1); v.box(43, 13, 115, 53, 13, 125, PATH);
  house(v, 32, 126, 14, 8, 7, 4, SAND, 'e'); house(v, 56, 127, 14, 9, 7, 5, SAND, 'w'); house(v, 21, 112, 14, 8, 7, 5, PLANK, 'e'); house(v, 62, 111, 14, 8, 8, 4, SAND, 'w'); house(v, 33, 99, 14, 7, 6, 4, PLANK, 'e'); house(v, 57, 99, 14, 7, 6, 4, SAND, 'w');
  for (const [x, z, c] of [[40, 116, CLOTH], [54, 116, ROOF], [40, 123, ROOF], [54, 123, CLOTH]]) { for (const [a, b] of [[0, 0], [3, 0], [0, 2], [3, 2]]) v.box(x + a, 14, z + b, x + a, 16, z + b, LOG); for (let a = -1; a <= 4; a++) for (let b = -1; b <= 3; b++) v.set(x + a, 17, z + b, (a & 1) ? c : SAND); v.box(x + 1, 14, z + 1, x + 2, 14, z + 1, PLANK); }
  v.box(46, 14, 118, 50, 14, 122, STONE); v.box(47, 14, 119, 49, 14, 121, CRYSTAL); v.box(48, 15, 120, 48, 17, 120, CRYSTAL); // the fountain
  for (const [x, z] of [[45, 134], [51, 134], [45, 111], [51, 111], [32, 122], [64, 122]]) { v.box(x, 14, z, x, 16, z, LOG); v.set(x, 17, z, LAMP); }
  for (const [x, z, t, l] of [[74, 126, 6, BLOSSOM], [22, 124, 5, LEAF], [43, 138, 5, BLOSSOM], [70, 104, 5, LEAF], [27, 104, 6, BLOSSOM]]) tree(v, x, z, 14, t, l);
  for (let x = 86; x <= 95; x++) for (let z = 113; z <= 123; z++) { const t = 1 - Math.hypot(x - 91, z - 118) / 4.6; if (t > 0) for (let d = 1; d <= 2 + t * 5; d++) v.set(x, 14 - d, z, d === 1 ? GRASS : STONE); }
  shrine(v, market);
  // ---- the foundry: metal floor, two rivers of lava, a walkway over everything
  island(v, foundry, METAL, STONE);
  for (let x = 20; x < 78; x++) for (let z = 54; z < 90; z++) if (v.get(x, 17, z) === METAL && ((x % 7 === 0) !== (z % 7 === 0))) v.set(x, 17, z, RUST);
  for (const x of [35, 60]) for (let z = 62; z <= 81; z++) for (let a = 0; a < 3; a++) if (v.get(x + a, 17, z) && (z < 70 || z > 73)) v.set(x + a, 17, z, LAVA);
  for (const [x, z] of [[27, 64], [27, 78], [69, 64], [69, 78]]) { v.box(x - 2, 18, z - 2, x + 2, 23, z + 2, METAL); v.box(x - 2, 21, z - 2, x + 2, 21, z + 2, PANEL); v.box(x - 1, 24, z - 1, x + 1, 27, z + 1, RUST); v.box(x, 28, z, x, 29, z, LAVA); }
  v.box(29, 24, 70, 67, 24, 72, METAL); for (let x = 29; x <= 67; x += 6) { v.set(x, 24, 70, PANEL); v.set(x, 24, 72, PANEL); }
  for (const x of [42, 54]) v.box(x, 18, 71, x, 23, 71, RUST);
  v.box(46, 25, 70, 50, 26, 72, METAL); v.box(47, 27, 71, 49, 27, 71, PANEL);
  for (const [x, z] of [[44, 80], [52, 80], [41, 68], [55, 68], [31, 71], [65, 71]]) { v.box(x - 1, 18, z, x + 1, 19, z, RUST); v.set(x, 20, z, PANEL); }
  shrine(v, foundry);
  // ---- the court: a ring of broken columns round an open floor
  island(v, court, SAND, STONE);
  for (let x = 24; x < 74; x++) for (let z = 6; z < 47; z++) { const r = Math.hypot(x - 48, z - 26); if (v.get(x, 17, z) === SAND && (Math.floor(r) % 6 === 0)) v.set(x, 17, z, PATH); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = Math.round(48 + Math.cos(a) * 17), z = Math.round(26 + Math.sin(a) * 14), t = 3 + Math.floor(hash(x, z) * 5); v.box(x, 18, z, x + 1, 17 + t, z + 1, SAND); if (t > 5) v.box(x - 1, 18 + t, z - 1, x + 2, 18 + t, z + 2, SAND); }
  v.box(45, 23, 37, 51, 23, 39, SAND); v.box(45, 18, 38, 45, 22, 38, SAND); v.box(51, 18, 38, 51, 22, 38, SAND); v.box(42, 18, 38, 43, 19, 39, SAND); v.box(44, 18, 37, 44, 21, 39, SAND); shrine(v, court);
  for (const p of PADS) { v.box(p.x - 1, p.y - 1, p.z - 1, p.x + 1, p.y - 1, p.z + 1, PAD); v.box(p.x - 1, p.y, p.z - 1, p.x + 1, p.y + 9, p.z + 1, AIR); }
  for (let z = 0; z < SZ; z += 16) for (let x = 0; x < SX; x += 16) v.dirty.add((z / 16) * (SX / 16) + x / 16);
  return v;
}
/** The blocks of a bridge in the order they appear. */
export function bridgeBlocks(n: number) {
  const b = BRIDGES[n], out: { x: number; y: number; z: number }[] = [];
  for (let z = b.z0 + 3; z >= b.z1 - 3; z--) { const t = Math.min(1, Math.max(0, (b.z0 - z) / (b.z0 - b.z1))), y = Math.round(b.y0 + (b.y1 - b.y0) * t) - 1; for (let x = b.x - 2; x <= b.x + 2; x++) if (y < SY) out.push({ x, y, z }); }
  return out;
}
export const BRIDGE_BLOCK = LIGHT;
