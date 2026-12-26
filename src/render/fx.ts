/** Sparks, pieces, smoke, tracers and flashes. Everything is a cube from a fixed pool, so a big fight costs the same as a small one. */
import * as THREE from 'three';
import { KINDS } from '../sim/blocks.ts';
import type { Bolt } from '../sim/game.ts';
import type { Broken, Voxels } from '../sim/voxels.ts';
const MANY = 1400;
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; life: number; full: number; from: THREE.Color; to: THREE.Color; fall: number; drag: number; bounce: boolean; grow: number; rx: number; ry: number; hot: number }
const c = (n: number) => new THREE.Color(n), R = Math.random, SMOKE = c(0x4a4458), BLACK = c(0x17131f);
export class Fx {
  group = new THREE.Group(); private bits: Bit[] = []; private cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), MANY); private bolts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 220);
  private rings: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; t: number; full: number; r: number }[] = []; private beams: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; t: number }[] = []; private lights: { l: THREE.PointLight; t: number; k: number }[] = [];
  /** Shake asked for by explosions; the camera reads it. */ shake = 0; private offs = new Map<number, THREE.Vector3>(); voxels: Voxels;
  constructor(v: Voxels) {
    this.voxels = v; this.cubes.frustumCulled = this.bolts.frustumCulled = false; this.cubes.setColorAt(0, c(0)); this.bolts.setColorAt(0, c(0)); this.group.add(this.cubes, this.bolts); const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide };
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(add)); m.visible = false; this.rings.push({ m, t: 0, full: 1, r: 1 }); this.group.add(m); }
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshBasicMaterial(add)); m.visible = false; this.beams.push({ m, t: 0 }); this.group.add(m); }
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffffff, 0, 14, 1.6); this.lights.push({ l, t: 0, k: 0 }); this.group.add(l); }
  }
  bit(o: Partial<Bit> & { x: number; y: number; z: number }) { if (this.bits.length >= MANY) this.bits.shift(); const l = o.life ?? 0.6; this.bits.push({ vx: 0, vy: 0, vz: 0, size: 0.1, life: l, full: l, from: BLACK, to: BLACK, fall: 14, drag: 0.6, bounce: false, grow: 0, rx: R() * 6, ry: R() * 6, hot: 1, ...o }); }
  light(x: number, y: number, z: number, colour: number, k: number, t: number) { const q = this.lights.reduce((a, b) => a.t < b.t ? a : b); q.l.position.set(x, y, z); q.l.color.set(colour); q.k = k; q.t = t; }
  ring(x: number, y: number, z: number, r: number, colour: number, t = 0.45) { const q = this.rings.reduce((a, b) => a.t < b.t ? a : b); q.m.position.set(x, y, z); q.m.material.color.set(colour); q.t = q.full = t; q.r = r; q.m.visible = true; }
  spark(x: number, y: number, z: number, colour: number, kind = 0, n = 7) { const a = c(colour); for (let i = 0; i < n; i++) this.bit({ x, y, z, vx: (R() - 0.5) * 9, vy: R() * 6, vz: (R() - 0.5) * 9, size: 0.05 + R() * 0.05, life: 0.18 + R() * 0.3, from: a, to: a, hot: 2.4 }); if (kind) for (let i = 0; i < 4; i++) this.bit({ x, y, z, vx: (R() - 0.5) * 4, vy: R() * 4, vz: (R() - 0.5) * 4, size: 0.07, life: 0.6, from: c(KINDS[kind].chip), to: c(KINDS[kind].chip), bounce: true, hot: 0.7 }); }
  boom(x: number, y: number, z: number, r: number, colour: number) {
    const a = c(colour), white = c(0xfff3c8), n = Math.round(10 + r * 13);
    for (let i = 0; i < n; i++) { const t = R() * 6.28, u = R() * 2 - 1, s = Math.sqrt(1 - u * u), v = r * (1.5 + R() * 3.4); this.bit({ x, y, z, vx: Math.cos(t) * s * v, vy: u * v + 1.5, vz: Math.sin(t) * s * v, size: r * (0.09 + R() * 0.13), life: 0.25 + R() * 0.4, from: R() < 0.4 ? white : a, to: a, fall: -2, drag: 3.4, hot: 2.6 }); }
    if (r > 1.2) { for (let i = 0; i < r * 6; i++) { const t = R() * 6.28; this.bit({ x: x + Math.cos(t) * r * 0.3, y: y + R() * r * 0.3, z: z + Math.sin(t) * r * 0.3, vx: Math.cos(t) * r * 0.7, vy: 1 + R() * 2, vz: Math.sin(t) * r * 0.7, size: r * 0.12, life: 0.6 + R() * 0.7, from: SMOKE, to: BLACK, fall: -2.4, drag: 2, grow: 0.7, hot: 1 }); } this.ring(x, y, z, r * 1.25, colour); }
    this.light(x, y, z, colour, 14 + r * 16, 0.28); this.shake = Math.max(this.shake, Math.min(1, r * 0.13));
  }
  nova(x: number, y: number, z: number) { for (let i = 0; i < 170; i++) { const t = i / 170 * 6.283, v = 13 + R() * 9, q = c([0xffd23d, 0xff6ad5, 0x5fe3ff][i % 3]); this.bit({ x: x + Math.cos(t) * 1.6, y: y - 0.6 + R() * 1.2, z: z + Math.sin(t) * 1.6, vx: Math.cos(t) * v, vy: R() * 4, vz: Math.sin(t) * v, size: 0.16 + R() * 0.2, life: 0.6 + R() * 0.6, from: q, to: q, fall: 5, drag: 0.9, hot: 2 }); } this.light(x, y + 1, z, 0xff9ad8, 20, 0.4); this.shake = 0.9; }
  /** A foe coming apart: the grey pieces get their colour back as they fly. */
  shatter(x: number, y: number, z: number, r: number, h: number, big = false) { const n = big ? 240 : Math.round(14 + r * h * 34), bright = [0xffb347, 0x5fe3ff, 0x8dff6a, 0xff6ad5, 0xffe07a, 0xb673ff]; for (let i = 0; i < n; i++) { const t = R() * 6.28, v = (big ? 5 : 2) + R() * (big ? 11 : 5); this.bit({ x: x + (R() - 0.5) * r * 2, y: y + R() * h, z: z + (R() - 0.5) * r * 2, vx: Math.cos(t) * v, vy: 2 + R() * (big ? 12 : 6), vz: Math.sin(t) * v, size: (big ? 0.25 : 0.12) + R() * (big ? 0.5 : 0.15), life: 0.9 + R() * (big ? 2 : 0.9), from: c(0x8b8fa3), to: c(bright[i % 6]), bounce: true, fall: 17, hot: 0.95 }); } }
  broke(list: Broken[], x: number, y: number, z: number) { const each = Math.max(1, Math.min(5, Math.floor(260 / list.length))); for (const q of list) { const col = c(KINDS[q.kind].chip); for (let i = 0; i < each; i++) { const dx = q.x + 0.5 - x, dy = q.y + 0.5 - y, dz = q.z + 0.5 - z, d = Math.max(0.5, Math.hypot(dx, dy, dz)), v = 3 + R() * 5; this.bit({ x: q.x + R(), y: q.y + R(), z: q.z + R(), vx: dx / d * v + (R() - 0.5) * 3, vy: Math.abs(dy / d) * v + 2 + R() * 4, vz: dz / d * v + (R() - 0.5) * 3, size: 0.14 + R() * 0.2, life: 0.9 + R() * 0.9, from: col, to: col, bounce: true, fall: 20, hot: 0.75 }); } } }
  beam(from: THREE.Vector3, to: THREE.Vector3, colour: number) { const q = this.beams.reduce((a, b) => a.t < b.t ? a : b); q.m.position.copy(from); q.m.lookAt(to); q.m.scale.set(0.05, 0.05, from.distanceTo(to)); q.m.material.color.set(colour).multiplyScalar(2.2); q.t = 0.34; q.m.visible = true; const n = Math.min(40, from.distanceTo(to) * 1.5); for (let i = 0; i < n; i++) { const k = i / n, p = from.clone().lerp(to, k); this.bit({ x: p.x, y: p.y, z: p.z, vx: (R() - 0.5) * 0.8, vy: (R() - 0.5) * 0.8, vz: (R() - 0.5) * 0.8, size: 0.05, life: 0.35 + R() * 0.4, from: c(colour), to: c(colour), fall: 0, hot: 2 }); } }
  /** A bolt starts at the eye but must be seen leaving the hand: remember how far apart they are and let it close. */
  leaves(b: Bolt, tip: THREE.Vector3) { this.offs.set(b.id, tip.clone().sub(new THREE.Vector3(b.x, b.y, b.z))); }
  update(dt: number, bolts: Bolt[], time: number, eye: THREE.Vector3) {
    /** Things right in front of the eye shrink, so nothing covers the screen. */ const near = (x: number, y: number, z: number) => Math.min(1, Math.max(0, (Math.hypot(x - eye.x, y - eye.y, z - eye.z) - 0.5) / 2.2));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(); let n = 0;
    this.bits = this.bits.filter((b) => { b.life -= dt; if (b.life <= 0) return false; const d = Math.max(0, 1 - b.drag * dt); b.vx *= d; b.vz *= d; b.vy = b.vy * d - b.fall * dt; const y = b.y + b.vy * dt; if (b.bounce && b.vy < 0 && this.voxels.solid(Math.floor(b.x), Math.floor(y - b.size / 2), Math.floor(b.z))) { b.vy *= -0.32; b.vx *= 0.6; b.vz *= 0.6; } else b.y = y; b.x += b.vx * dt; b.z += b.vz * dt; if (b.bounce ? Math.abs(b.vy) > 0.6 : true) { b.rx += dt * 5; b.ry += dt * 4; } return true; });
    for (const b of this.bits) { const k = b.life / b.full, z = b.size * (b.grow ? (1 + b.grow * (1 - k)) * Math.min(1, k * 2.5) : Math.min(1, k * 2)); m.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.rx, b.ry, 0)), s.setScalar(z * near(b.x, b.y, b.z))); this.cubes.setMatrixAt(n, m); this.cubes.setColorAt(n++, col.copy(b.to).lerp(b.from, k).multiplyScalar(b.hot)); }
    this.cubes.count = n; this.cubes.instanceMatrix.needsUpdate = true; this.cubes.instanceColor!.needsUpdate = true; n = 0; const alive = new Set<number>();
    for (const b of bolts) {
      alive.add(b.id); p.set(b.x, b.y, b.z); const off = this.offs.get(b.id), age = time - b.born; if (off) p.addScaledVector(off, Math.max(0, 1 - age * 7)); const v = s.set(b.vx, b.vy, b.vz).length(), ball = b.look !== 'laser'; q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), s.divideScalar(v || 1));
      if (n > 215) break; col.set(b.colour);
      if (!ball) { m.compose(p, q, s.set(b.size * 1.7, b.size * 1.7, b.mine ? 1.7 : 1.1)); this.bolts.setMatrixAt(n, m); this.bolts.setColorAt(n++, col.multiplyScalar(3)); }
      else if (b.look === 'rock') { m.compose(p, q.setFromEuler(e.set(time * 5, time * 3, 0)), s.setScalar(b.size * 2)); this.bolts.setMatrixAt(n, m); this.bolts.setColorAt(n++, col); }
      else { for (const [k, spin, hot] of [[1, 6, 2.2], [0.72, -9, 3.4]]) { m.compose(p, q.setFromEuler(e.set(time * spin, time * spin * 0.8, 0)), s.setScalar(b.size * 1.5 * k * (0.35 + 0.65 * near(p.x, p.y, p.z)))); this.bolts.setMatrixAt(n, m); this.bolts.setColorAt(n++, col.set(k < 1 ? 0xfff0b0 : b.colour).multiplyScalar(hot)); }
        if (R() < dt * (b.look === 'fireball' ? 130 : 55)) this.bit({ x: p.x, y: p.y, z: p.z, vx: (R() - 0.5) * 1.6, vy: (R() - 0.5) * 1.6, vz: (R() - 0.5) * 1.6, size: b.size * (0.4 + R() * 0.6), life: 0.22 + R() * 0.3, from: c(b.colour), to: c(b.look === 'orb' ? b.colour : 0xb01c10), fall: -2, hot: 2 }); }
    }
    for (const k of this.offs.keys()) if (!alive.has(k)) this.offs.delete(k);
    this.bolts.count = n; this.bolts.instanceMatrix.needsUpdate = true; this.bolts.instanceColor!.needsUpdate = true;
    for (const r of this.rings) if (r.t > 0) { r.t -= dt; const k = 1 - Math.max(0, r.t) / r.full, w = 1 - (1 - k) ** 3; r.m.scale.set(r.r * w, 1, r.r * w); r.m.material.opacity = (1 - k) * 0.9; r.m.visible = r.t > 0; }
    for (const r of this.beams) if (r.t > 0) { r.t -= dt; const k = Math.max(0, r.t / 0.34); r.m.scale.x = r.m.scale.y = 0.09 * k * k + 0.005; r.m.material.opacity = k; r.m.visible = r.t > 0; }
    for (const l of this.lights) { l.t = Math.max(0, l.t - dt); l.l.intensity = l.k * Math.min(1, l.t * 5); } this.shake = Math.max(0, this.shake - dt * 2.2);
  }
}
