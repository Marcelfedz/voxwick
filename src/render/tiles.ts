/** Every surface is a 16 by 16 picture drawn here with numbers, so the game carries no image files. */
import * as THREE from 'three';
import * as B from '../sim/blocks.ts';
const N = 16, hash = (x: number, y: number, s: number) => { let h = Math.imul(x * 73856093 ^ y * 19349663 ^ s * 83492791, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 2246822519) ^ (h >>> 7)) >>> 0) / 4294967296; };
type Px = (x: number, y: number) => [number, number];  // colour, brightness; y = 0 is the bottom row
const grain = (c: number, by: number, s: number): Px => (x, y) => [c, 1 - by / 2 + by * (hash(x >> 1, y >> 1, s) * 0.6 + hash(x, y, s) * 0.4)];
const bricks = (c: number, s: number): Px => (x, y) => { const row = y >> 2, off = (row & 1) * 4, joint = (y & 3) === 0 || ((x + off) & 7) === 0; return [c, joint ? 0.78 : 0.95 + hash((x + off) >> 3, row, s) * 0.13 + ((y & 3) === 3 ? 0.05 : 0)]; };
const art: Px[] = []; const add = (p: Px) => art.push(p) - 1;
const grassTop = add(grain(0x74c94f, 0.22, 1)), dirt = add(grain(0x95613f, 0.3, 2)), stone = add((x, y) => [0x9294a8, 0.86 + hash(x >> 2, y >> 1, 4) * 0.16 + hash(x, y, 4) * 0.06]);
const grassSide = add((x, y) => y > 12 - Math.floor(hash(x, 0, 3) * 4) ? [0x6cc04a, 0.86 + hash(x, y, 1) * 0.2] : art[dirt](x, y));
const sand = add(bricks(0xf0d49a, 5)), plank = add((x, y) => [0xc99458, (y & 3) === 0 ? 0.74 : 0.92 + hash(x >> 2, y >> 2, 6) * 0.14]), bark = add((x, y) => [0x74503a, (x % 4 === 0 ? 0.74 : 0.95) + hash(x, y >> 2, 7) * 0.12]), rings = add((x, y) => [0xb98a5b, Math.floor(Math.hypot(x - 7.5, y - 7.5)) & 1 ? 0.85 : 1]);
const leaf = add(grain(0x35b795, 0.5, 8)), blossom = add(grain(0xff96c5, 0.36, 9));
const metal = add((x, y) => { const edge = x === 0 || y === 0, hi = x === 15 || y === 15, bolt = (x === 2 || x === 13) && (y === 2 || y === 13); return [0x64728f, edge ? 0.7 : hi ? 1.22 : bolt ? 1.35 : 0.96 + hash(x, y, 10) * 0.07]; }), rust = add((x, y) => [0xba6a42, (x === 0 || y === 0 ? 0.7 : (x + y) % 8 < 2 ? 0.86 : 1) + hash(x >> 1, y >> 1, 11) * 0.1]);
const panel = add((x, y) => x < 2 || y < 2 || x > 13 || y > 13 ? [0x3f4c66, 0.9] : [0x59e0ff, (y >> 1) & 1 ? 1 : 0.72]), lava = add((x, y) => { const q = hash(x >> 1, y >> 1, 12); return [q > 0.7 ? 0xffd34d : q > 0.35 ? 0xff8a1f : 0xe8481c, 1]; }), crystal = add((x, y) => [0xb673ff, 0.75 + ((x + y * 2) % 9) / 14]);
const path = add((x, y) => { const j = (y & 7) === 0 || ((x + ((y >> 3) & 1) * 4) & 7) === 0; return [0xc8b494, j ? 0.76 : 0.94 + hash(x >> 2, y >> 2, 13) * 0.12]; }), roof = add((x, y) => [0xe05a45, ((x + (y >> 2) * 2) & 3) === 0 ? 0.76 : (y & 3) === 0 ? 0.82 : 1]), cloth = add((x, y) => [0xffc745, ((x + y) & 1) ? 0.95 : 1.02]);
const core = add(grain(0x463f66, 0.3, 14)), shrine = add((x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15, r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return [r > 3 && r < 5 ? 0xf0c76a : 0xfaf1dc, e ? 0.82 : 1]; }), pad = add((x, y) => { const r = Math.abs(x - 7.5) + ((y + 4) % 8); return r < 8 && r > 5 ? [0xc8ffe0, 1] : [0x39c98a, 0.8]; });
const lamp = add((x, y) => x === 0 || y === 0 || x === 15 || y === 15 ? [0x7a5a3c, 1] : [0xfff0b8, 1]), light = add((x, y) => [0xffe2a0, x === 0 || y === 0 ? 0.7 : 0.94 + hash(x, y, 15) * 0.08]), spark = add((x, y) => [0xffb14a, (x + y) % 5 === 0 ? 1.1 : 0.8]);
/** Picture for the top, the sides and the bottom of each kind of block. */
export const FACES: [number, number, number][] = []; const all = (k: number, t: number, s = t, b = s) => { FACES[k] = [t, s, b]; };
all(B.GRASS, grassTop, grassSide, dirt); all(B.DIRT, dirt); all(B.STONE, stone); all(B.SAND, sand); all(B.PLANK, plank); all(B.LOG, rings, bark, rings); all(B.LEAF, leaf); all(B.METAL, metal); all(B.PANEL, panel); all(B.LAVA, lava); all(B.CRYSTAL, crystal); all(B.PATH, path, stone); all(B.ROOF, roof); all(B.CLOTH, cloth); all(B.CORE, core); all(B.SHRINE, shrine); all(B.PAD, pad, metal); all(B.BLOSSOM, blossom); all(B.LAMP, lamp); all(B.LIGHT, light); all(B.SPARK, spark); all(B.RUST, rust);
export function tileTexture() {
  const data = new Uint8Array(N * N * 4 * art.length);
  art.forEach((p, l) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [c, k] = p(x, y), i = (l * N * N + y * N + x) * 4; for (let q = 0; q < 3; q++) data[i + q] = Math.min(255, ((c >> (16 - q * 8)) & 255) * k); data[i + 3] = 255; } });
  const t = new THREE.DataArrayTexture(data, N, N, art.length); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
