/**
 * The people and animals of the Hush. People are KayKit characters (CC0) with their own animations; animals and toys are built from parts that are moved here.
 * The files come from Bonkblade through tools/models.py.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SORTS, type Foe, type Kind } from '../sim/foe.ts';
import { skin, type Skin } from './boxes.ts';
/** Clothes are cells of an 8 by 4 palette: which cells to paint, and with what. */
interface Look { file: string; tall: number; /** Hat, cape and what is in the hands; everything else loose is left out. */ wears?: string[]; holds?: { piece: string; hand: 'l' | 'r'; turn?: [number, number, number]; size?: number }[]; paint?: [number, number, number][]; tone?: number; eyes?: number; floats?: boolean; warn: string; act?: string; /** How far into the clip the blow lands. */ at?: number }
const DEAD = 0x7f9aa0, RAG = (c: number, cells: [number, number][]): [number, number, number][] => cells.map(([a, b]) => [a, b, c]);
const PEOPLE: Partial<Record<Kind, Look>> = {
  husk: { file: 'skeleton_rogue', tall: 0.88, wears: ['Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'], holds: [{ piece: 'ballesta2', hand: 'r', turn: [0, Math.PI / 2, 0] }], tone: 0xe8ddd4, warn: '1H_Ranged_Aiming', act: '1H_Ranged_Shoot' },
  brute: { file: 'skeleton_warrior', tall: 1.22, wears: ['Skeleton_Warrior_Helmet'], holds: [{ piece: 'hacha_esq', hand: 'r', size: 1.15 }], tone: 0xe0c8c0, warn: '2H_Melee_Attack_Chop', at: 0.42 },
  seer: { file: 'skeleton_mage', tall: 0.9, wears: ['Skeleton_Mage_Hat'], holds: [{ piece: 'baston', hand: 'r' }], tone: 0xd8c4f0, floats: true, warn: 'Spellcast_Raise', act: 'Spellcast_Shoot', at: 0.5 },
  dummy: { file: 'skeleton_minion', tall: 0.85, warn: 'Idle_Combat' },
  corsair: { file: 'rogue', tall: 0.88, wears: ['Rogue_Cape', '2H_Crossbow'], paint: [...RAG(0x1f4a5a, [[1, 0], [1, 1], [2, 5], [1, 2]]), [0, 0, DEAD], [0, 1, 0x23303a]], eyes: 0x5ff0ff, warn: '1H_Ranged_Aiming', act: '1H_Ranged_Shoot' },
  drowned: { file: 'barbarian', tall: 1.14, wears: ['Barbarian_Hat', 'Barbarian_Cape', '2H_Axe'], paint: [...RAG(0x24506a, [[1, 0], [1, 1], [2, 3], [1, 2]]), [0, 0, 0x6f9298], [0, 1, 0x1d2c30]], eyes: 0x5ff0ff, warn: '2H_Melee_Attack_Chop', at: 0.44 },
  chime: { file: 'mage', tall: 0.86, wears: ['Mage_Hat', 'Mage_Cape', 'Spellbook_open'], paint: [...RAG(0x3f7f9c, [[1, 0], [1, 1], [2, 3], [1, 2]]), [0, 0, 0x9fc4c8], [0, 1, 0xd8f4ff]], eyes: 0x8ff0ff, floats: true, warn: 'Spellcast_Raise' },
  warden: { file: 'knight', tall: 1.12, wears: ['Knight_Helmet', 'Knight_Cape', '1H_Sword', 'Rectangle_Shield'], paint: [...RAG(0x7a3f2c, [[0, 3], [0, 7], [1, 0]]), [0, 0, 0x6f8a5a], [1, 2, 0x4f7a3a]], tone: 0xe8c8a8, eyes: 0xc8ff5a, warn: '1H_Melee_Attack_Slice_Diagonal', at: 0.35 },
};
type Joint = [string, string, number, number, number, string?];
/** name, mesh, place, and what it hangs from. */
const BEASTS: Partial<Record<Kind, { file: string; size: number; tone?: number; parts: Joint[] }>> = {
  nib: { file: 'night', size: 0.74, parts: [['body', 'sb_cuerpo', 0, 0.82, 0], ['head', 'sb_cabeza', 0, 1.02, 0.62], ['fr', 'sb_mano', -0.22, 0.72, 0.42], ['fl', 'sb_mano', 0.22, 0.72, 0.42], ['br', 'sb_pata', -0.22, 0.72, -0.5], ['bl', 'sb_pata', 0.22, 0.72, -0.5], ['tail', 'sb_cola', 0, 0.95, -0.62]] },
  rimewing: { file: 'mine', size: 0.95, tone: 0xa8d8ff, parts: [['body', 'mu_cuerpo', 0, 0.45, 0], ['wl', 'mu_ala', 0.25, 0.15, -0.1, 'body'], ['wr', 'mu_ala', -0.25, 0.15, -0.1, 'body']] },
  skimmer: { file: 'mine', size: 0.82, tone: 0xb8e8ff, parts: [['body', 'cg_cuerpo', 0, 0.42, 0], ['legs', 'cg_patas', 0, 0.42, 0], ['ar', 'cg_pinza', -0.72, 0.55, 0.45], ['al', 'cg_pinza', 0.72, 0.55, 0.45]] },
  trooper: { file: 'toys', size: 0.94, tone: 0xe8f0d0, parts: [['body', 'so_cuerpo', 0, 0.62, 0], ['head', 'so_cabeza', 0, 1.58, 0], ['ar', 'so_brazo', -0.5, 1.45, 0], ['al', 'so_brazo', 0.5, 1.45, 0], ['lr', 'so_pierna', -0.2, 0.62, 0], ['ll', 'so_pierna', 0.2, 0.62, 0], ['gun', 'so_rifle', 0.05, -0.55, 0.12, 'ar']] },
  digger: { file: 'mine', size: 0.86, parts: [['body', 'tp_cuerpo', 0, 0.45, 0], ['head', 'tp_cabeza', 0, 1.3, 0], ['ar', 'tp_pico', -0.52, 1.22, 0], ['al', 'tp_brazo', 0.52, 1.22, 0], ['lr', 'tp_pierna', -0.24, 0.52, 0], ['ll', 'tp_pierna', 0.24, 0.52, 0]] },
  sapper: { file: 'mine', size: 0.9, tone: 0xffe0c0, parts: [['body', 'tp_cuerpo', 0, 0.45, 0], ['head', 'dn_cabeza', 0, 1.3, 0], ['ar', 'tp_brazo', -0.52, 1.22, 0], ['al', 'tp_brazo', 0.52, 1.22, 0], ['lr', 'tp_pierna', -0.24, 0.52, 0], ['ll', 'tp_pierna', 0.24, 0.52, 0], ['tnt', 'dn_tnt', 0, -0.75, 0.15, 'ar']] },
  collector: { file: 'sea', size: 0.95, tone: 0xd8d0ff, parts: [['body', 'bz_cuerpo', 0, 0.55, 0], ['head', 'bz_cabeza', 0, 1.4, 0], ['ar', 'bz_brazo', -0.55, 1.28, 0], ['al', 'bz_brazo', 0.55, 1.28, 0], ['lr', 'bz_pierna', -0.24, 0.55, 0], ['ll', 'bz_pierna', 0.24, 0.55, 0], ['gun', 'bz_arpon', 0.05, -0.7, 0.12, 'ar']] },
  skitter: { file: 'mine', size: 0.62, tone: 0xe0d8ff, parts: [['body', 'ar_cuerpo_a', 0, 0.95, -0.2], ['head', 'ar_cabeza', 0, 0, 0.62, 'body'], ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i): Joint => [`p${s < 0 ? i : i + 4}`, 'ar_pata', 0.42 * s, 0.05, 0.42 - 0.28 * i, 'body']))] },
  borer: { file: 'mine', size: 0.8, tone: 0xf0e8ff, parts: [['body', 'dr2_cuerpo', 0, 1, 0], ['head', 'dr2_cabeza', 0, 1.05, 0.12, 'body'], ['lr', 'dr2_pierna', -0.62, 0.85, 0], ['ll', 'dr2_pierna', 0.62, 0.85, 0], ['ar', 'dr2_hombro', -0.98, 0.62, 0.1, 'body'], ['drill', 'dr2_broca', 0, -0.35, 0.72, 'ar'], ['al', 'dr2_garra', 0.98, 0.62, 0.1, 'body']] },
  lull: { file: 'sea', size: 0.95, parts: [['body', 'md_campana', 0, 0.75, 0], ['tail', 'md_hilos', 0, 0.1, 0, 'body']] },
  hopper: { file: 'toys', size: 0.95, tone: 0xa8c890, parts: [['body', 'ga_cuerpo', 0, 0.1, 0], ['wl', 'ga_ala', 0.28, 0.45, -0.25, 'body'], ['wr', 'ga_ala', -0.28, 0.45, -0.25, 'body']] },
};
export const played = (k: Kind) => !!PEOPLE[k] || !!BEASTS[k];
const FILES = [...new Set([...Object.values(PEOPLE).map((q) => q.file), ...Object.values(BEASTS).map((q) => q.file), 'skeleton_minion', 'arms'])], scenes = new Map<string, THREE.Group>(), clips = new Map<string, THREE.AnimationClip>(), pieces = new Map<string, THREE.BufferGeometry>(), ready = new Map<Kind, { root: THREE.Object3D; map: THREE.Texture | null }>();
/** Brings every model once, before the title. */
export async function loadCast() { const l = new GLTFLoader(); await Promise.all(FILES.map(async (f) => { const g = await l.loadAsync(`./models/${f}.glb`); scenes.set(f, g.scene); for (const c of g.animations) clips.set(c.name, c); })); }
/** Adds a colour and a glow to each corner of a mesh, so that several can become one. */
function plain(m: THREE.Mesh, glow: number, tone: number, keepColour = false) { const g = m.geometry.clone(), n = g.getAttribute('position').count, c = new THREE.Color(tone), old = keepColour ? g.getAttribute('color') : null, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r * (old ? old.getX(i) : 1); col[i * 3 + 1] = c.g * (old ? old.getY(i) : 1); col[i * 3 + 2] = c.b * (old ? old.getZ(i) : 1); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1)); return g; }
/** One piece made of parts: a node with a mesh for each material becomes a single mesh. */
function piece(file: string, name: string, tone = 0xffffff) {
  const key = file + name + tone, had = pieces.get(key); if (had) return had; const root = scenes.get(file)!.getObjectByName(name)!, list: THREE.BufferGeometry[] = []; root.updateMatrixWorld(true);
  root.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const shines = (o.material as THREE.Material).name === 'glow', g = plain(o, shines ? 0.9 : 0, shines ? 0xffffff : tone, true); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'glow'].includes(k)) g.deleteAttribute(k); if (o !== root) g.applyMatrix4(o.matrix); list.push(g); });
  const g = mergeGeometries(list)!; pieces.set(key, g); return g;
}
function paint(map: THREE.Texture, cells: [number, number, number][]) {
  const im = map.image as CanvasImageSource & { width: number; height: number }, c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, 256, 128);
  for (const [row, col, tone] of cells) for (let y = 0; y < 32; y++) { const k = y / 32, q = new THREE.Color(tone); q.lerp(new THREE.Color(0xffffff), 0.22 * (1 - k)).multiplyScalar(1 - 0.42 * k); x.fillStyle = `#${q.getHexString()}`; x.fillRect(col * 32, row * 32 + y, 32, 1); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
/** Builds one character of a kind: body in one mesh, loose clothes and weapon in a few more. */
function build(kind: Kind, k: Look) {
  const had = ready.get(kind); if (had) return had; const root = clone(scenes.get(k.file)!), body: THREE.SkinnedMesh[] = [], loose: THREE.Mesh[] = []; let map: THREE.Texture | null = null;
  root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) body.push(o); else if (o instanceof THREE.Mesh) loose.push(o); }); for (const m of [...body, ...loose]) map ??= (m.material as THREE.MeshStandardMaterial).map;
  const tone = k.tone ?? 0xffffff, first = body[0], one = new THREE.SkinnedMesh(mergeGeometries(body.map((m) => { const e = m.name.endsWith('Eyes'), g = plain(m, e ? 1 : 0, e ? k.eyes ?? 0xff6a5a : tone); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'color', 'glow'].includes(a)) g.deleteAttribute(a); return g; }))!, first.material); one.name = 'body'; first.parent!.add(one); one.bind(first.skeleton, first.bindMatrix); for (const m of body) m.removeFromParent();
  for (const m of loose) if (k.wears?.includes(m.name)) m.geometry = plain(m, 0, tone); else m.removeFromParent();
  for (const h of k.holds ?? []) { const slot = root.getObjectByName(`handslot${h.hand}`)!, m = new THREE.Mesh(piece('arms', h.piece)); m.name = 'held'; m.rotation.set(...(h.turn ?? [0, 0, 0])); m.scale.setScalar(h.size ?? 1); slot.add(m); }
  if (k.eyes) { const head = root.getObjectByName('head')!; for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(0.085, 10, 8).scale(1, 1.25, 0.6), e = new THREE.Mesh(plain(new THREE.Mesh(g), 1, k.eyes)); e.name = 'eye'; e.position.set(0.19 * s, 0.42, 0.47); head.add(e); } }
  const q = { root, map: map && k.paint ? paint(map, k.paint) : map }; ready.set(kind, q); return q;
}
const ease = (now: number, to: number, dt: number, f = 16) => now + (to - now) * Math.min(1, dt * f);
export class Actor {
  root = new THREE.Group(); private mats: Skin[] = []; private in = new THREE.Group(); private mixer: THREE.AnimationMixer | null = null; private acts = new Map<string, THREE.AnimationAction>(); private now = ''; private j: Record<string, THREE.Object3D> = {}; private kick = 0; private deep = 0; private run = 0; private was = ''; private look: Look | undefined;
  constructor(kind: Kind) {
    this.look = PEOPLE[kind]; this.in.rotation.y = Math.PI; this.root.add(this.in); const plainSkin = skin(); this.mats.push(plainSkin);
    if (this.look) {
      const q = build(kind, this.look), body = clone(q.root), cloth = skin(q.map ?? undefined); this.mats.push(cloth); body.traverse((o) => { if (o instanceof THREE.Mesh) { o.material = o.name === 'held' || o.name === 'eye' ? plainSkin : cloth; o.castShadow = o.name === 'body'; o.receiveShadow = true; o.frustumCulled = false; } }); this.in.scale.setScalar(this.look.tall); this.in.add(body); this.mixer = new THREE.AnimationMixer(body);
      this.play(this.look.floats ? 'Jump_Idle' : 'Spawn_Ground_Skeletons', 0, this.look.floats ? 1 : 3.4);
    } else { const q = BEASTS[kind]!; this.in.scale.setScalar(q.size); for (const [n, m, x, y, z, of] of q.parts) { const o = new THREE.Mesh(piece(q.file, m, q.tone), plainSkin); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); if (n === 'wr') o.scale.x = -1; if (n === 'gun') o.rotation.x = Math.PI / 2; this.j[n] = o; (of ? this.j[of] : this.in).add(o); } plainSkin.side = THREE.DoubleSide; }
  }
  private play(n: string, fade = 0.14, rate = 1, once = false) { if (!this.mixer) return; let a = this.acts.get(n); if (!a) { const c = clips.get(n); if (!c) return; a = this.mixer.clipAction(c); this.acts.set(n, a); } if (this.now === n && !once) { a.timeScale = rate; return; } const old = this.acts.get(this.now); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = rate; a.play(); if (old && old !== a) a.crossFadeFrom(old, fade, false); this.now = n; }
  kicked() { this.kick = 1; if (this.look?.act) { this.now = ''; this.play(this.look.act, 0.04, 2.2, true); } }
  pose(f: Foe, now: number, dt: number, px: number, py: number, pz: number) {
    const s = SORTS[f.kind], r = this.root, still = f.frozen > now, warn = f.mood === 'warn' ? 1 - Math.max(0, f.left) / s.warn : 0; r.position.set(f.x, f.y, f.z); r.rotation.y = f.yaw; r.scale.setScalar(f.grow); this.kick = Math.max(0, this.kick - dt * 5);
    const ice = still ? 0.85 : f.slow > now ? 0.4 : now - f.sung < 0.3 ? 0.55 : 0, flash = Math.max(0, 1 - (now - f.hurtAt) * 9) * 0.7; for (const m of this.mats) { m.flash.value = flash; m.lamp.value = 1 + warn * (1 + Math.sin(now * 34)); m.tint.value.set(0.62, 1.15, 1.35, ease(m.tint.value.w, ice, dt, 14)); } if (still) return;
    this.deep = ease(this.deep, f.under ? 1.9 : 0, dt, f.under ? 7 : 16); this.in.position.y = -this.deep; if (this.look) this.person(f, dt, s.warn, Math.atan2(py - f.y - f.h * 0.8, Math.hypot(px - f.x, pz - f.z))); else this.animal(f, now, dt, warn);
  }
  private person(f: Foe, dt: number, warn: number, up: number) {
    const k = this.look!, sp = Math.hypot(f.vx, f.vz), chop = k.at !== undefined, clip = clips.get(k.warn)!; this.run = ease(this.run, sp, dt, 10);
    if (f.mood !== this.was) { if (f.mood === 'warn') this.play(k.warn, 0.12, chop ? clip.duration * k.at! / warn : 1, chop); if (f.mood === 'act' && chop) { const a = this.acts.get(k.warn); if (a) a.timeScale = 1.5; } this.was = f.mood; }
    if (f.mood === 'move' && this.kick <= 0.2) { const busy = chop && this.now === k.warn && (this.acts.get(k.warn)?.time ?? 9) < clip.duration * 0.85; if (!busy) { if (k.floats) this.play('Jump_Idle', 0.25); else if (this.run > 2.2) this.play('Running_A', 0.16, 0.55 + this.run * 0.13); else if (this.run > 0.5) this.play('Walking_A', 0.16, 0.6 + this.run * 0.35); else this.play('Idle_Combat', 0.2); } }
    if (k.floats) { this.in.position.y += Math.sin(f.stride * 0.3 + f.id) * 0.08; this.in.rotation.x = Math.min(0.3, sp * 0.05); } this.mixer!.update(dt); const head = this.in.getObjectByName('head'); if (head && f.mood !== 'rise') head.rotation.x -= Math.max(-0.45, Math.min(0.45, up)) * 0.8;
  }
  private animal(f: Foe, now: number, dt: number, warn: number) {
    const j = this.j, act = f.mood === 'act', sp = Math.hypot(f.vx, f.vz), go = Math.min(1, sp / 2.5), t = f.stride * 2.6, step = Math.sin(t) * go, to = (o: THREE.Object3D, x: number, y = 0, z = 0) => o.rotation.set(ease(o.rotation.x, x, dt), y, ease(o.rotation.z, z, dt)), rise = f.mood === 'rise' ? Math.min(1, 1 - f.left / 0.9) : 1; this.in.scale.y = this.in.scale.x * Math.max(0.05, rise);
    if (f.kind === 'nib') { const g = f.stride * 3.1 + f.id, a = Math.sin(g) * 1.05 * go, c = Math.sin(g + 2.2) * 1.05 * go, leap = act && !f.ground; to(j.fr, leap ? -1.35 : warn ? -0.75 : a); to(j.fl, leap ? -1.35 : warn ? -0.75 : a + 0.35 * go); to(j.br, leap ? 1.15 : warn ? 0.35 : c); to(j.bl, leap ? 1.15 : warn ? 0.35 : c - 0.35 * go); this.in.position.y += Math.max(0, Math.sin(g + 0.9)) * 0.18 * go - warn * 0.1; this.in.rotation.x = ease(this.in.rotation.x, leap ? -0.25 : warn ? 0.2 : Math.sin(g + 1.2) * 0.13 * go, dt); to(j.head, leap ? -0.3 : -0.1 - Math.sin(g) * 0.1 * go); j.tail.rotation.set(-0.5 * go, Math.sin(now * (warn ? 18 : 7)) * 0.35, 0); return; }
    if (f.kind === 'rimewing') { const b = Math.sin(now * (act ? 4 : 14) + f.id) * (act ? 0.15 : 0.75); j.wl.rotation.z = b + 0.15; j.wr.rotation.z = -b - 0.15; to(j.body, act ? 0.75 : warn ? -0.45 : 0.15); return; }
    if (f.kind === 'hopper') { const air = act && !f.ground, b = air ? Math.sin(now * 16) * 0.5 + 0.4 : -0.55 + warn * 0.9 + Math.sin(now * 2 + f.id) * 0.06; j.wl.rotation.z = b; j.wr.rotation.z = -b; to(j.body, air ? 0.35 : warn * -0.3); this.in.position.y += Math.abs(Math.sin(f.stride * 1.8)) * 0.3 * go * (air ? 0 : 1); return; }
    if (f.kind === 'skitter') { const leap = act && !f.ground; j.body.position.y = 0.95 - warn * 0.35 + Math.abs(Math.sin(t * 2)) * 0.06 * go; j.body.rotation.x = ease(j.body.rotation.x, leap ? -0.35 : warn * 0.3, dt); for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, n = i % 4, w = Math.sin(t * 2.4 + n * 2.1 + (s > 0 ? Math.PI : 0)); j[`p${i}`].rotation.set(0, (-0.75 + 0.5 * n) * s + (s < 0 ? Math.PI : 0) + w * 0.35 * go, (leap ? 0.5 : Math.max(0, w) * 0.4 * go + warn * 0.25)); } return; }
    if (f.kind === 'lull') { const beat = Math.sin(now * (warn ? 11 : 3.2) + f.id); j.body.scale.set(1 + beat * 0.07, 1 - beat * 0.1 + this.kick * 0.2, 1 + beat * 0.07); to(j.body, sp * 0.05, Math.sin(now * 0.8 + f.id) * 0.4); j.tail.rotation.set(Math.sin(now * 2.2) * 0.12, now * 0.4, Math.cos(now * 1.9) * 0.12); return; }
    if (f.kind === 'borer') { to(j.lr, step * 0.8); to(j.ll, -step * 0.8); j.body.position.y = 1 + Math.abs(Math.cos(t)) * 0.06 * go - (act ? 0.25 : 0); to(j.body, act ? 0.5 : warn * -0.25, 0, step * 0.05); to(j.ar, warn ? -1.5 * warn : act ? 0.7 : 0.1 - step * 0.3); to(j.al, warn ? 0.5 : step * 0.4); j.drill.rotation.z = now * (warn || act ? 26 : 5); return; }
    if (f.kind === 'skimmer') { this.in.rotation.y = Math.PI; this.in.position.y += Math.abs(Math.sin(t * 1.4)) * 0.07 * go; j.legs.rotation.y = Math.sin(act ? now * 40 : t * 1.4) * 0.2 * Math.max(go, act ? 1 : 0); this.in.rotation.z = warn ? Math.sin(now * 34) * 0.06 : 0; const o = warn ? -1 : act ? 0.4 : 0.1 * Math.sin(now * 3); to(j.ar, o); j.ar.rotation.y = 0.5; to(j.al, o); j.al.rotation.y = -0.5; return; }
    const tin = f.kind === 'trooper' || f.kind === 'collector'; to(j.lr, step * 0.9); to(j.ll, -step * 0.9); j.body.position.y = (f.kind === 'trooper' ? 0.62 : tin ? 0.55 : 0.45) + Math.abs(Math.cos(t)) * 0.06 * go; this.in.rotation.z = tin ? 0 : step * 0.14; to(j.head, warn * -0.15, Math.sin(now * 1.3 + f.id) * 0.15, tin ? 0 : 0.1 * Math.sin(now * 2.1));
    if (tin) { const aim = warn || act ? 1 : 0; to(j.ar, aim ? -1.45 - this.kick * 0.2 : -0.75); to(j.al, aim ? -1.2 : step * 0.7); return; } const up = warn ? -2.7 : act ? -0.7 : -0.5; to(j.ar, up - step * 0.6, 0, warn ? -0.5 : -0.18); to(j.al, (f.kind === 'digger' ? up : -0.5) + step * 0.6, 0, warn ? 0.5 : 0.18); if (j.tnt) j.tnt.visible = !act && f.rest < 1.6;
  }
  gone() { this.mixer?.stopAllAction(); this.in.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); }); for (const m of this.mats) m.dispose(); }
}
