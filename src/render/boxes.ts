/** Models made of coloured boxes. Each box can glow; `flash` turns the whole model white for an instant. */
import * as THREE from 'three';
export interface Box { /** size */ s: [number, number, number]; /** centre */ p: [number, number, number]; c: number; g?: number; r?: [number, number, number] }
export const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number, g = 0, r?: [number, number, number]): Box => ({ s: [sx, sy, sz], p: [x, y, z], c, g, r });
/** Cut into `cell`-sized pixels so big faces are not flat. */
export function sculpt(list: Box[], cell = 0.05) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], glow: number[] = [], idx: number[] = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
  list.forEach((b, bi) => {
    m.compose(new THREE.Vector3(...b.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(b.r ?? [0, 0, 0]))), one); c.set(b.c);
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const u = (axis + 1) % 3, w = (axis + 2) % 3, nu = Math.min(12, Math.max(1, Math.round(b.s[u] / cell))), nw = Math.min(12, Math.max(1, Math.round(b.s[w] / cell)));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) {
        const base = pos.length / 3, h = Math.imul((i * 73 + j * 179 + axis * 31 + side * 7 + bi * 57) | 0, 2654435761) >>> 0, k = b.g ? 1 : 0.9 + (h % 1000) / 1000 * 0.16;
        for (const [a, d] of side > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]) { const q = [0, 0, 0]; q[axis] = side * b.s[axis] / 2; q[u] = ((i + a) / nu - 0.5) * b.s[u]; q[w] = ((j + d) / nw - 0.5) * b.s[w]; v.set(q[0], q[1], q[2]).applyMatrix4(m); pos.push(v.x, v.y, v.z); const f = [0, 0, 0]; f[axis] = side; n.set(f[0], f[1], f[2]).transformDirection(m); nor.push(n.x, n.y, n.z); col.push(c.r * k, c.g * k, c.b * k); glow.push(b.g ?? 0); }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
export type Skin = THREE.MeshLambertMaterial & { flash: { value: number }; lamp: { value: number } };
export function skin(): Skin {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }) as Skin; m.flash = { value: 0 }; m.lamp = { value: 1 };
  m.onBeforeCompile = (p) => { p.uniforms.uFlash = m.flash; p.uniforms.uLamp = m.lamp; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash, uLamp; varying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow * uLamp * 2.2 + vec3(uFlash);'); };
  m.customProgramCacheKey = () => 'skin'; return m;
}
export const part = (list: Box[], mat: THREE.Material, cell?: number) => { const m = new THREE.Mesh(sculpt(list, cell), mat); m.castShadow = true; m.receiveShadow = true; return m; };
