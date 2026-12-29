/** What crosses the ground in a straight line: the lane that warns of it, and the wave itself. */
import * as THREE from 'three';
import type { Train } from '../sim/game.ts';
import { box as b, sculpt, skin } from './boxes.ts';
const MANY = 48, TONE = { wave: new THREE.Color(0x6fe6ff), train: new THREE.Color(0xff4a6a) };
export class Rails {
  group = new THREE.Group(); private lanes: THREE.InstancedMesh; private tones = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4); private time = { value: 0 }; private crest: THREE.InstancedMesh; private ice = skin(); private trams: THREE.Mesh[] = []; private paint = skin();
  constructor() {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.setAttribute('tone', this.tones); this.lanes = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: this.time }, vertexShader: 'attribute vec4 tone; varying vec4 vTone; varying vec2 vUv; varying float vLong; void main(){ vTone = tone; vUv = uv; vLong = length(instanceMatrix[2].xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uTime; varying vec4 vTone; varying vec2 vUv; varying float vLong; void main(){ float x = abs(vUv.x - 0.5), v = fract((vUv.y * vLong + x * 2.4) * 0.4 + uTime * 2.2), s = smoothstep(0.55, 0.6, v) * smoothstep(1.0, 0.95, v), rim = smoothstep(0.44, 0.47, x), end = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y); gl_FragColor = vec4(vTone.rgb * (0.35 + s * 1.1 + rim * 0.9), (0.16 + s * 0.45 + rim * 0.5) * vTone.a * end); }' }), MANY);
    this.crest = new THREE.InstancedMesh(sculpt([b(2.3, 2.1, 1, 0, 0.9, 0.1, 0x3f9fc0), b(2, 1, 0.9, 0.1, 2.1, -0.25, 0x8fe0f0, 0.25), b(1.5, 0.5, 0.7, -0.2, 2.75, -0.6, 0xeafcff, 0.5), b(0.6, 0.5, 0.6, 0.75, 2.55, -0.75, 0xeafcff, 0.5), b(2.3, 0.5, 1.6, 0, 0.2, -0.3, 0xdff8ff, 0.4)], 0.45), this.ice, MANY); this.crest.castShadow = true;
    // a tram: it runs towards -z with its nose at zero
    const car = (z: number, nose: boolean) => [b(2.7, 2.1, 5.9, 0, 1.55, z, 0x3a2f7a), b(2.76, 0.34, 5.94, 0, 0.72, z, 0xf0c35a, 0.1), b(2.78, 0.62, 5.3, 0, 1.95, z, 0xffd98a, 0.95), ...[-2, -1, 0, 1, 2].map((k) => b(2.82, 0.7, 0.22, 0, 1.95, z + k * 1.05, 0x2a2258)), b(2.3, 0.4, 5.5, 0, 2.72, z, 0x5a4aa8), b(0.3, 0.16, 5, 0, 2.98, z, 0xff5fb0, 1), b(2.2, 0.5, 5.2, 0, 0.36, z, 0x1c1a38), ...(nose ? [b(2.3, 1.5, 0.9, 0, 1.3, z - 3.1, 0xff4f9a), b(1.9, 0.6, 0.5, 0, 2.05, z - 3.3, 0x8df4ff, 0.8), b(0.5, 0.5, 0.3, -0.75, 1, z - 3.6, 0xfff6d0, 1), b(0.5, 0.5, 0.3, 0.75, 1, z - 3.6, 0xfff6d0, 1), b(2.5, 0.3, 1.1, 0, 0.35, z - 3.3, 0xf0c35a)] : [])], tram = sculpt([...car(3.5, true), ...car(9.8, false), b(1.6, 1.6, 0.6, 0, 1.4, 6.65, 0x1c1a38)], 0.3); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(tram, this.paint); m.castShadow = true; m.visible = false; this.trams.push(m); this.group.add(m); }
    for (const m of [this.lanes, this.crest]) { m.frustumCulled = false; m.count = 0; this.group.add(m); }
  }
  update(list: Train[], now: number) {
    this.time.value = now; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let n = 0, k = 0, r = 0;
    for (const t of list) {
      if (n >= MANY) break; const x = t.axis === 'x', mid = (t.a + t.b) / 2, yaw = x ? (t.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : t.dir > 0 ? Math.PI : 0, soon = 1 - Math.max(0, t.at - now) / Math.max(0.1, t.at - t.born), on = now >= t.at, tone = TONE[t.look]; q.setFromAxisAngle(Y, yaw);
      m.compose(p.set(x ? mid : t.lane, t.y + 0.08, x ? t.lane : mid), q, s.set(t.half * 2, 1, Math.abs(t.b - t.a))); this.lanes.setMatrixAt(n, m); this.tones.setXYZW(n++, tone.r, tone.g, tone.b, on ? 0.5 : 0.25 + soon * 0.75);
      if (t.look === 'train' && on && r < this.trams.length) { const o = this.trams[r++]; o.visible = true; o.position.set(x ? t.pos : t.lane, t.y - 0.04 + Math.sin(now * 40) * 0.02, x ? t.lane : t.pos); o.rotation.y = yaw; }
      if (t.look === 'wave' && on) { const up = Math.min(1, (now - t.at) * 4, Math.max(0.05, Math.abs(t.b - t.pos) / 2)), w = 1 + Math.sin(now * 9 + t.lane) * 0.06; m.compose(p.set(x ? t.pos : t.lane, t.y - 0.1, x ? t.lane : t.pos), q, s.set(1, up * w, 1)); this.crest.setMatrixAt(k++, m); }
    }
    for (; r < this.trams.length; r++) this.trams[r].visible = false; this.lanes.count = n; this.crest.count = k; this.lanes.instanceMatrix.needsUpdate = this.crest.instanceMatrix.needsUpdate = this.tones.needsUpdate = true;
  }
}
