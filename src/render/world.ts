/** Draws the blocks, the sky and the far islands. Everything outside the waves of colour is grey. */
import * as THREE from 'three';
import { noise } from '../sim/sunbreak.ts';
import { CHUNK, SX, SZ, type Voxels } from '../sim/voxels.ts';
import { mesh } from './mesher.ts';
import { tileTexture } from './tiles.ts';
export const SUN = new THREE.Vector3(-0.56, 0.62, 0.42).normalize();
const WAVES = 5;
/** Shared by every surface that can lose its colour. */
export const hue = { waves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, -99, 0)) }, time: { value: 0 }, sky: { value: 0 } };
export const GREY = `
uniform vec4 uWaves[${WAVES}]; uniform float uTime;
vec2 hueAt(vec3 p) { float k = 0.0, rim = 0.0; for (int i = 0; i < ${WAVES}; i++) { float d = length(p.xz - uWaves[i].xy) + sin(p.x * 0.7 + p.y) * 0.5 + sin(p.z * 0.6 - p.y) * 0.5, r = uWaves[i].z; k = max(k, smoothstep(r, r - 5.0, d)); rim = max(rim, uWaves[i].w * smoothstep(2.2, 0.0, abs(d - r + 1.5))); } return vec2(k, rim); }
vec3 drain(vec3 c, float k) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return mix(vec3(0.50, 0.53, 0.62) * (l * 0.72 + 0.06), c, k); }`;

export class World {
  scene = new THREE.Scene(); sun = new THREE.DirectionalLight(0xffe2b8, 3.1); private sky: THREE.Mesh; private chunks = new Map<number, THREE.Mesh>(); private stuff: THREE.MeshLambertMaterial; private clouds: THREE.InstancedMesh; private far = new THREE.Group(); private hemi = new THREE.HemisphereLight(0xbfe3ff, 0xc98f7a, 1.5); private fog = new THREE.Fog(0xffffff, 80, 420); private warm = new THREE.Color(0xf7a883); private cold = new THREE.Color(0x9aa2b4);
  voxels: Voxels;
  constructor(v: Voxels) {
    this.voxels = v; const s = this.scene; s.fog = this.fog; s.add(this.sun, this.sun.target, this.hemi);
    const sh = this.sun.shadow; this.sun.castShadow = true; sh.mapSize.set(2048, 2048); Object.assign(sh.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 190 }); sh.bias = -0.0006; sh.normalBias = 0.05;
    this.stuff = new THREE.MeshLambertMaterial(); const tiles = { value: tileTexture() };
    this.stuff.onBeforeCompile = (p) => {
      Object.assign(p.uniforms, { uTiles: tiles, uWaves: hue.waves, uTime: hue.time });
      p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; attribute vec2 face; varying vec3 vInfo; varying vec2 vFace; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = info; vFace = face; vAt = position;');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2DArray uTiles; varying vec3 vInfo; varying vec2 vFace; varying vec3 vAt;${GREY}`)
        .replace('#include <map_fragment>', 'vec4 tile = texture(uTiles, vec3(vFace, floor(vInfo.x + 0.5))); vec2 hk = hueAt(vAt); diffuseColor.rgb = drain(tile.rgb, hk.x) * mix(0.3, 1.0, vInfo.y);')
        .replace('#include <emissivemap_fragment>', 'float beat = 0.85 + 0.15 * sin(uTime * 2.0 + vAt.x + vAt.z); totalEmissiveRadiance += tile.rgb * vInfo.z * hk.x * beat * 1.5 + vec3(1.0, 0.72, 0.3) * hk.y * 2.2;');
    };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN }, uHue: hue.sky, uTime: hue.time }, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uSun; uniform float uHue, uTime; varying vec3 vDir;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){ vec3 d = normalize(vDir); float y = d.y; vec3 c = mix(vec3(0.86, 0.30, 0.34), vec3(1.0, 0.55, 0.32), smoothstep(-0.4, 0.02, y)); c = mix(c, vec3(0.16, 0.48, 0.86), smoothstep(0.0, 0.30, y)); c = mix(c, vec3(0.03, 0.09, 0.42), smoothstep(0.22, 0.9, y));
 float s = max(dot(d, uSun), 0.0); c += vec3(1.0, 0.75, 0.45) * (pow(s, 6.0) * 0.28 + pow(s, 90.0) * 0.6); vec3 q = floor(d * 90.0) / 90.0; c += step(0.99925, dot(normalize(q + 0.005), uSun)) * 2.0;
 vec3 g = floor(d * 130.0); c += step(0.9965, h(g)) * smoothstep(0.3, 0.8, y) * 0.5 * (0.6 + 0.4 * sin(uTime * 2.0 + h(g.zxy) * 20.0));
 float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(0.56, 0.60, 0.70) * (l * 0.75 + 0.05), c, uHue); gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.sky.renderOrder = -2; s.add(this.sky);
    // a ringed planet, built from blocks like everything else
    const giant = new THREE.Group(), dots: THREE.Matrix4[] = [], tint: THREE.Color[] = [], m = new THREE.Matrix4(); for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) { const r = Math.hypot(x, y, z); if (r < 9.2 && r > 8) { dots.push(m.clone().setPosition(x, y, z)); tint.push(new THREE.Color([0x9a5bb8, 0xd77aa8, 0x6d4bb0, 0xb86fc4][Math.abs(Math.floor((y + Math.sin(x * 0.5) * 0.8) / 2)) % 4])); } }
    for (let a = 0; a < 220; a++) { const r = 12.5 + (a % 4) * 1.1, t = a / 220 * Math.PI * 2; dots.push(new THREE.Matrix4().makeRotationY(t).setPosition(Math.cos(t) * r, 0, Math.sin(t) * r)); tint.push(new THREE.Color(a % 4 === 1 ? 0xffe3b8 : 0x8f7ad0)); }
    const ball = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.distant(false), dots.length); dots.forEach((d, i) => { ball.setMatrixAt(i, d); ball.setColorAt(i, tint[i]); }); giant.add(ball); giant.position.set(120, 120, -250); giant.scale.setScalar(4.6); giant.rotation.set(0.42, 0, -0.32); this.far.add(giant);
    // islands too far to reach
    const cubes: [number, number, number, number, THREE.Color][] = [], tone = (c: number) => new THREE.Color(c); for (const [ix, iy, iz, r] of [[-70, 4, 60, 13], [175, 18, 95, 16], [-95, 30, -30, 18], [170, -6, 10, 12], [40, 34, -110, 22], [-60, -10, 170, 10], [160, 26, 190, 14]]) for (let x = -r; x <= r; x += 2) for (let z = -r; z <= r; z += 2) { const t = 1 - Math.hypot(x, z) / r - noise(x / 4 + ix, z / 4) * 0.25; if (t <= 0) continue; const deep = 2 + t * r * 0.9 + noise(x / 3, z / 3, 5) * 4; cubes.push([ix + x, iy, iz + z, 1.6, tone(0x74c94f)], [ix + x, iy - 1 - deep / 2, iz + z, deep, tone(0x8b86a0)]); if (noise(x * 1.7 + ix, z * 1.7, 9) > 0.8) cubes.push([ix + x, iy + 4, iz + z, 5, tone(0xff96c5)]); }
    const isles = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1, 2), this.distant(), cubes.length); cubes.forEach(([x, y, z, h, c], i) => { isles.setMatrixAt(i, new THREE.Matrix4().makeScale(h === 5 ? 1.8 : 1, h, h === 5 ? 1.8 : 1).setPosition(x, y, z)); isles.setColorAt(i, c); }); this.far.add(isles); s.add(this.far);
    this.clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false }), 150); this.clouds.frustumCulled = false; s.add(this.clouds);
  }
  private distant(fog = true) { const m = new THREE.MeshLambertMaterial({ fog }); m.onBeforeCompile = (p) => { Object.assign(p.uniforms, { uHue: hue.sky, uWaves: hue.waves, uTime: hue.time }); p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uHue;${GREY}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = drain(diffuseColor.rgb, uHue);'); }; return m; }

  /** Rebuilds at most `most` chunks. */
  refresh(most = 3) {
    for (const c of this.voxels.dirty) {
      if (most-- <= 0) return; this.voxels.dirty.delete(c); const d = mesh(this.voxels, c); let m = this.chunks.get(c);
      if (!m) { m = new THREE.Mesh(new THREE.BufferGeometry(), this.stuff); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.chunks.set(c, m); this.scene.add(m); }
      m.geometry.dispose(); const g = m.geometry = new THREE.BufferGeometry(); m.visible = d.idx.length > 0; if (!m.visible) continue;
      g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3, true)); g.setAttribute('face', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('info', new THREE.BufferAttribute(d.info, 3)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); g.computeBoundingSphere();
    }
  }
  /** Swaps the world for a fresh one. */
  use(v: Voxels) { this.voxels = v; for (let i = 0; i < (SX / CHUNK) * (SZ / CHUNK); i++) v.dirty.add(i); }
  update(cam: THREE.Camera, time: number, k: number) {
    hue.time.value = time; hue.sky.value = k; this.sky.position.copy(cam.position); this.fog.color.copy(this.cold).lerp(this.warm, k); this.hemi.intensity = 1.7 - k * 0.3; this.sun.intensity = 1.9 + k * 1.4;
    const t = this.sun.target.position, q = 88 / 2048 * 8; t.set(Math.round(cam.position.x / q) * q, 14, Math.round(cam.position.z / q) * q); this.sun.position.copy(t).addScaledVector(SUN, 100);
    const m = new THREE.Matrix4(); for (let i = 0; i < 150; i++) { const g = Math.floor(i / 5), n = (a: number) => noise(g * 7.3 + a, a * 3.1, 21), low = g % 3 !== 0, w = 9 + noise(i, 3, 4) * 16, x = ((n(1) * 460 + time * (low ? 0.8 : 1.6) + (noise(i, 9, 2) - 0.5) * 26) % 460) - 180, z = n(2) * 420 - 130 + (noise(i, 5, 8) - 0.5) * 22; m.makeScale(w, 2 + (i % 5 === 0 ? 1.5 : 0), w * 0.7).setPosition(x, low ? -22 - n(3) * 14 : 72 + n(3) * 20, z); this.clouds.setMatrixAt(i, m); } this.clouds.instanceMatrix.needsUpdate = true;
  }
}
