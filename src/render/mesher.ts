/** Turns one column of the world into triangles: only faces that touch air, each corner darkened by its neighbours. */
import { KINDS } from '../sim/blocks.ts';
import { CHUNK, SX, SY, type Voxels } from '../sim/voxels.ts';
import { FACES } from './tiles.ts';
// normal, then the four corners seen from outside, counter-clockwise from the bottom left
const SIDES: [number[], number[][]][] = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]], SHADE = [0.42, 0.64, 0.83, 1];
export interface Mesh { pos: Float32Array; nor: Int8Array; uv: Float32Array; info: Float32Array; idx: Uint32Array }
/** `info` is, per corner: which picture, how dark, how much it glows. */
export function mesh(v: Voxels, chunk: number): Mesh {
  const x0 = (chunk % (SX / CHUNK)) * CHUNK, z0 = Math.floor(chunk / (SX / CHUNK)) * CHUNK, pos: number[] = [], nor: number[] = [], uv: number[] = [], info: number[] = [], idx: number[] = [];
  for (let z = z0; z < z0 + CHUNK; z++) for (let x = x0; x < x0 + CHUNK; x++) for (let y = 0; y < SY; y++) {
    const kind = v.get(x, y, z); if (!kind) continue; const glow = KINDS[kind].glow ?? 0;
    for (let f = 0; f < 6; f++) {
      const [n, corners] = SIDES[f], a = x + n[0], b = y + n[1], c = z + n[2]; if (v.get(a, b, c)) continue;
      const base = pos.length / 3, dark: number[] = [];
      for (let q = 0; q < 4; q++) {
        const p = corners[q], s = [0, 1, 2].filter((k) => !n[k]), d1 = [0, 0, 0], d2 = [0, 0, 0]; d1[s[0]] = p[s[0]] * 2 - 1; d2[s[1]] = p[s[1]] * 2 - 1;
        const e = v.get(a + d1[0], b + d1[1], c + d1[2]) ? 1 : 0, g = v.get(a + d2[0], b + d2[1], c + d2[2]) ? 1 : 0, h = v.get(a + d1[0] + d2[0], b + d1[1] + d2[1], c + d1[2] + d2[2]) ? 1 : 0;
        dark.push(SHADE[e && g ? 0 : 3 - e - g - h]); pos.push(x + p[0], y + p[1], z + p[2]); nor.push(n[0] * 127, n[1] * 127, n[2] * 127); uv.push(UV[q][0], UV[q][1]);
        info.push(FACES[kind][f === 2 ? 0 : f === 3 ? 2 : 1], glow ? 1 : dark[q], glow);
      }
      if (dark[0] + dark[2] > dark[1] + dark[3]) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 1, base + 3, base + 1, base + 2, base + 3);
    }
  }
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), uv: new Float32Array(uv), info: new Float32Array(info), idx: new Uint32Array(idx) };
}
