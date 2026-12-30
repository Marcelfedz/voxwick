/** What the Hush sends, and how it thinks. Every attack is announced before it lands. */
import type { Game } from './game.ts';
export type Kind = 'husk' | 'nib' | 'brute' | 'seer' | 'mortar' | 'dummy' | 'skimmer' | 'chime' | 'tidewright' | 'pod' | 'hopper' | 'bulb' | 'gardener' | 'corsair' | 'rimewing' | 'drowned' | 'trooper' | 'digger' | 'sapper' | 'warden' | 'collector' | 'skitter' | 'borer' | 'lull' | 'conductor' | 'knot';
export interface Sort { name: string; hp: number; r: number; h: number; speed: number; /** Seconds of warning before it attacks. */ warn: number; rest: number; dmg: number; near: number; far: number; xp: number; about: string }
export const SORTS: Record<Kind, Sort> = {
  dummy: { name: 'Dummy', hp: 100, r: 0.4, h: 1.8, speed: 0, warn: 1, rest: 1, dmg: 0, near: 0, far: 0, xp: 0, about: '' },
  husk: { name: 'Husk', hp: 52, r: 0.4, h: 1.85, speed: 3.7, warn: 0.55, rest: 1.7, dmg: 7, near: 7, far: 26, xp: 12, about: 'Bones under a hood, with a crossbow' },
  nib: { name: 'Nib', hp: 20, r: 0.42, h: 0.95, speed: 6.6, warn: 0.38, rest: 0.9, dmg: 9, near: 0, far: 2.6, xp: 6, about: 'What is left of the dogs' },
  brute: { name: 'Brute', hp: 210, r: 0.75, h: 2.6, speed: 2.5, warn: 0.8, rest: 2.3, dmg: 24, near: 4, far: 24, xp: 35, about: 'Throws pieces of the island' },
  seer: { name: 'Seer', hp: 46, r: 0.45, h: 1.8, speed: 4.6, warn: 0.7, rest: 2.6, dmg: 13, near: 9, far: 28, xp: 18, about: 'Its spells follow you' },
  mortar: { name: 'Mortar', hp: 3400, r: 1.7, h: 5.6, speed: 3, warn: 0.9, rest: 1.5, dmg: 18, near: 6, far: 60, xp: 400, about: 'He built these islands' },
  skimmer: { name: 'Skimmer', hp: 74, r: 0.55, h: 1.15, speed: 4.4, warn: 0.75, rest: 1.8, dmg: 17, near: 5, far: 22, xp: 16, about: 'Runs in a straight line and cannot stop' },
  chime: { name: 'Chime', hp: 58, r: 0.45, h: 1.75, speed: 3.4, warn: 1, rest: 9, dmg: 0, near: 13, far: 30, xp: 24, about: 'Its song keeps the others whole' },
  tidewright: { name: 'Tidewright', hp: 2900, r: 1.6, h: 5.4, speed: 5.5, warn: 0.85, rest: 1.3, dmg: 17, near: 12, far: 60, xp: 500, about: 'Steers the ice' },
  pod: { name: 'Pod', hp: 82, r: 0.6, h: 1.7, speed: 0, warn: 0.7, rest: 2.4, dmg: 13, near: 0, far: 26, xp: 18, about: 'Rooted, and spits three seeds' },
  hopper: { name: 'Hopper', hp: 92, r: 0.6, h: 1.4, speed: 3.6, warn: 0.6, rest: 1.9, dmg: 15, near: 3, far: 15, xp: 20, about: 'Lands where you are standing' },
  bulb: { name: 'Bulb', hp: 190, r: 0.95, h: 2.3, speed: 0, warn: 1, rest: 9, dmg: 0, near: 0, far: 0, xp: 20, about: 'Keeps the Gardener shut' },
  gardener: { name: 'The Gardener', hp: 2700, r: 2.1, h: 6.6, speed: 0, warn: 0.9, rest: 0.9, dmg: 18, near: 0, far: 60, xp: 700, about: 'A plant that learned to fly a ship' },
  knot: { name: 'Knot', hp: 120, r: 0.85, h: 2.3, speed: 0, warn: 1, rest: 9, dmg: 0, near: 0, far: 0, xp: 12, about: 'Ties a beacon down' },
  // Glasswater
  corsair: { name: 'Corsair', hp: 58, r: 0.4, h: 1.85, speed: 3.4, warn: 1, rest: 2.1, dmg: 17, near: 9, far: 34, xp: 16, about: 'Aims a red line at you, then one fast bolt' },
  rimewing: { name: 'Rimewing', hp: 34, r: 0.5, h: 0.9, speed: 5.6, warn: 0.5, rest: 1.9, dmg: 11, near: 5, far: 24, xp: 11, about: 'Circles overhead and dives' },
  drowned: { name: 'Drowned', hp: 190, r: 0.6, h: 2.4, speed: 3.5, warn: 0.75, rest: 1.9, dmg: 20, near: 2.4, far: 16, xp: 32, about: 'Splits the ground in a line with its axe' },
  // Rustroot
  trooper: { name: 'Trooper', hp: 62, r: 0.42, h: 1.9, speed: 3, warn: 0.7, rest: 2.2, dmg: 7, near: 7, far: 28, xp: 15, about: 'Sweeps you with a fan of shots' },
  digger: { name: 'Digger', hp: 50, r: 0.45, h: 1.45, speed: 3.6, warn: 0.38, rest: 1.2, dmg: 13, near: 0, far: 2.8, xp: 14, about: 'Travels underground and comes up beside you' },
  sapper: { name: 'Sapper', hp: 56, r: 0.45, h: 1.5, speed: 3.2, warn: 0.6, rest: 2.7, dmg: 19, near: 8, far: 26, xp: 17, about: 'Throws dynamite; get out of the circle' },
  warden: { name: 'Warden', hp: 180, r: 0.6, h: 2.35, speed: 3.1, warn: 0.65, rest: 1.8, dmg: 21, near: 1.5, far: 11, xp: 34, about: 'Its shield stops nearly everything from the front' },
  // Neon Hollow
  collector: { name: 'Collector', hp: 64, r: 0.45, h: 1.9, speed: 3.2, warn: 0.8, rest: 2.5, dmg: 11, near: 7, far: 26, xp: 17, about: 'Its harpoon reels you in' },
  skitter: { name: 'Skitter', hp: 34, r: 0.55, h: 1.15, speed: 6.4, warn: 0.42, rest: 1.1, dmg: 11, near: 0, far: 5.2, xp: 9, about: 'Jumps from further than you think' },
  borer: { name: 'Borer', hp: 220, r: 0.75, h: 2.6, speed: 2.9, warn: 0.85, rest: 2.1, dmg: 20, near: 3, far: 15, xp: 38, about: 'Cracks the ground in a cross' },
  lull: { name: 'Lull', hp: 52, r: 0.5, h: 1.5, speed: 3.8, warn: 0.7, rest: 2.8, dmg: 13, near: 6, far: 24, xp: 18, about: 'Drops three charges where you are going' },
  conductor: { name: 'The Conductor', hp: 2800, r: 1.5, h: 6.2, speed: 6, warn: 0.85, rest: 1.2, dmg: 17, near: 9, far: 60, xp: 900, about: 'He holds every train' },
};
export type Mood = 'rise' | 'move' | 'warn' | 'act' | 'fall';
export interface Foe { id: number; kind: Kind; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; h: number; ground: boolean; hp: number; max: number; yaw: number; born: number; hurtAt: number; burn: number; mood: Mood; /** Seconds left in this mood. */ left: number; rest: number; shots: number; side: number; stuck: number; plan: 'volley' | 'slam' | 'gaze' | 'call' | 'spikes' | 'tide' | 'hail' | 'dive' | 'sweep' | 'roots' | 'roll' | 'wave' | 'petals' | 'tickets' | 'trains' | 'ring' | 'clock' | ''; /** Past half of its health a guardian learns something new. */ second: boolean; /** How many times it has repeated what it is doing. */ n: number; /** The Gardener shows its heart. */ open: boolean; /** Out of reach below the ice. */ under: boolean; /** Last time a chime kept it from harm. */ sung: number; phase: number; pitch: number; beam: { x: number; y: number; z: number } | null; stride: number; /** Seconds without seeing Wick or getting any closer. */ lost: number; /** A name of its own, and how much bigger than its kind. */ name: string; grow: number; chill: number; /** Until when it is frozen, slowed or held. */ frozen: number; slow: number; /** Until when it is flying against its will. */ aloft: number }
export const makeFoe = (id: number, kind: Kind, x: number, y: number, z: number, now: number, tough = 1): Foe => { const s = SORTS[kind]; return { id, kind, x, y, z, vx: 0, vy: 0, vz: 0, r: s.r, h: s.h, ground: true, hp: s.hp * tough, max: s.hp * tough, yaw: 0, born: now, hurtAt: -9, burn: 0, mood: 'rise', left: s.hp > 1000 ? 2.4 : 0.9, rest: 0.5 + (id % 5) * 0.3, shots: 0, side: id % 2 ? 1 : -1, stuck: 0, plan: '', phase: 0, pitch: 0, beam: null, stride: 0, lost: 0, under: false, open: false, second: false, n: 0, sung: -9, name: '', grow: 1, chill: 0, frozen: 0, slow: 0, aloft: -9 }; };
/** How far a chime's song reaches. */
export const SONG = 9;
/** The weak spot of each guardian: how far in front, how high, how wide. */
const WEAK: Partial<Record<Kind, [number, number, number]>> = { mortar: [1.5, 3.1, 0.8], tidewright: [1.15, 4.15, 0.85], gardener: [1.5, 4.4, 1.25], conductor: [0.95, 3.55, 1] };
/** Those whose head is a big target. */
export const heart = (f: Foe) => { const [d, h] = WEAK[f.kind] ?? [0, f.h * 0.7]; return { x: f.x - Math.sin(f.yaw) * d, y: f.y + h, z: f.z - Math.cos(f.yaw) * d }; };
/** Where a straight line first touches a foe: how far, and whether it is the weak spot. */
export function strike(f: Foe, x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, grow = 0) {
  if (f.under) return null; const r = f.r + 0.08 + grow; let lo = 0, hi = max;
  for (const [o, d, a, b] of [[x, dx, f.x - r, f.x + r], [y, dy, f.y - grow, f.y + f.h + grow], [z, dz, f.z - r, f.z + r]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; } let p = (a - o) / d, q = (b - o) / d; if (p > q) [p, q] = [q, p]; lo = Math.max(lo, p); hi = Math.min(hi, q); if (lo > hi) return null; }
  const weak = WEAK[f.kind]; if (weak) { const c = heart(f), t = Math.max(0, (c.x - x) * dx + (c.y - y) * dy + (c.z - z) * dz); return { d: lo, head: t < lo + 1.9 && Math.hypot(x + dx * t - c.x, y + dy * t - c.y, z + dz * t - c.z) < weak[2] + grow }; }
  return { d: lo, head: f.kind !== 'nib' && f.kind !== 'seer' && f.kind !== 'rimewing' && f.kind !== 'lull' && f.kind !== 'skitter' && f.kind !== 'knot' && y + dy * Math.min(hi, lo + r) > f.y + f.h * 0.7 };
}
const turn = (f: Foe, to: number, most: number) => { let d = to - f.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; f.yaw += Math.max(-most, Math.min(most, d)); return Math.abs(d); };
const RED = 0xff3b5c, flies = (f: Foe) => f.kind === 'seer' || f.kind === 'chime' || f.kind === 'rimewing' || f.kind === 'lull', leaps = (f: Foe) => f.kind === 'nib' || f.kind === 'skitter' || f.kind === 'digger';

export function think(f: Foe, g: Game, dt: number) {
  const p = g.player, s = SORTS[f.kind], dx = p.x - f.x, dy = p.y + 1.1 - (f.y + f.h * 0.75), dz = p.z - f.z, d = Math.hypot(dx, dz), to = Math.atan2(-dx, -dz), v = g.voxels; if (f.kind === 'dummy') return;
  if (f.aloft > g.time) { f.beam = null; v.move(f, dt, flies(f) ? 0 : 14); if (f.y < g.realm.low + 2) f.hp = 0; return; } // nobody aims while falling upwards
  f.left -= dt; f.rest -= dt; let wx = 0, wz = 0, speed = s.speed;
  if (f.mood === 'rise') { turn(f, to, 9); if (f.kind === 'tidewright' && !f.second) { const y = g.realm.islands[3].y, was = f.y; f.y = y - 7 * Math.max(0, Math.min(1, (f.left - 0.5) / 1.5)); f.vy = 0; if (was < y - 3 && f.y >= y - 3) g.say({ t: 'quake', x: f.x, y, z: f.z, r: 12 }); if (f.left > 0) return; } if (f.left <= 0) f.mood = 'move'; }
  else if (f.kind === 'mortar') { mortar(f, g, dt, d, to); return; } else if (f.kind === 'tidewright') { tidewright(f, g, dt, d, to); return; } else if (f.kind === 'gardener') { gardener(f, g, dt, to); return; } else if (f.kind === 'conductor') { conductor(f, g, dt, d, to); return; } else if (f.kind === 'bulb' || f.kind === 'knot') return;
  else if (f.mood === 'move') {
    turn(f, to, dt * 7); const sees = d < s.far && v.sees(f.x, f.y + f.h * 0.75, f.z, p.x, p.y + 1.1, p.z);
    if (flies(f)) { const want = d < s.near ? -1 : d > s.far * 0.6 ? 1 : 0; wx = dx / d * want - dz / d * f.side * 0.7; wz = dz / d * want + dx / d * f.side * 0.7; const low = Math.max(p.y, v.floor(f.x, f.y, f.z)), high = low + (f.kind === 'rimewing' ? 3.1 : 4.6) + Math.sin(g.time * 1.4 + f.id) * 1.1; f.vy += ((high - f.y) * 2.2 - f.vy) * Math.min(1, dt * 3); }
    else if (sees && d < s.far * 0.75 && d > s.near && Math.abs(dy) < 9 && !leaps(f) && f.kind !== 'warden' && f.kind !== 'drowned' && f.kind !== 'borer') { wx = -dz / d * f.side; wz = dx / d * f.side; speed *= 0.5; if (!v.solid(Math.floor(f.x + wx * 1.2), Math.floor(f.y - 0.5), Math.floor(f.z + wz * 1.2)) || (f.stuck > 0.3)) { f.side *= -1; f.stuck = 0; wx = wz = 0; } }
    else { const w = g.nav.way(f.x, f.y, f.z); if (w) { wx = w.x; wz = w.z; } else if (d > 1.2 && v.solid(Math.floor(f.x + dx / d), Math.floor(f.y - 0.5), Math.floor(f.z + dz / d))) { wx = dx / d; wz = dz / d; } if (!leaps(f) && d < s.near && sees) { wx *= -0.6; wz *= -0.6; if (!v.solid(Math.floor(f.x + wx * 2), Math.floor(f.y - 0.5), Math.floor(f.z + wz * 2))) wx = wz = 0; } }
    if (f.kind === 'pod') wx = wz = 0;
    if (f.kind === 'digger') { if (!f.under && d > 7 && f.ground && f.rest < 0.6) { f.under = true; g.say({ t: 'dig', foe: f }); } if (f.under) { speed *= 2.1; if (d < 2.4 || f.stuck > 0.3) { f.under = false; f.rest = 0; g.say({ t: 'dig', foe: f }); } } }
    if (f.kind === 'chime') { f.rest = 9; return drift(f, g, wx, wz, speed, dt); }
    if ((sees || (f.kind === 'digger' && d < 3)) && !f.under && f.rest <= 0 && (leaps(f) ? d < s.far && Math.abs(dy) < 2.2 : g.mayAttack(f))) { f.mood = 'warn'; f.left = s.warn / g.fierce; g.say({ t: 'warn', foe: f }); }
  } else if (f.mood === 'warn') {
    turn(f, to, dt * (f.kind === 'husk' || f.kind === 'corsair' ? 5 : 3)); if (f.kind === 'corsair') f.beam = f.left > 0.12 ? { x: p.x + p.vx * 0.05, y: p.y + 1, z: p.z + p.vz * 0.05 } : f.beam; if (flies(f)) f.vy *= 0.9;
    if (f.left <= 0) { f.mood = 'act'; f.shots = f.kind === 'husk' ? 3 : f.kind === 'trooper' ? 7 : 1; f.left = leaps(f) ? 0.45 : f.kind === 'rimewing' ? 0.85 : f.kind === 'warden' ? 0.6 : f.kind === 'drowned' || f.kind === 'borer' ? 0.55 : f.kind === 'brute' ? 0.5 : f.kind === 'skimmer' ? 1.15 : 0.1; if (f.kind === 'skimmer') f.pitch = to; if (f.kind === 'hopper') { const t = 0.78, q = Math.min(1, 13 / Math.max(d, 0.1)); f.vx = (p.x + p.vx * 0.25 - f.x) / t * q; f.vz = (p.z + p.vz * 0.25 - f.z) / t * q; f.vy = Math.min(13, (p.y - f.y) / t + 22 * t / 2); f.ground = false; f.left = 1.6; } if (f.kind === 'rimewing' || f.kind === 'warden') { const n = Math.hypot(dx, f.kind === 'warden' ? 0 : dy, dz) || 1, q = f.kind === 'warden' ? 11 : 17; f.vx = dx / n * q; f.vz = dz / n * q; if (f.kind === 'rimewing') f.vy = dy / n * q; f.pitch = to; } if (leaps(f)) { const n = Math.max(d, 0.5); f.vx = dx / n * 10; f.vz = dz / n * 10; f.vy = 4.6; f.ground = false; } }
  } else if (f.mood === 'act') {
    if (f.kind === 'hopper') { v.move(f, dt, 22, false); if (f.ground || f.y < g.realm.low + 2) { if (f.y < g.realm.low + 2) f.hp = 0; g.quake(f.x, f.y, f.z, 4.6 * Math.sqrt(f.grow), s.dmg); f.vx = f.vz = 0; f.mood = 'move'; f.rest = s.rest * (0.8 + g.rand() * 0.5) / g.fierce; } return; }
    if (f.kind === 'pod' && f.shots) { f.shots = 0; for (const a of f.grow > 1 ? [-2, -1, 0, 1, 2] : [-1, 0, 1]) { const n = Math.max(d, 1), side = a * (1.2 + d * 0.09); lob(f, g, p.x + p.vx * 0.5 - dz / n * side, p.y, p.z + p.vz * 0.5 + dx / n * side, 0.28, 1.9, 0, s.dmg, 0xb6f24a); } }
    if (f.kind === 'skimmer') { // the way is chosen when it starts; it only stops against something
      const hx = -Math.sin(f.pitch), hz = -Math.cos(f.pitch), x = f.x, z = f.z; f.yaw = f.pitch; f.vx = hx * 15.5; f.vz = hz * 15.5; if (!v.solid(Math.floor(f.x + hx * 1.6), Math.floor(f.y - 0.5), Math.floor(f.z + hz * 1.6)) && !v.solid(Math.floor(f.x + hx * 1.6), Math.floor(f.y - 1.5), Math.floor(f.z + hz * 1.6))) f.left = 0; else v.move(f, dt, 22);
      const went = Math.hypot(f.x - x, f.z - z); f.stride += went; if (f.shots && Math.hypot(p.x - f.x, p.z - f.z) < f.r + 0.75 && Math.abs(p.y - f.y) < 1.3 * f.grow) { f.shots = 0; g.hurt(s.dmg * g.harsh, f.x, f.z); g.say({ t: 'bite', foe: f }); if (p.dash <= 0) { p.vx += hx * 9; p.vz += hz * 9; p.vy = 5; p.ground = false; } }
      if (went < 15.5 * dt * 0.3 || f.left <= 0) { const crash = went < 15.5 * dt * 0.3; f.vx = f.vz = 0; if (crash) { g.say({ t: 'boom', x: f.x + hx, y: f.y + 0.6, z: f.z + hz, r: 1, colour: 0xeafcff }); if (f.grow > 1) g.crack(v.blast(f.x + hx * 1.5, f.y + 1, f.z + hz * 1.5, 2.2), f.x, f.y + 1, f.z); } f.mood = 'move'; f.rest = (crash ? 2.6 : s.rest) / g.fierce; f.slow = g.time + (crash ? 1.6 : 0.4); } return;
    }
    if (f.kind === 'rimewing' || f.kind === 'warden') { // both go straight for where Wick was; one from above, one behind its shield
      f.yaw = f.pitch; if (f.shots && Math.hypot(p.x - f.x, p.z - f.z) < f.r + 0.8 && Math.abs(p.y + 0.7 - f.y - f.h / 2) < 1.5 * f.grow) { f.shots = 0; g.hurt(s.dmg * g.harsh, f.x, f.z); g.say({ t: 'bite', foe: f }); if (f.kind === 'warden' && p.dash <= 0) { p.vx += f.vx * 0.8; p.vz += f.vz * 0.8; p.vy = 5; p.ground = false; } }
      const vx = f.vx, vz = f.vz; v.move(f, dt, f.kind === 'warden' ? 22 : 0); f.stride += Math.hypot(vx, vz) * dt; if (f.kind === 'warden' && !v.solid(Math.floor(f.x + Math.sign(vx) * 0.9), Math.floor(f.y - 0.5), Math.floor(f.z + Math.sign(vz) * 0.9))) f.left = 0; if (f.y < g.realm.low + 2) f.hp = 0;
      if (f.left <= 0 || Math.hypot(f.vx, f.vz) < Math.hypot(vx, vz) * 0.4) { f.mood = 'move'; f.pitch = 0; f.vx *= 0.2; f.vz *= 0.2; f.vy = 0; f.rest = s.rest * (0.8 + g.rand() * 0.6) / g.fierce; } return;
    }
    if (f.kind === 'corsair' && f.shots) { f.shots = 0; f.beam = null; const n = Math.hypot(dx, dy, dz); aimed(f, g, 'laser', dx + p.vx * n / 62 * 0.5, dy, dz + p.vz * n / 62 * 0.5, 62, s.dmg, 0); }
    if (f.kind === 'trooper' && f.shots && f.left <= 0) { const k = (7 - f.shots - 3) * 0.075 * f.side; if (--f.shots) f.left = 0.085; else { f.left = 0.2; f.side *= -1; } const c = Math.cos(k), n = Math.sin(k); aimed(f, g, 'laser', dx * c - dz * n, dy, dx * n + dz * c, 25, s.dmg, 0.01); }
    if (f.kind === 'sapper' && f.shots) { f.shots = 0; const x = p.x + p.vx * 0.55, z = p.z + p.vz * 0.55, t = Math.max(0.65, Math.hypot(x - f.x, z - f.z) / 17); lob(f, g, x, p.y, z, 0.22, 0, 0, 0, 0xff5a3d); g.mark(x, z, 3.1, t + 0.55, s.dmg, 0xff7a3d); }
    if (f.kind === 'collector' && f.shots) { f.shots = 0; const n = Math.hypot(dx, dy, dz), t = n / 34 * 0.6; aimed(f, g, 'laser', dx + p.vx * t, dy, dz + p.vz * t, 34, s.dmg, 0); const b = g.bolts.at(-1)!; b.pull = { x: f.x, z: f.z }; b.colour = 0xffc25a; b.size = 0.16; }
    if (f.kind === 'lull' && f.shots) { f.shots = 0; const a = g.rand() * 6.28; for (let i = 0; i < 3; i++) g.mark(p.x + p.vx * 0.55 + Math.sin(a + i * 2.09) * 1.25, p.z + p.vz * 0.55 + Math.cos(a + i * 2.09) * 1.25, 1.7, 0.95 + i * 0.12, s.dmg, 0xd08bff); g.say({ t: 'shoot', foe: f }); }
    if (f.kind === 'borer' && f.shots && f.left < 0.4) { f.shots = 0; const a = Math.atan2(dx, dz); for (let q = 0; q < 4; q++) for (let i = 1; i <= (q ? 3 : 6); i++) g.mark(f.x + Math.sin(a + q * Math.PI / 2) * (0.6 + i * 2.1), f.z + Math.cos(a + q * Math.PI / 2) * (0.6 + i * 2.1), 1.3, 0.2 + i * 0.13, s.dmg * 0.8, 0xffc23d, f.y + 2); g.say({ t: 'boom', x: f.x, y: f.y + 0.2, z: f.z, r: 1.3, colour: 0xffc23d }); }
    if (f.kind === 'drowned' && f.shots && f.left < 0.4) { f.shots = 0; const a = Math.atan2(dx, dz); if (d < 3.6 && Math.abs(p.y - f.y) < 2) { g.hurt(s.dmg * g.harsh, f.x, f.z); g.say({ t: 'bite', foe: f }); } for (let i = 1; i <= 6; i++) g.mark(f.x + Math.sin(a) * (1 + i * 2.1), f.z + Math.cos(a) * (1 + i * 2.1), 1.35, 0.2 + i * 0.13, s.dmg * 0.8, 0x8ff0ff, f.y + 2); g.say({ t: 'boom', x: f.x + Math.sin(a) * 1.6, y: f.y + 0.2, z: f.z + Math.cos(a) * 1.6, r: 1.1, colour: 0x8ff0ff }); }
    if (leaps(f)) { if (f.shots && Math.hypot(p.x - f.x, p.z - f.z) < 0.6 + f.r && Math.abs(p.y + 0.6 - f.y) < 1.5 * f.grow) { f.shots = 0; g.hurt(s.dmg * g.harsh, f.x, f.z); g.say({ t: 'bite', foe: f }); } }
    else if (f.shots && f.kind === 'husk' && f.left <= 0) { f.shots--; f.left = f.shots ? 0.13 : 0.25; const n = Math.hypot(dx, dy, dz), t = n / 27 * 0.55, m = 0.045; aimed(f, g, 'laser', dx + p.vx * t, dy, dz + p.vz * t, 27, s.dmg, m); }
    else if (f.shots && flies(f)) { f.shots = 0; aimed(f, g, 'orb', dx, dy, dz, 9.5, s.dmg, 0); }
    else if (f.shots && f.kind === 'brute') { f.shots = 0; if (d < 4.2) { g.quake(f.x, f.y, f.z, 6, s.dmg * 0.8); } else lob(f, g, p.x + p.vx * 0.45, p.y, p.z + p.vz * 0.45, 0.4, 2.3, 1.3, s.dmg); }
    if (f.left <= 0 && (!f.shots || leaps(f))) { f.mood = 'move'; f.rest = s.rest * (0.8 + g.rand() * 0.6) / g.fierce; }
  }
  if (flies(f) ? v.sees(f.x, f.y + 0.7, f.z, p.x, p.y + 1.1, p.z) : g.nav.way(f.x, f.y, f.z) || d < 3) f.lost = 0; else if (f.mood === 'move' && (f.lost += dt) > 7) { f.lost = 0; if (g.astray(f)) return; }
  for (const o of g.foes) if (o !== f) { const ox = f.x - o.x, oz = f.z - o.z, n = Math.hypot(ox, oz), room = f.r + o.r + 0.35; if (n < room && Math.abs(o.y - f.y) < 1.5) { wx += ox / Math.max(n, 0.05) * (1 - n / room) * 1.6; wz += oz / Math.max(n, 0.05) * (1 - n / room) * 1.6; } }
  const grip = Math.min(1, dt * (f.ground || flies(f) ? 9 : 0.6)); if (f.mood === 'move' || f.ground || flies(f)) { f.vx += (wx * speed - f.vx) * grip; f.vz += (wz * speed - f.vz) * grip; }
  const x = f.x, z = f.z, fall = f.vy; v.move(f, dt, flies(f) ? 0 : 22); if (f.mood === 'rise' && f.max > 1000 && fall < -9 && f.ground) g.say({ t: 'quake', x: f.x, y: f.y, z: f.z, r: 16 }); const went = Math.hypot(f.x - x, f.z - z); f.stride += went; f.stuck = Math.hypot(wx, wz) > 0.3 && went < speed * dt * 0.25 ? f.stuck + dt : Math.max(0, f.stuck - dt * 2);
  if (f.stuck > 0.35 && f.ground && s.speed && !flies(f)) { f.vy = 7.6; f.ground = false; f.stuck = -0.4; } if (f.y < g.realm.low + 2) f.hp = 0;
}
/** What floats goes where it wants without attacking. */
function drift(f: Foe, g: Game, wx: number, wz: number, speed: number, dt: number) { f.vx += (wx * speed - f.vx) * Math.min(1, dt * 4); f.vz += (wz * speed - f.vz) * Math.min(1, dt * 4); g.voxels.move(f, dt, 0); f.stride += Math.hypot(f.vx, f.vz) * dt; }
function aimed(f: Foe, g: Game, look: 'laser' | 'orb', dx: number, dy: number, dz: number, speed: number, dmg: number, miss: number) { const n = Math.hypot(dx, dy, dz) || 1, y = f.y + f.h * 0.75, e = () => (g.rand() - 0.5) * 2 * miss; g.bolts.push({ id: g.ids++, mine: false, look, colour: look === 'orb' ? 0xd45bff : RED, x: f.x + dx / n * (f.r + 0.2), y, z: f.z + dz / n * (f.r + 0.2), vx: (dx / n + e()) * speed, vy: (dy / n + e()) * speed, vz: (dz / n + e()) * speed, dmg: dmg * g.harsh * (1 + (f.grow - 1) * 0.4), head: 1, splash: 0, breaks: 0, life: look === 'orb' ? 4.5 : 3, born: g.time, gravity: 0, size: look === 'orb' ? 0.3 : 0.07 }); g.say({ t: 'shoot', foe: f }); }
/** A stone thrown so that it comes down on a spot. */
function lob(f: Foe, g: Game, x: number, y: number, z: number, size: number, splash: number, breaks: number, dmg: number, colour = 0x5e5870) { const sy = f.y + f.h * 0.95, d = Math.hypot(x - f.x, z - f.z), G = 16, t = Math.max(0.65, d / 17); g.bolts.push({ id: g.ids++, mine: false, look: 'rock', colour, x: f.x, y: sy, z: f.z, vx: (x - f.x) / t, vz: (z - f.z) / t, vy: (y - sy) / t + G * t / 2, dmg: dmg * g.harsh, head: 1, splash, breaks, life: 6, born: g.time, gravity: G, size }); g.say({ t: 'shoot', foe: f }); }

/** The golem. Three attacks he takes in turn, and from two thirds of his health he calls for help. */
function mortar(f: Foe, g: Game, dt: number, d: number, to: number) {
  const s = SORTS.mortar, p = g.player, v = g.voxels, home = g.realm.islands[3], k = f.hp / f.max, fast = k < 0.33 ? 1.35 : k < 0.66 ? 1.15 : 1; let wx = 0, wz = 0; f.beam = null;
  if (f.mood === 'move') {
    turn(f, to, dt * 2.2); if (d > 9) { wx = (p.x - f.x) / d; wz = (p.z - f.z) / d; }
    const call = (k < 0.66 && f.phase === 0) || (k < 0.33 && f.phase === 1);
    if (call || (f.rest <= 0 && d < 60)) { f.plan = call ? 'call' : (['volley', 'slam', 'gaze', 'roll'] as const)[f.shots++ % (f.second ? 4 : 3)]; if (call) f.phase++; f.mood = 'warn'; f.left = s.warn / fast; g.say({ t: 'warn', foe: f }); }
  } else if (f.mood === 'warn') {
    turn(f, to, dt * 3); if (f.left <= 0) { f.mood = 'act'; f.left = f.plan === 'volley' ? 1.7 : f.plan === 'gaze' ? 2.6 : f.plan === 'slam' ? 1.05 : f.plan === 'roll' ? 12 : 0.6; f.stuck = 0; f.n = 0;
      if (f.plan === 'slam') { const n = Math.min(d, 13) * 0.8; f.vx = (p.x - f.x) / Math.max(d, 1) * n / 0.95; f.vz = (p.z - f.z) / Math.max(d, 1) * n / 0.95; f.vy = 10.5; f.ground = false; } if (f.plan === 'gaze') f.pitch = Math.atan2(p.y + 0.4 - f.y - 5, Math.max(d, 1)) - 0.25;
      if (f.plan === 'call') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, x = home.x + 0.5 + Math.cos(a) * 12, z = home.z + 0.5 + Math.sin(a) * 10; g.spawn(f.phase === 2 && i % 2 ? 'seer' : 'nib', x, f.phase === 2 && i % 2 ? 24 : Math.max(18, v.floor(x, 30, z)), z); } }
  } else if (f.mood === 'act') {
    if (f.plan === 'volley') { turn(f, to, dt * 3); f.stuck -= dt; if (f.stuck <= 0) { f.stuck = 0.32 / fast; lob(f, g, p.x + p.vx * 0.5 + (g.rand() - 0.5) * 3, p.y, p.z + p.vz * 0.5 + (g.rand() - 0.5) * 3, 0.6, 2.8, 1.4, s.dmg); } }
    if (f.plan === 'gaze') { turn(f, to, dt * 0.36 * fast); f.pitch += Math.max(-0.5 * dt, Math.min(0.5 * dt, Math.atan2(p.y + 0.9 - f.y - 5, Math.max(d, 1)) - f.pitch)); const c = Math.cos(f.pitch), x = -Math.sin(f.yaw) * c, y = Math.sin(f.pitch), z = -Math.cos(f.yaw) * c, ex = f.x + x * 1.6, ey = f.y + 5, ez = f.z + z * 1.6, wall = v.ray(ex, ey, ez, x, y, z, 60), me = strike({ x: p.x, y: p.y, z: p.z, r: p.r, h: p.h } as Foe, ex, ey, ez, x, y, z, wall?.d ?? 60, 0.18), n = me ? me.d : wall?.d ?? 60; f.beam = { x: ex + x * n, y: ey + y * n, z: ez + z * n }; if (me) g.hurt(26 * dt * g.harsh, f.x, f.z); else if (wall) { f.stuck += dt; if (f.stuck > 0.12) { f.stuck = 0; g.crack(v.blast(f.beam.x, f.beam.y, f.beam.z, 0.9), f.beam.x, f.beam.y, f.beam.z); } } }
    if (f.plan === 'roll') { // three runs across the court, each at where Wick is when it starts; then he is dizzy
      f.stuck -= dt; if (f.stuck > 0) { turn(f, to, dt * 9); f.vx *= 0.8; f.vz *= 0.8; }
      else { const hx = -Math.sin(f.yaw), hz = -Math.cos(f.yaw), out = Math.hypot((f.x + hx - home.x) / 17, (f.z + hz - home.z) / 13); f.vx = hx * 14.5 * fast; f.vz = hz * 14.5 * fast; if (d < f.r + 0.95 && p.y < f.y + 4 && g.time - p.hurtAt > 0.8 && p.dash <= 0) { g.hurt(s.dmg * 1.2 * g.harsh, f.x, f.z); g.say({ t: 'bite', foe: f }); const side = Math.sign((p.x - f.x) * hz - (p.z - f.z) * hx) || 1; p.vx = hz * side * 10 + hx * 5; p.vz = -hx * side * 10 + hz * 5; p.vy = 7; p.ground = false; } if (f.stuck < -1.7 || (out > 1 && f.stuck < -0.25)) { f.n++; f.stuck = 0.6 / fast; g.say({ t: 'boom', x: f.x + hx * 1.6, y: f.y + 0.6, z: f.z + hz * 1.6, r: 1.6, colour: 0xffa04a }); if (f.n >= 3) { f.plan = ''; f.left = 1.9; f.vx = f.vz = 0; } } }
    }
    if (f.plan === 'slam' && f.ground && f.left < 0.8) { g.quake(f.x, f.y, f.z, 20, s.dmg); f.left = 0; }
    if (f.left <= 0) { f.mood = 'move'; f.rest = s.rest / fast; f.stuck = 0; }
  }
  if (f.ground && !(f.mood === 'act' && f.plan === 'roll')) { f.vx += (wx * s.speed * fast - f.vx) * Math.min(1, dt * 5); f.vz += (wz * s.speed * fast - f.vz) * Math.min(1, dt * 5); }
  const off = Math.hypot((f.x - home.x) / 17, (f.z - home.z) / 13); if (off > 1) { f.vx -= (f.x - home.x) * 0.6 * (off - 1); f.vz -= (f.z - home.z) * 0.6 * (off - 1); if (Math.hypot((f.x + f.vx * dt - home.x) / 17, (f.z + f.vz * dt - home.z) / 13) > off) f.vx = f.vz = 0; }
  const x = f.x, z = f.z, hx = f.vx, hz = f.vz; v.move(f, dt, 22); f.stride += Math.hypot(f.x - x, f.z - z);
  if (Math.hypot(hx, hz) > 1 && Math.hypot(f.x - x, f.z - z) < 0.3 * dt * Math.hypot(hx, hz)) g.crack(v.blast(f.x + hx * 0.25, f.y + 2.4, f.z + hz * 0.25, 2.4), f.x, f.y + 2, f.z); // columns do not stop him
  if (f.y < 10) Object.assign(f, { x: home.x + 0.5, y: 22, z: home.z + 0.5, vy: 0 });
}

/** The Conductor glides round the clock. Tickets in a fan, trains on lines that light up, a ring of tickets that closes, and at the end the hands of the clock. Nobody gets close to him for long. */
function conductor(f: Foe, g: Game, dt: number, d: number, to: number) {
  const s = SORTS.conductor, p = g.player, home = g.realm.islands[3], k = k0(f), fast = k < 0.33 ? 1.3 : k < 0.66 ? 1.14 : 1, hx = home.x + 0.5, hz = home.z + 0.5, GOLD = 0xffd34d; let wx = 0, wz = 0, go = 0;
  const away = () => { g.say({ t: 'boom', x: f.x, y: f.y + 3, z: f.z, r: 1.1, colour: GOLD }); const a = Math.atan2(p.x - hx, p.z - hz) + Math.PI + (g.rand() - 0.5) * 1.6; f.x = hx + Math.sin(a) * 12; f.z = hz + Math.cos(a) * 9.5; f.vx = f.vz = 0; g.say({ t: 'boom', x: f.x, y: f.y + 3, z: f.z, r: 1.1, colour: GOLD }); };
  const ticket = (x: number, y: number, z: number, vx: number, vy: number, vz: number, wait = 0) => g.bolts.push({ id: g.ids++, mine: false, look: 'seed', colour: GOLD, x, y, z, vx, vy, vz, dmg: s.dmg * 0.75 * g.harsh, head: 1, splash: 0, breaks: 0, life: 3 + wait, born: g.time, gravity: 0, size: 0.26, wait: g.time + wait });
  if (f.mood === 'move') {
    turn(f, to, dt * 4); const a = Math.atan2(f.x - hx, f.z - hz) + f.side * 0.55, tx = hx + Math.sin(a) * 12, tz = hz + Math.cos(a) * 9.5, n = Math.hypot(tx - f.x, tz - f.z) || 1; wx = (tx - f.x) / n; wz = (tz - f.z) / n; go = s.speed * fast; if (d < 5.5 && f.rest < 0.6) { away(); f.rest = 0.7; }
    const call = (k < 0.66 && f.phase === 0) || (k < 0.33 && f.phase === 1); if (call || f.rest <= 0) { f.plan = call ? 'call' : (['tickets', 'trains', 'ring', 'clock'] as const)[f.shots++ % (f.second ? 4 : 3)]; if (call) f.phase++; f.mood = 'warn'; f.left = s.warn / fast; f.side = g.rand() < 0.5 ? 1 : -1; g.say({ t: 'warn', foe: f }); if (f.plan === 'trains') g.say({ t: 'horn', x: f.x, z: f.z, look: 'train' }); }
  } else if (f.mood === 'warn') {
    turn(f, to, dt * 5); if (f.plan === 'clock') { wx = hx - f.x; wz = hz - f.z; go = 3; }
    if (f.left <= 0) {
      f.mood = 'act'; f.stuck = 0; f.left = f.plan === 'tickets' ? 1.7 : f.plan === 'trains' ? (f.second ? 4 : 2.6) : f.plan === 'ring' ? 2.2 : f.plan === 'clock' ? 6 : 0.7;
      if (f.plan === 'call') for (let i = 0; i < 4; i++) { const q = g.openSpot(hx, hz, home.y, 7, 15, 0.7, 6); if (q) g.spawn(i ? 'skitter' : 'lull', q.x, i ? q.y : q.y + 4, q.z); }
      if (f.plan === 'trains') for (let n = 0; n < (f.second ? 2 : 1); n++) { const x = (g.rand() < 0.5) !== (n === 1), mid = x ? hz : hx, me = (x ? p.z : p.x) - mid, half = x ? 15 : 18, dir = g.rand() < 0.5 ? 1 : -1, at = g.time + 1.25 + n * 1.7; for (const [i, off] of [0, 6.5, -6.5, 13, -13].slice(0, k < 0.5 ? 5 : 3).entries()) { const c = me + off; if (Math.abs(c) > half) continue; const a = (x ? hx : hz) - dir * 44; g.trains.push({ look: 'train', axis: x ? 'x' : 'z', lane: mid + c, half: 1.5, y: home.y, dir, a, b: a + dir * 88, pos: a + dir * 14, long: 13, speed: 32, born: g.time, at: at + i * 0.16, dmg: s.dmg * 1.3, hit: [] }); } }
      if (f.plan === 'clock') for (const [v, a] of [[1.35 * f.side, 1.4], [-0.62 * f.side, 2.8]] as const) g.sweeps.push({ x: hx, y: home.y, z: hz, a: Math.atan2(p.x - hx, p.z - hz) - Math.sign(v) * a, turn: v * Math.min(1.15, fast), long: 20, until: g.time + 6, dmg: s.dmg, last: -9, hand: true });
    }
  } else if (f.mood === 'act') {
    turn(f, to, dt * 4); f.stuck -= dt;
    if (f.plan === 'tickets' && f.stuck <= 0) { f.stuck = 0.55 / fast; const y = f.y + 3.4, a = Math.atan2(p.x + p.vx * 0.25 - f.x, p.z + p.vz * 0.25 - f.z), n = Math.max(d, 1), vy = (p.y + 0.9 - y) / n * 16; f.n++; for (let i = -3; i <= 3; i++) { const b = a + (i + (f.n % 2 ? 0 : 0.5)) * 0.15; ticket(f.x + Math.sin(b) * 1.6, y, f.z + Math.cos(b) * 1.6, Math.sin(b) * 16, vy, Math.cos(b) * 16); } g.say({ t: 'shoot', foe: f }); }
    if (f.plan === 'ring' && f.stuck <= 0) { f.stuck = 1.15 / fast; const x = p.x, z = p.z, open = Math.floor(g.rand() * 14); for (let i = 0; i < 14; i++) { if ((i - open + 14) % 14 < 3) continue; const a = i / 14 * 6.2832, c = Math.sin(a), e = Math.cos(a); ticket(x + c * 8.5, p.y + 0.9, z + e * 8.5, -c * 11.5, 0, -e * 11.5, 0.85); } g.say({ t: 'mark', x, y: p.y, z, r: 8.5 }); }
    if (f.left <= 0) { f.mood = 'move'; f.rest = s.rest / fast; f.stuck = 0; }
  }
  const n = Math.hypot(wx, wz) || 1; if (go === 3) go = Math.min(9, n * 3); f.vx += (wx / n * go - f.vx) * Math.min(1, dt * 4); f.vz += (wz / n * go - f.vz) * Math.min(1, dt * 4); f.x += f.vx * dt; f.z += f.vz * dt; f.y += (home.y + 0.45 + Math.sin(g.time * 1.7) * 0.25 - f.y) * Math.min(1, dt * 5); f.ground = false; f.stride += Math.hypot(f.vx, f.vz) * dt;
}

const k0 = (f: Foe) => f.hp / f.max;
/** The Tidewright circles the lake. Spikes that run at you, rings to jump, hail, and a dive that comes up under your feet and leaves him open. */
function tidewright(f: Foe, g: Game, dt: number, d: number, to: number) {
  const s = SORTS.tidewright, p = g.player, home = g.realm.islands[3], k = f.hp / f.max, fast = k < 0.33 ? 1.35 : k < 0.66 ? 1.15 : 1, ICY = 0x8ff0ff, hx = home.x + 0.5, hz = home.z + 0.5; let wx = 0, wz = 0;
  if (f.mood === 'move') {
    turn(f, to, dt * 3); const a = Math.atan2(f.x - hx, f.z - hz) + f.side * 0.5, tx = hx + Math.sin(a) * 13, tz = hz + Math.cos(a) * 11, n = Math.hypot(tx - f.x, tz - f.z) || 1; wx = (tx - f.x) / n; wz = (tz - f.z) / n;
    const call = (k < 0.66 && f.phase === 0) || (k < 0.33 && f.phase === 1); if (call || f.rest <= 0) { f.plan = call ? 'call' : (['spikes', 'tide', 'hail', 'dive', 'wave'] as const)[f.shots++ % (f.second ? 5 : 4)]; if (call) f.phase++; f.mood = 'warn'; f.left = s.warn / fast; f.side = g.rand() < 0.5 ? 1 : -1; g.say({ t: 'warn', foe: f }); }
  } else if (f.mood === 'warn') {
    turn(f, to, dt * 4); if (f.left <= 0) {
      f.mood = 'act'; f.stuck = 0; f.left = f.plan === 'spikes' ? 2.2 : f.plan === 'tide' ? 2.1 : f.plan === 'hail' ? 1.6 : f.plan === 'dive' ? 4.4 : f.plan === 'wave' ? 3.4 : 0.8; if (f.plan === 'wave') { const z = g.rand() < 0.5, mid = z ? hx : hz, from = z ? hz : hx, me = z ? p.x : p.z; let gap = me + (g.rand() < 0.5 ? -1 : 1) * (4 + g.rand() * 3); for (let k = 0; k < (k0(f) < 0.25 ? 3 : 2); k++) { gap = Math.max(mid - 9, Math.min(mid + 9, gap)); const dir = k % 2 ? -1 : 1; for (let c = mid - 17.6; c <= mid + 17.7; c += 2.2) if (Math.abs(c - gap) > 3.3) g.trains.push({ look: 'wave', axis: z ? 'z' : 'x', lane: c, half: 1.1, y: home.y, dir, a: from - dir * 17, b: from + dir * 17, pos: from - dir * 17, long: 1.1, speed: 9.5, born: g.time, at: g.time + 1.2 + k * 2.1, dmg: s.dmg, hit: [] }); gap += (g.rand() < 0.5 ? -1 : 1) * (4 + g.rand() * 4); } g.say({ t: 'horn', x: hx, z: hz, look: 'wave' }); }
      if (f.plan === 'call') for (let i = 0; i < 4; i++) { const q = g.openSpot(hx, hz, home.y, 7, 14, 0.5, 6); if (q) g.spawn(i === 0 ? 'chime' : 'skimmer', q.x, i === 0 ? q.y + 3 : q.y, q.z); }
      if (f.plan === 'dive') { f.under = true; g.say({ t: 'quake', x: f.x, y: home.y, z: f.z, r: 4 }); }
    }
  } else if (f.mood === 'act') {
    if (f.plan === 'spikes') { turn(f, to, dt * 3); f.stuck -= dt; if (f.stuck <= 0) { f.stuck = 0.62 / fast; const a = Math.atan2(p.x + p.vx * 0.4 - f.x, p.z + p.vz * 0.4 - f.z), n = Math.min(9, Math.ceil(d / 2.3) + 2); for (let i = 1; i <= n; i++) g.mark(f.x + Math.sin(a) * i * 2.4, f.z + Math.cos(a) * i * 2.4, 1.6, 0.45 + i * 0.09, s.dmg, ICY, home.y + 2); } }
    if (f.plan === 'tide') { f.stuck -= dt; if (f.stuck <= 0) { f.stuck = 0.95 / fast; g.quake(f.x, home.y, f.z, 34, s.dmg); } }
    if (f.plan === 'hail') { f.stuck -= dt; if (f.stuck <= 0) { f.stuck = 0.14 / fast; const a = g.rand() * 6.28, r = Math.sqrt(g.rand()) * 7; g.mark(p.x + p.vx * 0.5 + Math.cos(a) * r, p.z + p.vz * 0.5 + Math.sin(a) * r, 1.9, 1.05, s.dmg, ICY, home.y + 3); } }
    if (f.plan === 'dive') { // two seconds below, up under Wick, and then a while without breath
      if (f.left > 2.9) { f.pitch = p.x; f.stride = p.z; if (f.left - dt <= 2.9) { const n = Math.max(1, Math.hypot((p.x - hx) / 16, (p.z - hz) / 13)); f.pitch = hx + (p.x - hx) / n; f.stride = hz + (p.z - hz) / n; g.mark(f.pitch, f.stride, 4.2, 0.95, s.dmg * 1.3, ICY, home.y + 3); } }
      else if (f.under && f.left < 1.95) { f.under = false; f.x = f.pitch; f.z = f.stride; f.left = 2.6 + 0; f.plan = ''; f.pitch = 0; f.vx = f.vz = 0; const away = Math.hypot(p.x - f.x, p.z - f.z); if (away < 4.5) { const q = Math.max(away, 0.1); p.vx = (p.x - f.x) / q * 13; p.vz = (p.z - f.z) / q * 13; p.vy = 8; p.ground = false; } }
    }
    if (f.left <= 0) { f.mood = 'move'; f.under = false; f.rest = s.rest / fast; f.stuck = 0; f.pitch = 0; }
  }
  const go = f.mood === 'move' ? s.speed * fast : 0; f.vx += (wx * go - f.vx) * Math.min(1, dt * 3); f.vz += (wz * go - f.vz) * Math.min(1, dt * 3); f.x += f.vx * dt; f.z += f.vz * dt; const low = f.mood === 'act' && f.plan === '' ? 0.1 : 1.3 + Math.sin(g.time * 1.6) * 0.3; f.y += (home.y + (f.under ? -9 : low) - f.y) * Math.min(1, dt * (f.under ? 4 : 6)); f.ground = false;
}

/** The Gardener never moves. Three bulbs keep it shut; with all of them gone it opens, and that is the time. */
function gardener(f: Foe, g: Game, dt: number, to: number) {
  const s = SORTS.gardener, p = g.player, home = g.realm.islands[3], hx = home.x + 0.5, hz = home.z + 0.5, k = f.hp / f.max, fast = k < 0.33 ? 1.4 : k < 0.66 ? 1.18 : 1, GREEN = 0xb6f24a;
  const grow = () => { const a0 = g.rand() * 6.28; for (let i = 0; i < 3; i++) { const a = a0 + i / 3 * 6.28, x = hx + Math.sin(a) * 9.5, z = hz + Math.cos(a) * 8; g.spawn('bulb', x, g.voxels.floor(x, home.y + 4, z), z); } };
  f.vx = f.vz = 0; turn(f, to, dt * (f.open ? 1.2 : 2.4)); f.stride += dt; if (!g.foes.some((o) => o.kind === 'bulb') && !f.open && f.mood === 'move' && (f.stuck === -1 || (!f.stuck && !f.shots))) { f.shots ||= 3; f.phase ||= 1; grow(); } if (f.mood === 'move') f.stuck = 0;
  if (f.open) { if (f.left <= 0) { f.open = false; f.mood = 'move'; f.rest = 1.2; grow(); g.say({ t: 'warn', foe: f }); } return; }
  if (!g.foes.some((o) => o.kind === 'bulb' && o.hp > 0)) { f.open = true; f.mood = 'act'; f.plan = ''; f.left = 8.5; g.sweeps = []; g.say({ t: 'bloom', x: f.x, y: f.y + 4, z: f.z }); return; }
  if (f.mood === 'move') { const call = (k < 0.66 && f.phase === 1) || (k < 0.33 && f.phase === 2); if (call || f.rest <= 0) { f.plan = call ? 'call' : (['volley', 'sweep', 'roots', 'petals'] as const)[f.shots++ % (f.second ? 4 : 3)]; if (call) f.phase++; f.mood = 'warn'; f.left = s.warn / fast; g.say({ t: 'warn', foe: f }); } }
  else if (f.mood === 'warn') { if (f.left <= 0) {
    f.mood = 'act'; f.stuck = 0; f.left = f.plan === 'sweep' ? 4.6 : f.plan === 'roots' ? 3 : f.plan === 'volley' ? 1.6 : f.plan === 'petals' ? 3.6 : 0.6; f.n = g.rand() * 6;
    if (f.plan === 'sweep') { const a = Math.atan2(p.x - f.x, p.z - f.z), side = f.side *= -1; for (let i = 0; i < (k < 0.5 ? 2 : 1); i++) g.sweeps.push({ x: f.x, y: home.y, z: f.z, a: a - side * 1.3 + i * Math.PI, turn: side * 1.45 * fast, long: 21, until: g.time + 4.6, dmg: s.dmg, last: -9 }); }
    if (f.plan === 'call') for (let i = 0; i < 4; i++) { const q = g.openSpot(hx, hz, home.y, 8, 15, 0.7, 6); if (q) g.spawn(i % 2 ? 'hopper' : 'pod', q.x, q.y, q.z); }
  } } else {
    f.stuck -= dt; if (f.plan === 'volley' && f.stuck <= 0) { f.stuck = 0.2 / fast; const a = g.rand() * 6.28, r = g.rand() * 5; lob(f, g, p.x + p.vx * 0.6 + Math.cos(a) * r, p.y, p.z + p.vz * 0.6 + Math.sin(a) * r, 0.4, 2.2, 0, s.dmg, GREEN); }
    if (f.plan === 'petals' && f.stuck <= 0) { f.stuck = 0.17; f.n += 0.2 * f.side; for (let i = 0; i < 3; i++) { const a = f.n + i / 3 * 6.2832, x = Math.sin(a), z = Math.cos(a); g.bolts.push({ id: g.ids++, mine: false, look: 'seed', colour: 0xff7ab0, x: f.x + x * 2.6, y: home.y + 0.95, z: f.z + z * 2.6, vx: x * 8.5, vy: 0, vz: z * 8.5, dmg: s.dmg * 0.7 * g.harsh, head: 1, splash: 0, breaks: 0, life: 2.8, born: g.time, gravity: 0, size: 0.3 }); } g.say({ t: 'shoot', foe: f }); } // three arms of seeds that turn; there is always room between them
    if (f.plan === 'roots' && f.stuck <= 0) { f.stuck = 0.42 / fast; g.mark(p.x + p.vx * 0.35, p.z + p.vz * 0.35, 2.1, 0.8, s.dmg, GREEN, home.y + 3); }
    if (f.left <= 0) { f.mood = 'move'; f.rest = s.rest / fast; f.stuck = 0; }
  }
}
