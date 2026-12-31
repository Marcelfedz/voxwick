/** Models made of coloured, rounded boxes. Each box can glow; `flash` turns the whole model white for an instant. */
import * as THREE from 'three';
export interface Box { /** size */ s: [number, number, number]; /** centre */ p: [number, number, number]; c: number; g?: number; r?: [number, number, number] }
export const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number, g = 0, r?: [number, number, number]): Box => ({ s: [sx, sy, sz], p: [x, y, z], c, g, r });
/** Rounded by `round`, a share of the thinnest side: 0.1 is a crisp edge and 0.5 a pebble. */
export function sculpt(list: Box[], round = 0.3, /** Cuts in each rounded edge: 1 for what is repeated a hundred times. */ cuts = 0) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], glow: number[] = [], idx: number[] = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
  for (const b of list) {
    m.compose(new THREE.Vector3(...b.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(b.r ?? [0, 0, 0]))), one); c.set(b.c); const h = b.s.map((q) => q / 2), r = Math.min(...b.s) * round, fine = cuts || (r > 0.06 ? 3 : 2);
    // each side is a grid whose lines bunch up at the rim; the rim is then pulled onto a ball
    const lines = h.map((q) => { const l: number[] = []; for (let i = 0; i < fine; i++) l.push(-q + r * (1 - Math.cos(i / fine * Math.PI / 2 + 0.35 * (1 - i / fine)))); l.push(-q + r, q - r); for (let i = fine - 1; i >= 0; i--) l.push(-l[i]); l[0] = -q; l[l.length - 1] = q; return l; });
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const u = (axis + 1) % 3, w = (axis + 2) % 3, base = pos.length / 3, L = lines[u].length;
      for (const a of lines[u]) for (const d of lines[w]) {
        const p = [0, 0, 0]; p[axis] = side * h[axis]; p[u] = a; p[w] = d; const core = p.map((q, i) => Math.max(-h[i] + r, Math.min(h[i] - r, q))), o = p.map((q, i) => q - core[i]), l = Math.hypot(...o) || 1;
        v.set(core[0] + o[0] / l * r, core[1] + o[1] / l * r, core[2] + o[2] / l * r); const k = b.g ? 1 : 0.86 + (v.y / Math.max(h[1], 0.01) + 1) * 0.1; v.applyMatrix4(m); n.set(o[0] / l, o[1] / l, o[2] / l).transformDirection(m); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r * k, c.g * k, c.b * k); glow.push(b.g ?? 0);
      }
      for (let i = 0; i < L - 1; i++) for (let j = 0; j < L - 1; j++) { const a = base + i * L + j, e = a + L; if (side > 0) idx.push(a, e, e + 1, a, e + 1, a + 1); else idx.push(a, e + 1, e, a, a + 1, e + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
export type Skin = THREE.MeshLambertMaterial & { flash: { value: number }; lamp: { value: number }; /** A colour laid over everything, and how much: grey for sleepers, blue for the frozen. */ tint: { value: THREE.Vector4 } };
export function skin(map?: THREE.Texture): Skin {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: map ?? null }) as Skin; m.flash = { value: 0 }; m.lamp = { value: 1 }; m.tint = { value: new THREE.Vector4(1, 1, 1, 0) };
  m.onBeforeCompile = (p) => { p.uniforms.uFlash = m.flash; p.uniforms.uLamp = m.lamp; p.uniforms.uTint = m.tint; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash, uLamp; uniform vec4 uTint; varying float vGlow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uTint.rgb * (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.8 + 0.12), uTint.a);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow * uLamp * 1.5 * (1.0 - uTint.a * 0.8) + vec3(uFlash);'); };
  m.customProgramCacheKey = () => map ? 'skinmap' : 'skin'; return m;
}
export const part = (list: Box[], mat: THREE.Material, round?: number) => { const m = new THREE.Mesh(sculpt(list, round), mat); m.castShadow = true; m.receiveShadow = true; return m; };
