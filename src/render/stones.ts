/** Draws the sky routes: stones, flags, the gate where each one starts and the chest where it ends. All stones of one kind are one drawing. */
import * as THREE from 'three';
import type { Game } from '../sim/game.ts';
import type { Realm } from '../sim/realm.ts';
import { HOLDS, pose, slabs, type Route, type Slab, type Stone } from '../sim/routes.ts';
import { box as b, part, sculpt, skin, type Box } from './boxes.ts';
const TAU = Math.PI * 2, GOLD = 0xf0c35a, CREAM = 0xfff1d0;
const ring = (n: number, r: number, f: (x: number, z: number, a: number) => Box): Box[] => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return f(Math.cos(a) * r, Math.sin(a) * r, a); });
/** What the ordinary stone of each world looks like, two metres wide with its top at zero. */
const BASE: Record<Route['look'], Box[]> = {
  petal: [b(2, 0.26, 2, 0, -0.13, 0, 0x7fc458), b(1.7, 0.4, 1.7, 0, -0.42, 0, 0x9a6a4a), b(1.1, 0.5, 1.1, 0.05, -0.8, 0, 0x8d8fa0), b(0.5, 0.5, 0.5, -0.05, -1.2, 0.05, 0x7d7f94)],
  ice: [b(2, 0.3, 2, 0, -0.15, 0, 0xf2f8ff), b(1.8, 0.4, 1.8, 0, -0.45, 0, 0x9fdcf0, 0.15), b(1.0, 0.7, 1.0, 0, -0.9, 0, 0x6fbfe0, 0.2), b(0.4, 0.7, 0.4, 0.1, -1.4, 0, 0x5aa8d8, 0.25)],
  leaf: [b(2, 0.24, 2, 0, -0.12, 0, 0x9a6b42), b(0.1, 0.27, 2.02, -0.4, -0.12, 0, 0x74492e), b(0.1, 0.27, 2.02, 0.4, -0.12, 0, 0x74492e), ...ring(6, 0.8, (x, z) => b(0.34, 0.3, 0.34, x, -0.34, z, 0x4fae5a)), b(0.7, 0.6, 0.7, 0, -0.5, 0, 0x6b4a3a)],
  neon: [b(2, 0.22, 2, 0, -0.11, 0, 0x3a3f6a), b(2.04, 0.08, 0.1, 0, -0.03, 0.97, 0xffe07a, 0.9), b(2.04, 0.08, 0.1, 0, -0.03, -0.97, 0xffe07a, 0.9), b(0.1, 0.08, 2.04, 0.97, -0.03, 0, 0xffe07a, 0.9), b(0.1, 0.08, 2.04, -0.97, -0.03, 0, 0xffe07a, 0.9), b(1.2, 0.4, 1.2, 0, -0.4, 0, 0x2a2c50)],
};
const FRAIL: Record<Route['look'], Box[]> = {
  petal: [...ring(7, 0.62, (x, z, a) => b(0.84, 0.12, 0.56, x, -0.08, z, 0xff9ac4, 0.12, [0, -a, 0.08])), b(0.62, 0.2, 0.62, 0, -0.08, 0, 0xffd34d, 0.35), b(0.12, 1.1, 0.12, 0, -0.7, 0, 0x5fae5a)],
  ice: [b(1.0, 0.13, 1.06, -0.5, -0.07, -0.45, 0xbfeeff, 0.3), b(0.92, 0.13, 0.86, 0.5, -0.07, -0.5, 0xd6f6ff, 0.3), b(0.86, 0.13, 0.96, -0.54, -0.07, 0.52, 0xd6f6ff, 0.3), b(1.0, 0.13, 1.1, 0.46, -0.07, 0.45, 0xbfeeff, 0.3)],
  leaf: [...ring(6, 0.56, (x, z, a) => b(0.96, 0.1, 0.66, x, -0.07, z, 0x7dd45a, 0.06, [0, -a, 0.06])), b(0.4, 0.14, 0.4, 0, -0.05, 0, 0xc9f08a, 0.2), b(0.1, 0.9, 0.1, 0, -0.55, 0, 0x4a8a3c)],
  neon: [b(1.96, 0.12, 1.96, 0, -0.07, 0, 0x5a3f7a), b(1.3, 0.14, 0.14, 0, -0.05, 0, 0xffb347, 0.9, [0, 0.78, 0]), b(1.3, 0.14, 0.14, 0, -0.05, 0, 0xffb347, 0.9, [0, -0.78, 0])],
};
const MAKE = (kind: Stone, look: Route['look']): Box[] => kind === 'crumble' ? FRAIL[look] : kind === 'blink' ? [b(2, 0.16, 2, 0, -0.08, 0, 0xffffff, 0.75), b(1.5, 0.18, 1.5, 0, -0.08, 0, 0xc8c8e0, 0.3)]
  : kind === 'lift' ? [...BASE[look].slice(0, 2), ...ring(8, 0.96, (x, z) => b(0.24, 0.2, 0.24, x, -0.2, z, 0x5fe3ff, 1)), b(0.5, 0.3, 0.5, 0, -0.72, 0, 0x5fe3ff, 1)]
  : kind === 'bounce' ? [b(2, 0.34, 2, 0, -0.17, 0, 0x5fe8a0, 0.35), b(1.5, 0.26, 1.5, 0, -0.02, 0, 0x7dffb0, 0.9), b(0.6, 0.9, 0.6, 0, -0.7, 0, CREAM), ...ring(5, 0.8, (x, z) => b(0.26, 0.12, 0.26, x, 0, z, 0xffffff, 0.8))]
  : kind === 'flag' ? [...BASE[look], ...ring(12, 0.94, (x, z) => b(0.2, 0.12, 0.2, x, 0, z, CREAM))] : [...BASE[look], ...ring(18, 0.95, (x, z) => b(0.16, 0.16, 0.16, x, 0.02, z, GOLD, 0.5))];
const TONE = { pink: new THREE.Color(0xff5fb0), blue: new THREE.Color(0x4fc8ff), plain: new THREE.Color(0xffffff), warm: new THREE.Color(0xffb090) };
export class Stones {
  group = new THREE.Group(); private sets: { kind: Stone; mesh: THREE.InstancedMesh; of: { s: Slab; n: number }[] }[] = []; private list: { route: Route; slabs: Slab[] }[] = []; private flags: { g: THREE.Group; cloth: THREE.Mesh; n: number; i: number }[] = []; private ends: { g: THREE.Group; lid: THREE.Group; k: number; n: number }[] = []; private motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd98a).multiplyScalar(1.5) }), 400); private trail: THREE.Vector3[][] = []; private mat = skin(); private cloth = skin();
  constructor() { this.cloth.side = THREE.DoubleSide; this.motes.frustumCulled = false; this.motes.count = 0; this.group.add(this.motes); }
  dress(r: Realm) {
    for (const q of [...this.group.children]) if (q !== this.motes) { this.group.remove(q); q.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } this.sets = []; this.flags = []; this.ends = []; this.list = r.routes.map((route) => ({ route, slabs: slabs(route) }));
    this.trail = this.list.map(({ slabs: q }) => q.slice(1).flatMap((s, i) => { const a = q[i]; return [0.3, 0.5, 0.7].map((k) => new THREE.Vector3(a.x0 + (s.x0 - a.x0) * k, a.y0 + (s.y0 - a.y0) * k + 1 + Math.sin(k * Math.PI) * 1.1, a.z0 + (s.z0 - a.z0) * k)); }));
    for (const kind of ['rock', 'flag', 'crumble', 'blink', 'lift', 'bounce', 'end'] as Stone[]) { const of = this.list.flatMap(({ slabs: q }, n) => q.filter((s) => s.kind === kind).map((s) => ({ s, n }))); if (!of.length) continue; const mesh = new THREE.InstancedMesh(sculpt(MAKE(kind, r.routes[0].look), 0.3, 1), this.mat, of.length); mesh.frustumCulled = false; mesh.castShadow = kind !== 'blink'; mesh.receiveShadow = true; this.sets.push({ kind, mesh, of }); this.group.add(mesh); }
    this.list.forEach(({ route, slabs: q }, n) => q.forEach((s) => {
      if (s.kind === 'flag') { const g = new THREE.Group(), next = q[s.i + 1], face = next ? Math.atan2(-(next.x0 - s.x0), -(next.z0 - s.z0)) : 0, tone = [0, 0x7dffb0, 0xffd34d, 0xff6a8a][route.hard]; let cloth: THREE.Mesh;
        if (s.i === 0) { // a gate one walks through: two poles, a banner, and as many stars as it is hard
          g.add(part([b(0.16, 3.4, 0.16, -1.3, 1.7, -1.2, 0x7a4c2f), b(0.16, 3.4, 0.16, 1.3, 1.7, -1.2, 0x7a4c2f), b(0.3, 0.3, 0.3, -1.3, 3.5, -1.2, GOLD, 0.6), b(0.3, 0.3, 0.3, 1.3, 3.5, -1.2, GOLD, 0.6), ...Array.from({ length: route.hard }, (_, i) => [0, 0.785].map((t) => b(0.3, 0.3, 0.12, (i - (route.hard - 1) / 2) * 0.62, 3.02, -1.14, 0xfff6d0, 1, [0, 0, t]))).flat()], this.mat, 0.4)); cloth = part([b(2.5, 0.8, 0.06, 0, 0, 0, tone, 0.2)], this.cloth, 0.3); cloth.position.set(0, 3.02, -1.2); }
        else { g.add(part([b(0.1, 2.2, 0.1, 1.2, 1.1, 1.2, CREAM), b(0.2, 0.2, 0.2, 1.2, 2.25, 1.2, GOLD, 0.6)], this.mat, 0.4)); cloth = part([b(0.9, 0.55, 0.05, 0.45, 0, 0, tone, 0.3)], this.cloth, 0.3); cloth.position.set(1.2, 1.85, 1.2); }
        g.add(cloth); g.position.set(s.x0, s.y0, s.z0); g.rotation.y = face; this.flags.push({ g, cloth, n, i: s.i }); this.group.add(g); }
      if (s.kind === 'end') { const g = new THREE.Group(), lid = new THREE.Group(), was = q[s.i - 1]; g.add(part([b(1.1, 0.52, 0.72, 0, 0.27, 0, 0x5fa8d0), b(0.14, 0.56, 0.78, -0.4, 0.27, 0, GOLD, 0.12), b(0.14, 0.56, 0.78, 0.4, 0.27, 0, GOLD, 0.12), b(0.96, 0.1, 0.6, 0, 0.5, 0, 0xffe07a, 1), ...ring(3, 1.75, (x, z) => b(0.12, 2.6, 0.12, x, 1.3, z, CREAM)), ...ring(3, 1.75, (x, z) => b(0.34, 0.34, 0.34, x, 2.75, z, 0xffd98a, 1))], this.mat, 0.3)); lid.position.set(0, 0.54, 0.36); lid.add(part([b(1.12, 0.32, 0.74, 0, 0.1, -0.36, 0x5fa8d0), b(0.14, 0.36, 0.8, -0.4, 0.1, -0.36, GOLD, 0.12), b(0.14, 0.36, 0.8, 0.4, 0.1, -0.36, GOLD, 0.12), b(0.22, 0.24, 0.08, 0, 0, -0.74, 0xfff0b0, 0.8)], this.mat, 0.4)); g.add(lid); g.position.set(s.x0, s.y0, s.z0); g.rotation.y = Math.atan2(was.x0 - s.x0, was.z0 - s.z0) + Math.PI; this.ends.push({ g, lid, k: 0, n }); this.group.add(g); }
    }));
  }
  update(g: Game, time: number, dt: number, title: boolean) {
    const r = g.story?.routes, m = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), big = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0); this.group.visible = title || !!r; if (!this.group.visible) return;
    for (const q of this.sets) { q.of.forEach(({ s, n }, k) => { let o = s; if (r && !title) o = r.list[n].slabs[s.i]; else pose(s, time); const half = o.half; let y = o.y, w = 1, spin = 0; c.copy(TONE.plain);
      if (o.kind === 'crumble') { if (o.trod) { const t = (g.time - o.trod) / HOLDS; if (t < 1) { y += Math.sin(time * 60) * 0.03 * t; c.lerp(TONE.warm, t); } else { y -= Math.min(9, (t - 1) * 7); w = Math.max(0, 1.6 - t * 0.6); spin = (t - 1) * 2; } if (g.time > o.back - 0.3) { w = 1 - (o.back - g.time) / 0.3; y = o.y; spin = 0; } } y += Math.sin(time * 1.6 + o.i) * 0.03 * w; }
      if (o.kind === 'blink') { c.copy(o.beat ? TONE.blue : TONE.pink); if (!o.on) { w = 0.96; c.multiplyScalar(0.12); } } if (o.kind === 'bounce') w = 1 + Math.sin(time * 5) * 0.03;
      m.compose(at.set(o.x, y, o.z), turn.setFromAxisAngle(up, spin), big.set(half * w, o.kind === 'blink' && !o.on ? 0.3 : Math.max(0.001, w), half * w)); q.mesh.setMatrixAt(k, m); q.mesh.setColorAt(k, c); }); q.mesh.instanceMatrix.needsUpdate = true; if (q.mesh.instanceColor) q.mesh.instanceColor.needsUpdate = true; }
    for (const f of this.flags) { f.cloth.rotation.y = f.i ? Math.sin(time * 3 + f.i) * 0.3 : 0; f.cloth.rotation.x = f.i ? 0 : Math.sin(time * 2) * 0.06; const past = r?.on === f.n && r.check >= f.i && f.i > 0; f.cloth.scale.setScalar(past ? 1.35 : 1); }
    for (const e of this.ends) { const done = !!r?.best[this.list[e.n].route.id]; e.k += ((done ? 1 : 0) - e.k) * Math.min(1, dt * 4); e.lid.rotation.x = e.k * 1.9; }
    let n = 0; const p = g.player; if (!title && r) this.trail.forEach((t, k) => { const a = this.list[k].slabs[0], run = r.on === k; if (!run && Math.hypot(a.x0 - p.x, a.z0 - p.z) > 34) return; for (let i = run ? r.far * 3 : 0; i < Math.min(t.length, run ? r.far * 3 + 9 : 9) && n < 400; i++) { const v = t[i]; m.makeRotationY(time * 2 + i).setPosition(v.x, v.y + Math.sin(time * 3 - i * 0.7) * 0.08, v.z); this.motes.setMatrixAt(n++, m); } }); this.motes.count = n; this.motes.instanceMatrix.needsUpdate = true;
  }
}
/** Hats for Bit, on the lid of the lantern. */
export const HATTED: Record<string, Box[]> = {
  party: [0, 1, 2, 3].map((i) => b(0.3 - i * 0.07, 0.11, 0.3 - i * 0.07, 0, 0.32 + i * 0.1, 0, i % 2 ? 0xffd34d : 0xff5fb0)).concat(b(0.11, 0.11, 0.11, 0, 0.74, 0, 0xffffff, 0.6)),
  captain: [b(0.4, 0.13, 0.4, 0, 0.33, 0, 0x2b3f78), b(0.46, 0.12, 0.46, 0, 0.42, 0.01, 0xf4f6ff), b(0.36, 0.04, 0.16, 0, 0.28, -0.26, 0x1b1630), b(0.1, 0.1, 0.04, 0, 0.37, -0.22, GOLD, 0.6)],
  flower: [b(0.04, 0.26, 0.04, 0, 0.4, 0, 0x4fae5a), ...ring(6, 0.11, (x, z) => b(0.14, 0.06, 0.14, x, 0.54, z, 0xff8fc0, 0.2)), b(0.11, 0.09, 0.11, 0, 0.56, 0, 0xffd34d, 0.6), b(0.18, 0.04, 0.08, 0.1, 0.36, 0, 0x4fae5a)],
  tophat: [b(0.48, 0.05, 0.48, 0, 0.29, 0, 0x241d44), b(0.31, 0.36, 0.31, 0, 0.48, 0, 0x2e2658), b(0.33, 0.07, 0.33, 0, 0.36, 0, 0xff5fb0, 0.4)],
};
