/** The Hush, built from grey boxes with one live colour. Joints are moved by hand here; there are no recorded animations. */
import * as THREE from 'three';
import type { Foe, Kind } from '../sim/foe.ts';
import { SORTS } from '../sim/foe.ts';
import { box as b, sculpt, skin, type Box, type Skin } from './boxes.ts';
const A = 0x8b8fa3, B = 0x5c6076, D = 0x34364a, L = 0xc3c6d4, RED = 0xff1030, VIO = 0xd45bff;
type Rig = Record<string, { at: [number, number, number]; boxes: Box[]; of?: string }>;
const mirror = (list: Box[]) => list.map((q) => ({ ...q, p: [-q.p[0], q.p[1], q.p[2]] as Box['p'] }));
const leg = [b(0.2, 0.36, 0.22, 0, -0.18, 0, B), b(0.22, 0.34, 0.24, 0, -0.52, 0, D), b(0.23, 0.12, 0.34, 0, -0.72, -0.04, A)];
const shoulder = [b(0.26, 0.22, 0.3, 0.05, 0.02, 0, L), b(0.17, 0.34, 0.18, 0.03, -0.24, 0, B)], fore = [b(0.18, 0.32, 0.19, 0, -0.14, 0, A), b(0.14, 0.1, 0.15, 0, -0.33, 0, D)];
const RIGS: Record<Exclude<Kind, 'dummy'>, Rig> = {
  husk: {
    body: { at: [0, 0.8, 0], boxes: [b(0.44, 0.2, 0.28, 0, 0.08, 0, D), b(0.58, 0.42, 0.36, 0, 0.38, 0, A), b(0.4, 0.14, 0.05, 0, 0.42, -0.19, L), b(0.12, 0.12, 0.04, 0, 0.42, -0.21, RED, 1), b(0.36, 0.34, 0.16, 0, 0.4, 0.25, B), b(0.08, 0.2, 0.05, 0.1, 0.42, 0.34, RED, 0.7)] },
    head: { at: [0, 0.62, 0], of: 'body', boxes: [b(0.36, 0.34, 0.36, 0, 0.2, 0, L), b(0.38, 0.1, 0.38, 0, 0.36, 0, B), b(0.3, 0.08, 0.03, 0, 0.2, -0.185, RED, 1), b(0.06, 0.18, 0.06, 0.16, 0.44, 0.08, D), b(0.2, 0.06, 0.05, 0, 0.07, -0.18, D)] },
    armR: { at: [0.33, 0.5, 0], of: 'body', boxes: shoulder }, foreR: { at: [0.03, -0.38, 0], of: 'armR', boxes: [...fore, b(0.12, 0.14, 0.52, 0, -0.36, -0.2, D), b(0.08, 0.08, 0.2, 0, -0.36, -0.54, B), b(0.09, 0.05, 0.04, 0, -0.36, -0.65, RED, 1), b(0.13, 0.04, 0.24, 0, -0.32, -0.2, RED, 0.6)] },
    armL: { at: [-0.33, 0.5, 0], of: 'body', boxes: mirror(shoulder) }, foreL: { at: [-0.03, -0.38, 0], of: 'armL', boxes: fore }, legR: { at: [0.15, 0.8, 0], boxes: leg }, legL: { at: [-0.15, 0.8, 0], boxes: leg },
  },
  nib: { body: { at: [0, 0.16, 0], boxes: [b(0.62, 0.3, 0.6, 0, 0.12, 0, B), ...[-0.2, -0.07, 0.07, 0.2].map((x) => b(0.07, 0.1, 0.06, x, 0.3, -0.28, L))] }, jaw: { at: [0, 0.3, 0.28], of: 'body', boxes: [b(0.64, 0.28, 0.6, 0, 0.12, -0.28, A), b(0.14, 0.12, 0.04, -0.15, 0.16, -0.59, RED, 1), b(0.14, 0.12, 0.04, 0.15, 0.16, -0.59, RED, 1), ...[-0.14, 0, 0.14].map((x) => b(0.07, 0.1, 0.06, x, -0.06, -0.55, L)), b(0.12, 0.1, 0.12, -0.2, 0.3, -0.1, D), b(0.12, 0.1, 0.12, 0.2, 0.3, -0.1, D)] }, legR: { at: [0.2, 0.18, 0], boxes: [b(0.14, 0.18, 0.18, 0, -0.09, 0, D)] }, legL: { at: [-0.2, 0.18, 0], boxes: [b(0.14, 0.18, 0.18, 0, -0.09, 0, D)] } },
  brute: {
    body: { at: [0, 0.95, 0], boxes: [b(0.8, 0.3, 0.6, 0, 0.12, 0, D), b(1.35, 0.85, 0.85, 0, 0.65, 0, A), b(1.1, 0.25, 0.7, 0, 1.12, 0.06, B), b(0.36, 0.36, 0.06, 0, 0.62, -0.43, RED, 0.9), b(0.5, 0.1, 0.05, 0, 0.92, -0.44, L), b(0.3, 0.5, 0.24, -0.35, 1.3, 0.3, D), b(0.3, 0.36, 0.24, 0.35, 1.24, 0.3, D)] },
    head: { at: [0, 1.12, -0.32], of: 'body', boxes: [b(0.42, 0.34, 0.4, 0, 0.12, -0.05, L), b(0.32, 0.07, 0.03, 0, 0.14, -0.26, RED, 1), b(0.46, 0.1, 0.44, 0, 0.3, -0.05, D)] },
    armR: { at: [0.85, 1, 0], of: 'body', boxes: [b(0.5, 0.48, 0.55, 0.05, 0, 0, L), b(0.32, 0.5, 0.34, 0.08, -0.45, 0, B)] }, foreR: { at: [0.08, -0.65, 0], of: 'armR', boxes: [b(0.46, 0.6, 0.48, 0, -0.25, 0, A), b(0.52, 0.28, 0.54, 0, -0.62, 0, D), b(0.48, 0.08, 0.5, 0, -0.1, 0, RED, 0.5)] },
    armL: { at: [-0.85, 1, 0], of: 'body', boxes: [b(0.5, 0.48, 0.55, -0.05, 0, 0, L), b(0.32, 0.5, 0.34, -0.08, -0.45, 0, B)] }, foreL: { at: [-0.08, -0.65, 0], of: 'armL', boxes: [b(0.46, 0.6, 0.48, 0, -0.25, 0, A), b(0.52, 0.28, 0.54, 0, -0.62, 0, D), b(0.48, 0.08, 0.5, 0, -0.1, 0, RED, 0.5)] },
    legR: { at: [0.3, 0.98, 0], boxes: [b(0.36, 0.5, 0.4, 0, -0.25, 0, B), b(0.44, 0.44, 0.52, 0, -0.74, -0.02, D)] }, legL: { at: [-0.3, 0.98, 0], boxes: [b(0.36, 0.5, 0.4, 0, -0.25, 0, B), b(0.44, 0.44, 0.52, 0, -0.74, -0.02, D)] },
  },
  seer: { body: { at: [0, 0.5, 0], boxes: [b(0.62, 0.62, 0.5, 0, 0, 0.05, A), b(0.46, 0.46, 0.1, 0, 0, -0.23, D), b(0.26, 0.26, 0.1, 0, 0, -0.27, VIO, 1), b(0.1, 0.1, 0.06, 0, 0, -0.32, 0xffffff, 1), b(0.7, 0.12, 0.3, 0, 0.32, 0.08, L), b(0.2, 0.2, 0.2, 0, -0.38, 0.05, D)] }, ring: { at: [0, 0, 0.05], of: 'body', boxes: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => b(0.24, 0.12, 0.12, Math.cos(i * Math.PI / 4) * 0.72, 0, Math.sin(i * Math.PI / 4) * 0.72, i % 2 ? VIO : B, i % 2 ? 0.7 : 0, [0, -i * Math.PI / 4 + Math.PI / 2, 0])) } },
  mortar: {
    body: { at: [0, 2, 0], boxes: [b(1.9, 0.7, 1.4, 0, 0.2, 0, D), b(3.1, 1.7, 2, 0, 1.4, 0, 0xcdb58a), b(2.7, 0.5, 1.8, 0, 2.4, 0.05, 0xa8926e), b(3.14, 0.24, 2.04, 0, 0.95, 0, 0x6c8f4f), b(1.3, 1.3, 0.16, 0, 1.1, -1.02, D), b(0.85, 0.85, 0.24, 0, 1.1, -1.08, RED, 1), b(0.4, 0.4, 0.1, 0, 1.1, -1.24, 0xffd0a0, 1), b(0.6, 1, 0.6, -0.9, 2.9, 0.4, 0x8d8699), b(0.5, 0.7, 0.5, 0.95, 2.8, 0.4, 0x8d8699), b(0.9, 0.16, 0.9, 0.9, 3.2, 0.4, 0x74c94f), b(0.14, 0.4, 0.14, 0.9, 3.45, 0.4, 0x6d4a33), b(0.5, 0.4, 0.5, 0.9, 3.8, 0.4, 0xff8fc0)] },
    head: { at: [0, 2.6, -0.5], of: 'body', boxes: [b(1.2, 0.9, 1.1, 0, 0.42, -0.1, 0xdcc79c), b(1.3, 0.24, 1.2, 0, 0.94, -0.1, 0x6c8f4f), b(0.9, 0.2, 0.08, 0, 0.45, -0.68, RED, 1), b(0.8, 0.12, 0.1, 0, 0.12, -0.66, D)] },
    armR: { at: [2, 2, 0], of: 'body', boxes: [b(1.1, 1.1, 1.2, 0.1, 0, 0, 0xcdb58a), b(0.7, 1.1, 0.8, 0.15, -0.95, 0, 0x8d8699)] }, foreR: { at: [0.15, -1.45, 0], of: 'armR', boxes: [b(1.05, 1.3, 1.1, 0, -0.5, 0, 0xcdb58a), b(1.09, 0.16, 1.14, 0, -0.2, 0, RED, 0.6), b(1.2, 0.6, 1.25, 0, -1.3, 0, D)] },
    armL: { at: [-2, 2, 0], of: 'body', boxes: [b(1.1, 1.1, 1.2, -0.1, 0, 0, 0xcdb58a), b(0.7, 1.1, 0.8, -0.15, -0.95, 0, 0x8d8699)] }, foreL: { at: [-0.15, -1.45, 0], of: 'armL', boxes: [b(1.05, 1.3, 1.1, 0, -0.5, 0, 0xcdb58a), b(1.09, 0.16, 1.14, 0, -0.2, 0, RED, 0.6), b(1.2, 0.6, 1.25, 0, -1.3, 0, D)] },
    legR: { at: [0.7, 2.05, 0], boxes: [b(0.85, 1, 0.95, 0, -0.5, 0, 0x8d8699), b(1.1, 1.05, 1.3, 0, -1.52, -0.05, 0xa8926e)] }, legL: { at: [-0.7, 2.05, 0], boxes: [b(0.85, 1, 0.95, 0, -0.5, 0, 0x8d8699), b(1.1, 1.05, 1.3, 0, -1.52, -0.05, 0xa8926e)] },
  },
};
const cache = new Map<string, THREE.BufferGeometry>();
export class Puppet {
  root = new THREE.Group(); mat: Skin = skin(); j: Record<string, THREE.Mesh> = {}; private warn = 0; private kick = 0; private at: Record<string, [number, number, number]> = {};
  constructor(kind: Kind) { const rig = RIGS[kind === 'dummy' ? 'husk' : kind]; for (const [n, p] of Object.entries(rig)) { const k = kind + n; let g = cache.get(k); if (!g) { g = sculpt(p.boxes, kind === 'mortar' ? 0.22 : kind === 'brute' ? 0.12 : 0.08); cache.set(k, g); } const m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.position.set(...p.at); m.rotation.order = 'YXZ'; this.j[n] = m; this.at[n] = p.at; (p.of ? this.j[p.of] : this.root).add(m); } }
  kicked() { this.kick = 1; }
  pose(f: Foe, now: number, dt: number, px: number, py: number, pz: number) {
    const { root, j } = this, s = SORTS[f.kind], ease = (k: number) => 1 - (1 - k) ** 3; root.position.set(f.x, f.y, f.z); root.rotation.y = f.yaw; this.kick = Math.max(0, this.kick - dt * 6); const w = f.mood === 'warn' ? 1 - Math.max(0, f.left) / s.warn : 0; this.warn += (w - this.warn) * Math.min(1, dt * 16); const flick = 0.5 + 0.5 * Math.sin(now * 34);
    this.mat.flash.value = Math.max(0, 1 - (now - f.hurtAt) * 9) * (f.kind === 'mortar' ? 0.35 : 0.8); this.mat.lamp.value = 0.8 + this.warn * (0.8 + flick * 1.3); const born = f.mood === 'rise' ? ease(Math.min(1, (now - f.born) / (f.kind === 'mortar' ? 2.2 : 0.8))) : 1; root.scale.set(0.35 + 0.65 * born, Math.max(0.02, born), 0.35 + 0.65 * born);
    const sp = Math.hypot(f.vx, f.vz), run = f.ground ? Math.min(1, sp / Math.max(1, s.speed)) : 0.25, t = f.stride * (f.kind === 'mortar' ? 1.1 : f.kind === 'brute' ? 1.9 : 2.7), sw = Math.sin(t) * run, dx = px - f.x, dz = pz - f.z, up = Math.atan2(py - (f.y + f.h * 0.8), Math.hypot(dx, dz)), set = (n: string, x: number, y = 0, z = 0) => j[n]?.rotation.set(x, y, z);
    if (f.kind === 'nib') { const air = !f.ground, hop = Math.abs(Math.sin(f.stride * 3.4)) * run; j.body.position.y = 0.16 + hop * 0.24 - this.warn * 0.06; j.body.scale.set(1 + this.warn * 0.16, 1 - this.warn * 0.25 + hop * 0.12, 1 + this.warn * 0.16); set('body', hop * -0.12); set('jaw', air && f.mood === 'act' ? 0.95 : 0.08 + this.warn * 0.4 + Math.abs(Math.sin(now * 8 + f.id)) * 0.18); set('legR', sw * 1.1); set('legL', -sw * 1.1); return; }
    if (f.kind === 'seer') { set('body', -up - this.warn * 0.2 + this.kick * 0.4, 0, Math.sin(now * 1.7 + f.id) * 0.12); set('ring', 0.3 + Math.sin(now) * 0.2, now * (1.6 + this.warn * 14), 0); j.ring.scale.setScalar(1 - this.warn * 0.28 + this.kick * 0.3); return; }
    set('legR', sw * 0.85); set('legL', -sw * 0.85); j.body.position.y = this.at.body[1] + Math.abs(Math.cos(t)) * run * 0.045 * (f.h / 1.8) - 0.02 + Math.sin(now * 2 + f.id) * 0.008; set('head', Math.max(-0.5, Math.min(0.5, up)) * (f.kind === 'mortar' ? 0.4 : 1), 0, 0);
    if (f.kind === 'husk' || f.kind === 'dummy') { const aim = f.mood === 'warn' || f.mood === 'act' ? 1 : 0.35; set('body', -run * 0.1, sw * 0.1 - 0.18 * aim); set('armR', (1.28 + up) * aim + (1 - aim) * (0.5 - sw * 0.4) + this.kick * 0.3, 0.12); set('foreR', 0.28 * (1 - aim) + 0.25 * aim - 0.05); set('armL', (1.05 + up) * aim + (1 - aim) * (0.4 + sw * 0.5), -0.62 * aim); set('foreL', 0.5); return; }
    if (f.kind === 'brute') { const thr = f.mood === 'act' ? Math.max(0, f.left / 0.5) : 0, lift = this.warn, hurl = f.mood === 'act' ? 1 - thr : 0; set('body', lift * 0.24 - (f.mood === 'act' ? Math.sin(hurl * Math.PI) * 0.45 : 0) - run * 0.08, sw * 0.12); set('armR', lift * 2.9 + (f.mood === 'act' ? 2.9 * (1 - hurl) - 0.2 : sw * -0.5)); set('armL', lift * 2.9 + (f.mood === 'act' ? 2.9 * (1 - hurl) - 0.2 : sw * 0.5)); set('foreR', 0.35 - lift * 0.2); set('foreL', 0.35 - lift * 0.2); return; }
    // Mortar: heavy steps, and a different body for each attack
    const act = f.mood === 'act', plan = f.plan, slam = plan === 'slam', vol = plan === 'volley', gaze = plan === 'gaze', call = plan === 'call', k = this.warn; let ar = 0.1 - sw * 0.4, al = 0.1 + sw * 0.4, tilt = -run * 0.06, spread = 0.08;
    if (slam) { ar = al = act ? (f.vy > 0 ? 2.8 : 0.9) : k * 2.8; tilt = act && f.vy < 0 ? -0.35 : k * 0.15; } if (vol) { const c = act ? (now * 3.2) % 2 : 0; ar = act ? (c < 1 ? 2.8 - c * 2.6 : 2.8 * (c - 1)) : k * 2.6; al = act ? (c < 1 ? 2.8 * c : 2.8 - (c - 1) * 2.6) : k * 1.6; } if (gaze) { tilt = act ? -0.14 : k * 0.2; spread = 0.5 * (act ? 1 : k); ar = al = -0.3 * (act ? 1 : k); } if (call) { ar = al = act ? 2.6 : k * 2.6; spread = 0.7; tilt = 0.18; }
    set('body', tilt, sw * 0.06); set('armR', ar, 0, spread); set('armL', al, 0, -spread); set('foreR', 0.3); set('foreL', 0.3); if (gaze && act) set('head', f.pitch);
  }
  gone() { this.mat.dispose(); }
}
export class Foes {
  group = new THREE.Group(); private all = new Map<number, Puppet>(); private beam: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private rings: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  constructor() { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(RED).multiplyScalar(3) }); this.beam = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), m); this.beam.visible = false; this.group.add(this.beam); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa04a).multiplyScalar(1.8), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); r.visible = false; this.rings.push(r); this.group.add(r); } }
  get(id: number) { return this.all.get(id); }
  update(list: Foe[], quakes: { x: number; y: number; z: number; r: number; most: number }[], now: number, dt: number, p: { x: number; y: number; z: number }) {
    const seen = new Set<number>(); this.beam.visible = false;
    for (const f of list) { seen.add(f.id); let q = this.all.get(f.id); if (!q) { q = new Puppet(f.kind); this.all.set(f.id, q); this.group.add(q.root); } q.pose(f, now, dt, p.x, p.y + 1.1, p.z); if (f.beam) { this.beam.visible = true; const from = new THREE.Vector3(f.x - Math.sin(f.yaw) * 1.3, f.y + 5, f.z - Math.cos(f.yaw) * 1.3), to = new THREE.Vector3(f.beam.x, f.beam.y, f.beam.z); this.beam.position.copy(from); this.beam.lookAt(to); const w = 0.28 + Math.sin(now * 50) * 0.06; this.beam.scale.set(w, w, Math.max(0.5, from.distanceTo(to) - 1.2)); } }
    for (const [id, q] of this.all) if (!seen.has(id)) { this.group.remove(q.root); q.gone(); this.all.delete(id); }
    this.rings.forEach((r, i) => { const q = quakes[i]; r.visible = !!q; if (q) { r.position.set(q.x, q.y + 0.3, q.z); r.scale.set(q.r, 0.7 * (1 - q.r / q.most * 0.5), q.r); r.material.opacity = 0.85 * (1 - q.r / q.most * 0.6); } });
  }
}
