/** Draws the ground, the sky and what is far away. Everything outside the waves of colour is grey. */
import * as THREE from 'three';
import { noise } from '../sim/build.ts';
import { CHUNK, SX, SZ, type Voxels } from '../sim/voxels.ts';
import { mesh, type Shape } from './mesher.ts';
import { TOWERS } from '../sim/neonhollow.ts';
import { MOODS, type Mood } from './moods.ts';
import { tileTexture } from './tiles.ts';
export const SUN = new THREE.Vector3(-0.56, 0.62, 0.42).normalize();
const WAVES = 5;
/** Shared by every surface that can lose its colour. */
export const hue = { waves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, -99, 0)) }, time: { value: 0 }, sky: { value: 0 } };
export const GREY = `
uniform vec4 uWaves[${WAVES}]; uniform float uTime;
vec2 hueAt(vec3 p) { float k = 0.0, rim = 0.0; for (int i = 0; i < ${WAVES}; i++) { float d = length(p.xz - uWaves[i].xy) + sin(p.x * 0.7 + p.y) * 0.5 + sin(p.z * 0.6 - p.y) * 0.5, r = uWaves[i].z; k = max(k, smoothstep(r, r - 5.0, d)); rim = max(rim, uWaves[i].w * smoothstep(2.2, 0.0, abs(d - r + 1.5))); } return vec2(k, rim); }
vec3 drain(vec3 c, float k) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return mix(vec3(0.50, 0.53, 0.62) * (l * 0.72 + 0.06), c, k); }`;
const c3 = (n: number) => new THREE.Color(n);

export class World {
  scene = new THREE.Scene(); sun = new THREE.DirectionalLight(0xffe2b8, 3.1); private sky: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private chunks = new Map<number, [THREE.Mesh, THREE.Mesh]>(); private stuff: THREE.MeshLambertMaterial; private green: THREE.MeshLambertMaterial; private clouds: THREE.InstancedMesh; private far = new THREE.Group(); private hemi = new THREE.HemisphereLight(0xbfe3ff, 0xc98f7a, 1.5); private fog = new THREE.Fog(0xffffff, 80, 420); private warm = new THREE.Color(0xf7a883); private cold = new THREE.Color(0x9aa2b4); private shine = { value: new THREE.Color() }; mood: Mood = MOODS.sunbreak;
  voxels: Voxels;
  constructor(v: Voxels) {
    this.voxels = v; const s = this.scene; s.fog = this.fog; s.add(this.sun, this.sun.target, this.hemi, this.far);
    const sh = this.sun.shadow; this.sun.castShadow = true; sh.mapSize.set(2048, 2048); Object.assign(sh.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 190 }); sh.bias = -0.0006; sh.normalBias = 0.07;
    const tiles = { value: tileTexture() }, ground = (plants: boolean) => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (p) => {
      Object.assign(p.uniforms, { uTiles: tiles, uWaves: hue.waves, uTime: hue.time, uShine: this.shine });
      p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 info; attribute vec2 face; attribute vec4 rim; uniform float uTime; varying vec3 vInfo; varying vec2 vFace; varying vec3 vAt; flat varying vec3 vSide; varying vec4 vRim;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvInfo = info.xyz; vFace = face; vAt = position; vSide = normal; vRim = rim;${plants ? '\ntransformed.xz += info.w * vec2(sin(uTime * 1.7 + position.x * 0.6 + position.z * 0.4), cos(uTime * 1.3 + position.z * 0.7)) * 0.07;' : ''}`);
      p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2DArray uTiles; uniform vec3 uShine; varying vec3 vInfo; varying vec2 vFace; varying vec3 vAt; flat varying vec3 vSide; varying vec4 vRim;${GREY}`)
        .replace('#include <map_fragment>', `vec4 tile = texture(uTiles, vec3(${plants ? 'vFace' : 'vFace * 0.25'}, floor(vInfo.x + 0.5))); vec2 hk = hueAt(vAt); float edge = 0.0;${plants ? '' : `
 vec2 cell = fract(vFace); vec4 off = vec4(cell.x, 1.0 - cell.x, cell.y, 1.0 - cell.y), lip = vRim * smoothstep(0.13, 0.0, off); edge = max(max(lip.x, lip.y), max(lip.z, lip.w));
 tile.rgb *= 0.90 + 0.2 * smoothstep(0.2, 0.8, sin(vAt.x * 0.31 + sin(vAt.z * 0.23) * 2.0) * sin(vAt.z * 0.27 + vAt.y * 0.2) * 0.5 + 0.5); tile.rgb = mix(tile.rgb, tile.rgb * 1.15 + 0.035, edge);`}
 diffuseColor.rgb = drain(tile.rgb, hk.x) * mix(0.3, 1.0, vInfo.y);`)
        // a bare edge of something built is rounded off: the light turns the corner little by little
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>${plants ? '\nnormal = normalize(vNormal);' : `\n{ vec3 T = abs(vSide.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(vSide.z, 0.0, -vSide.x), U = cross(vSide, T); vec3 bend = T * (lip.y - lip.x) + U * (lip.w - lip.z); if (edge > 0.0) normal = normalize((viewMatrix * vec4(normalize(vSide + bend * 0.95), 0.0)).xyz); }`}`)
        .replace('#include <emissivemap_fragment>', `float beat = 0.85 + 0.15 * sin(uTime * 2.0 + vAt.x + vAt.z); totalEmissiveRadiance += tile.rgb * vInfo.z * hk.x * beat * 1.5 + vec3(1.0, 0.72, 0.3) * hk.y * 2.2;${plants ? '' : ' { vec3 eye = normalize(vViewPosition); float f = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 3.0); totalEmissiveRadiance += uShine * tile.a * (0.06 + f * 0.8) * mix(0.35, 1.0, hk.x) * vInfo.y; }'}`);
    }; m.customProgramCacheKey = () => plants ? 'plants' : 'ground'; return m; };
    this.stuff = ground(false); this.green = ground(true);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN }, uHue: hue.sky, uTime: hue.time, uA: { value: c3(0) }, uB: { value: c3(0) }, uC: { value: c3(0) }, uD: { value: c3(0) }, uGlare: { value: c3(0) }, uAurora: { value: 0 }, uStars: { value: 0 } }, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uSun, uA, uB, uC, uD, uGlare; uniform float uHue, uTime, uAurora, uStars; varying vec3 vDir;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i.xyx), h((i + vec2(1.0, 0.0)).xyx), f.x), mix(h((i + vec2(0.0, 1.0)).xyx), h((i + 1.0).xyx), f.x), f.y); }
void main(){ vec3 d = normalize(vDir); float y = d.y; vec3 c = mix(uA, uB, smoothstep(-0.4, 0.02, y)); c = mix(c, uC, smoothstep(0.0, 0.32, y)); c = mix(c, uD, smoothstep(0.24, 0.95, y));
 float s = max(dot(d, uSun), 0.0); c += uGlare * (pow(s, 6.0) * 0.26 + pow(s, 90.0) * 0.5) + uGlare * smoothstep(0.99905, 0.99935, s) * 2.6;
 vec2 w = d.xz / (abs(y) + 0.16); float veil = n2(w * vec2(0.8, 2.3) + vec2(uTime * 0.006, 0.0)) * 0.6 + n2(w * vec2(2.1, 6.0)) * 0.4; c = mix(c, mix(c, vec3(1.0, 0.94, 0.9), 0.55), smoothstep(0.55, 0.9, veil) * smoothstep(0.03, 0.3, y));
 vec3 q = d * 150.0, g = floor(q); vec3 o = fract(q) - 0.5; float a = h(g); c += step(0.988, a) * smoothstep(0.32, 0.0, length(o)) * smoothstep(0.1, 0.7, y) * uStars * (0.6 + 0.4 * sin(uTime * 2.0 + a * 900.0)) * 1.6;
 if (uAurora > 0.0 && y > 0.0) { vec2 p = d.xz / (y + 0.25); float f = 0.0; for (int i = 0; i < 3; i++) { float k = float(i); float line = p.y * 1.2 + sin(p.x * (1.1 + k * 0.5) + uTime * (0.10 + k * 0.05) + k * 2.0) * 0.55 - 0.5 + k * 0.7; f += exp(-abs(line) * 5.0) * (0.55 + 0.45 * n2(vec2(p.x * 9.0 + k * 7.0, uTime * 0.3))); } c += mix(vec3(0.10, 1.0, 0.62), vec3(0.62, 0.25, 1.0), smoothstep(0.15, 0.8, y)) * f * uAurora * smoothstep(0.02, 0.2, y); }
 float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(0.56, 0.60, 0.70) * (l * 0.75 + 0.05), c, uHue); gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.sky.renderOrder = -2; s.add(this.sky);
    this.clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), this.distant(true, 0.32), 170); this.clouds.frustumCulled = false; s.add(this.clouds); this.dress('sunbreak');
  }
  private distant(fog = true, lift = 0) { const m = new THREE.MeshLambertMaterial({ fog, vertexColors: !lift }); m.onBeforeCompile = (p) => { Object.assign(p.uniforms, { uHue: hue.sky, uWaves: hue.waves, uTime: hue.time }); p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uHue;${GREY}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = drain(diffuseColor.rgb, uHue);').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${lift.toFixed(2)};`); }; m.customProgramCacheKey = () => 'far' + lift; return m; }
  /** Light, sky and what is far away, for one world. */
  dress(id: string) {
    const d = this.mood = MOODS[id] ?? MOODS.sunbreak, u = this.sky.material.uniforms; [u.uA, u.uB, u.uC, u.uD].forEach((q, i) => q.value.set(d.sky[i])); u.uGlare.value.set(d.sun).multiplyScalar(0.9); u.uAurora.value = d.aurora; u.uStars.value = d.stars; SUN.set(...d.at).normalize(); this.sun.color.set(d.sun); this.hemi.color.set(d.above); this.hemi.groundColor.set(d.below); this.warm.set(d.fog); this.fog.near = d.near; this.fog.far = d.far; this.shine.value.set(d.sky[2]).lerp(c3(0xffffff), 0.25); (this.clouds.material as THREE.MeshLambertMaterial).color.set(d.cloud);
    for (const q of [...this.far.children]) { this.far.remove(q); q.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
    this.clouds.visible = !d.city; if (d.city) { this.city(); return; }
    // a planet with rings
    const giant = new THREE.Group(), ball = new THREE.SphereGeometry(9, 72, 48), col: number[] = [], at = ball.getAttribute('position'), tones = d.planet.map(c3), t = new THREE.Color(); for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i), b = y * 0.62 + noise(x * 0.35 + 40, z * 0.35 + y * 0.5, 3) * 1.6 + 20, k = Math.floor(b), w = Math.min(1, (b - k) * 3); t.copy(tones[k % 3]).lerp(tones[(k + 1) % 3], w); col.push(t.r, t.g, t.b); } ball.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const ring = new THREE.RingGeometry(11.6, 17, 128, 14).rotateX(-Math.PI / 2), rp = ring.getAttribute('position'), rc: number[] = []; for (let i = 0; i < rp.count; i++) { const r = Math.hypot(rp.getX(i), rp.getZ(i)); t.copy(tones[3]).lerp(tones[2], noise(r * 2.3, 1, 8)); rc.push(t.r, t.g, t.b); } ring.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); const rm = this.distant(false); rm.side = THREE.DoubleSide; rm.transparent = true; rm.opacity = 0.82;
    giant.add(new THREE.Mesh(ball, this.distant(false)), new THREE.Mesh(ring, rm)); giant.position.set(120, 120, -250); giant.scale.setScalar(4.6); giant.rotation.set(0.42, 0, -0.32); this.far.add(giant);
    // islands too far to reach: a cap of green on a root of rock, with tall flowers
    const pos: number[] = [], tint: number[] = [], idx: number[] = [], top = c3(d.isle[0]), rock = c3(d.isle[1]), tree = c3(d.isle[2]), put = (x: number, y: number, z: number, c: THREE.Color, k = 1) => { pos.push(x, y, z); tint.push(c.r * k, c.g * k, c.b * k); return pos.length / 3 - 1; };
    for (const [ix, iy, iz, r] of [[-70, 4, 60, 13], [175, 18, 95, 16], [-95, 30, -30, 18], [170, -6, 10, 12], [40, 34, -110, 22], [-60, -10, 170, 10], [160, 26, 190, 14]]) {
      const N = 28, wob = (a: number, s: number) => 0.8 + noise(Math.cos(a) * 1.8 + ix, Math.sin(a) * 1.8 + iz, s) * 0.4, rows: number[][] = [], shelf = [[0.01, 1.6, 0], [0.45, 1.3, 0], [0.8, 0.6, 0], [1, 0, 0], [1.02, -0.7, 1], [0.8, -3, 1], [0.5, -r * 0.55, 1], [0.24, -r * 0.95, 1], [0.01, -r * 1.35, 1]];
      for (const [k, y, side] of shelf) rows.push(Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, w = wob(a, 5) * k * r, j = side ? noise(i * 0.9 + y, y, 7) * 2 : noise(i, k * 5, 6) * 0.9; return put(ix + Math.cos(a) * w, iy + y - j, iz + Math.sin(a) * w, side ? rock : top, 0.85 + noise(i * 0.7, y, 9) * 0.3); }));
      for (let q = 1; q < rows.length; q++) for (let i = 0; i < N; i++) { const a = rows[q - 1][i], b = rows[q - 1][(i + 1) % N], c = rows[q][i], e = rows[q][(i + 1) % N]; idx.push(a, b, c, b, e, c); }
      for (let i = 0; i < r * 0.8; i++) { const a = noise(i * 3.3, ix, 2) * 6.28 * 2, w = noise(i * 1.7, iz, 4) * r * 0.8, x = ix + Math.cos(a) * w, z = iz + Math.sin(a) * w, s = 1.3 + noise(i, 5, 5) * 1.5, h = 3 + noise(i, 6, 6) * 4, g = new THREE.ConeGeometry(s, s * 0.9, 9, 1).rotateX(Math.PI).toNonIndexed(), q = new THREE.CylinderGeometry(0.14, 0.24, h, 5, 1, true).toNonIndexed(); for (const [m, dy, k0] of [[g, 1 + h, 1], [q, 0.6 + h / 2, 0.55]] as const) { const p = m.getAttribute('position'); for (let k = 0; k < p.count; k++) idx.push(put(x + p.getX(k), iy + dy + p.getY(k), z + p.getZ(k), tree, k0)); m.dispose(); } }
    }
    const isles = new THREE.BufferGeometry(); isles.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); isles.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); isles.setIndex(idx); isles.computeVertexNormals(); this.far.add(new THREE.Mesh(isles, this.distant()));
    if (d.sea) { const [y, deep, foam] = d.sea, m = new THREE.ShaderMaterial({ fog: false, uniforms: { uTime: hue.time, uHue: hue.sky, uDeep: { value: c3(deep) }, uFoam: { value: c3(foam) }, uFog: { value: this.fog.color }, uEye: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }', fragmentShader: `uniform float uTime, uHue; uniform vec3 uDeep, uFoam, uFog; varying vec3 vP;
void main(){ vec2 p = vP.xz * 0.22; float a = sin(p.x + sin(p.y * 0.7 + uTime * 0.5) * 1.3 + uTime * 0.4), b = sin(p.y * 1.3 + sin(p.x * 0.9 - uTime * 0.4) * 1.6), l = smoothstep(0.93, 1.0, 1.0 - abs(a * 0.5 + b * 0.5)); vec3 c = mix(uDeep, uFoam, l * 0.35 + (a * b * 0.5 + 0.5) * 0.12); float d = length(vP - cameraPosition), k = smoothstep(40.0, 330.0, d); float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(0.5, 0.53, 0.62) * (g * 0.75 + 0.05), c, uHue); gl_FragColor = vec4(mix(c, uFog, k), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const q = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), m); q.position.set(48, y, 90); this.far.add(q); }
  }

  /** Towers that hang all round, with their windows, up to a roof lost in the dark. */
  private city() {
    const list: number[][] = TOWERS.map(([x, z, w, e, low]) => [x + w / 2, z + e / 2, w, e, 47.5, 96, low]), rnd = (i: number, k: number) => noise(i * 7.13 + 3, k * 5.7, 77); for (let i = 0; i < 420; i++) { const a = i * 2.39996, r = 62 + Math.sqrt(i / 420) * 230, x = 48 + Math.cos(a) * r * 0.9, z = 92 + Math.sin(a) * r * 1.15; if (x > -14 && x < 110 && z > -14 && z < 206) continue; const w = 9 + rnd(i, 1) * 15; list.push([x, z, w, 9 + rnd(i, 2) * 15, 4 + rnd(i, 3) ** 2 * 74 - r * 0.02, 120, i]); }
    const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), m = new THREE.ShaderMaterial({ fog: false, uniforms: { uTime: hue.time, uHue: hue.sky, uFog: { value: this.fog.color } }, vertexShader: 'varying vec3 vP, vN; varying float vId; void main(){ vec4 q = instanceMatrix * vec4(position, 1.0); vP = q.xyz; vN = normal; vId = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071); gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: `uniform float uTime, uHue; uniform vec3 uFog; varying vec3 vP, vN; varying float vId;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + vId * 41.0) * 43758.5453); }
void main(){ float d = length(vP - cameraPosition), side = abs(vN.x) > 0.5 ? vP.z : vP.x; vec3 c = mix(vec3(0.030, 0.028, 0.085), vec3(0.062, 0.050, 0.15), abs(vN.x)); vec2 u = vec2(side * 0.62, vP.y * 0.5), i = floor(u), f = fract(u); float on = h(i), win = step(0.22, f.x) * step(f.x, 0.78) * step(0.25, f.y) * step(f.y, 0.75); vec3 tone = on < 0.72 ? vec3(1.0, 0.62, 0.25) : on < 0.88 ? vec3(0.25, 0.75, 1.0) : vec3(1.0, 0.3, 0.7);
 if (abs(vN.y) < 0.5) { c += tone * win * step(0.56 + 0.2 * smoothstep(60.0, 170.0, d), on) * mix(0.8, 0.22, smoothstep(35.0, 190.0, d)); float sign = step(0.86, vId) * step(abs(f.x - 0.5), 0.5) * step(mod(i.x, 5.0), 0.5) * step(0.12, f.y); c = mix(c, (vId > 0.93 ? vec3(1.0, 0.18, 0.6) : vec3(0.15, 0.9, 1.0)) * (1.1 + 0.3 * sin(uTime * 2.0 + vId * 90.0)), sign); } else c = (vId > 0.5 ? vec3(1.0, 0.22, 0.62) : vec3(0.2, 0.7, 1.0)) * 0.55;
 c = mix(c, vec3(0.012, 0.010, 0.035), smoothstep(48.0, 88.0, vP.y)); c = mix(c, uFog * 0.75, smoothstep(50.0, 300.0, d) * (1.0 - smoothstep(30.0, 90.0, vP.y) * 0.75)); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(0.5, 0.53, 0.62) * (l * 0.9 + 0.03), c, uHue); gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), q = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Matrix4(); list.forEach(([x, z, w, e, low, top], i) => { o.makeScale(w, top - low, e).setPosition(x, low, z); q.setMatrixAt(i, o); }); q.frustumCulled = false; this.far.add(q);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0818, fog: false })); roof.position.set(48, 95, 92); this.far.add(roof);
  }

  /** Rebuilds at most `most` chunks. */
  refresh(most = 3) {
    for (const c of this.voxels.dirty) {
      if (most-- <= 0) return; this.voxels.dirty.delete(c); const d = mesh(this.voxels, c); let pair = this.chunks.get(c);
      if (!pair) { pair = [new THREE.Mesh(new THREE.BufferGeometry(), this.stuff), new THREE.Mesh(new THREE.BufferGeometry(), this.green)]; pair[0].castShadow = true; for (const m of pair) { m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); } this.chunks.set(c, pair); }
      this.fill(pair[0], d.solid); this.fill(pair[1], d.plants);
    }
  }
  private fill(m: THREE.Mesh, d: Shape) { m.geometry.dispose(); const g = m.geometry = new THREE.BufferGeometry(); m.visible = d.idx.length > 0; if (!m.visible) return; g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3, true)); g.setAttribute('face', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('info', new THREE.BufferAttribute(d.info, 4)); g.setAttribute('rim', new THREE.BufferAttribute(d.rim, 4, true)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); g.computeBoundingSphere(); }
  /** Swaps the world for a fresh one. */
  use(v: Voxels) { this.voxels = v; for (let i = 0; i < (SX / CHUNK) * (SZ / CHUNK); i++) v.dirty.add(i); }
  update(cam: THREE.Camera, time: number, k: number) {
    const d = this.mood; hue.time.value = time; hue.sky.value = k; this.sky.position.copy(cam.position); this.fog.color.copy(this.cold).lerp(this.warm, k); this.hemi.intensity = d.fill + 0.2 * (1 - k); this.sun.intensity = d.bright * (0.58 + k * 0.42);
    /** Nobody can tell one blade from another sixty metres away. */ for (const [c, [, g]] of this.chunks) { const x = (c % (SX / CHUNK) + 0.5) * CHUNK - cam.position.x, z = (Math.floor(c / (SX / CHUNK)) + 0.5) * CHUNK - cam.position.z; g.visible = !!g.geometry.index && Math.hypot(x, z) < 62; }
    const t = this.sun.target.position, q = 88 / 2048 * 8; t.set(Math.round(cam.position.x / q) * q, 14, Math.round(cam.position.z / q) * q); this.sun.position.copy(t).addScaledVector(SUN, 100);
    const m = new THREE.Matrix4(); for (let i = 0; i < 170; i++) { const g = Math.floor(i / 10), n = (a: number) => noise(g * 7.3 + a, a * 3.1, 21), low = g % 3 !== 0, e = i % 10, s = 1 - Math.abs(e - 4.5) / 6.5, w = (5 + noise(i, 3, 4) * 7) * s, x = ((n(1) * 460 + time * (low ? 0.8 : 1.6)) % 460) - 180 + (e - 4.5) * 5.2, z = n(2) * 420 - 130 + (noise(i, 5, 8) - 0.5) * 11; m.makeScale(w * 1.25, w * 0.62, w).setPosition(x, (low && !d.sea ? -26 - n(3) * 14 : 74 + n(3) * 22) + w * 0.3, z); this.clouds.setMatrixAt(i, m); } this.clouds.instanceMatrix.needsUpdate = true;
  }
}
