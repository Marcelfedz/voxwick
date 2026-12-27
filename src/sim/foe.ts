/** What the Hush sends, and how it thinks. Every attack is announced before it lands. */
import type { Game } from './game.ts';
export type Kind = 'husk' | 'nib' | 'brute' | 'seer' | 'mortar' | 'dummy';
export interface Sort { name: string; hp: number; r: number; h: number; speed: number; /** Seconds of warning before it attacks. */ warn: number; rest: number; dmg: number; near: number; far: number; xp: number; about: string }
export const SORTS: Record<Kind, Sort> = {
  dummy: { name: 'Dummy', hp: 100, r: 0.4, h: 1.8, speed: 0, warn: 1, rest: 1, dmg: 0, near: 0, far: 0, xp: 0, about: '' },
  husk: { name: 'Husk', hp: 52, r: 0.4, h: 1.85, speed: 3.7, warn: 0.55, rest: 1.7, dmg: 7, near: 7, far: 26, xp: 12, about: 'An empty suit with a blaster' },
  nib: { name: 'Nib', hp: 20, r: 0.36, h: 0.72, speed: 6.6, warn: 0.38, rest: 0.9, dmg: 9, near: 0, far: 2.6, xp: 6, about: 'A block that bites' },
  brute: { name: 'Brute', hp: 210, r: 0.75, h: 2.6, speed: 2.5, warn: 0.8, rest: 2.3, dmg: 24, near: 4, far: 24, xp: 35, about: 'Throws pieces of the island' },
  seer: { name: 'Seer', hp: 46, r: 0.5, h: 1, speed: 4.6, warn: 0.7, rest: 2.6, dmg: 13, near: 9, far: 28, xp: 18, about: 'An eye whose shots follow' },
  mortar: { name: 'Mortar', hp: 3400, r: 1.7, h: 5.6, speed: 3, warn: 0.9, rest: 1.5, dmg: 18, near: 6, far: 60, xp: 400, about: 'He built these islands' },
};
export type Mood = 'rise' | 'move' | 'warn' | 'act' | 'fall';
export interface Foe { id: number; kind: Kind; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; h: number; ground: boolean; hp: number; max: number; yaw: number; born: number; hurtAt: number; burn: number; mood: Mood; /** Seconds left in this mood. */ left: number; rest: number; shots: number; side: number; stuck: number; plan: 'volley' | 'slam' | 'gaze' | 'call' | ''; phase: number; pitch: number; beam: { x: number; y: number; z: number } | null; stride: number; /** Seconds without seeing Wick or getting any closer. */ lost: number; /** A name of its own, and how much bigger than its kind. */ name: string; grow: number; chill: number; /** Until when it is frozen, slowed or held. */ frozen: number; slow: number }
export const makeFoe = (id: number, kind: Kind, x: number, y: number, z: number, now: number, tough = 1): Foe => { const s = SORTS[kind]; return { id, kind, x, y, z, vx: 0, vy: 0, vz: 0, r: s.r, h: s.h, ground: true, hp: s.hp * tough, max: s.hp * tough, yaw: 0, born: now, hurtAt: -9, burn: 0, mood: 'rise', left: kind === 'mortar' ? 2.4 : 0.9, rest: 0.5 + (id % 5) * 0.3, shots: 0, side: id % 2 ? 1 : -1, stuck: 0, plan: '', phase: 0, pitch: 0, beam: null, stride: 0, lost: 0, name: '', grow: 1, chill: 0, frozen: 0, slow: 0 }; };
/** Mortar's heart: in the middle of the chest, a little in front. */
export const heart = (f: Foe) => ({ x: f.x - Math.sin(f.yaw) * 1.5, y: f.y + 3.1, z: f.z - Math.cos(f.yaw) * 1.5 });
/** Where a straight line first touches a foe: how far, and whether it is the weak spot. */
export function strike(f: Foe, x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, grow = 0) {
  const r = f.r + 0.08 + grow; let lo = 0, hi = max;
  for (const [o, d, a, b] of [[x, dx, f.x - r, f.x + r], [y, dy, f.y - grow, f.y + f.h + grow], [z, dz, f.z - r, f.z + r]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; } let p = (a - o) / d, q = (b - o) / d; if (p > q) [p, q] = [q, p]; lo = Math.max(lo, p); hi = Math.min(hi, q); if (lo > hi) return null; }
  if (f.kind === 'mortar') { const c = heart(f), t = Math.max(0, (c.x - x) * dx + (c.y - y) * dy + (c.z - z) * dz); return { d: lo, head: t < lo + 1.9 && Math.hypot(x + dx * t - c.x, y + dy * t - c.y, z + dz * t - c.z) < 0.8 + grow }; }
  return { d: lo, head: f.kind !== 'nib' && f.kind !== 'seer' && y + dy * Math.min(hi, lo + r) > f.y + f.h * 0.7 };
}
const turn = (f: Foe, to: number, most: number) => { let d = to - f.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; f.yaw += Math.max(-most, Math.min(most, d)); return Math.abs(d); };
const RED = 0xff3b5c;

export function think(f: Foe, g: Game, dt: number) {
  const p = g.player, s = SORTS[f.kind], dx = p.x - f.x, dy = p.y + 1.1 - (f.y + f.h * 0.75), dz = p.z - f.z, d = Math.hypot(dx, dz), to = Math.atan2(-dx, -dz), v = g.voxels; if (f.kind === 'dummy') return;
  f.left -= dt; f.rest -= dt; let wx = 0, wz = 0, speed = s.speed;
  if (f.mood === 'rise') { turn(f, to, 9); if (f.left <= 0) f.mood = 'move'; }
  else if (f.kind === 'mortar') { mortar(f, g, dt, d, to); return; }
  else if (f.mood === 'move') {
    turn(f, to, dt * 7); const sees = d < s.far && v.sees(f.x, f.y + f.h * 0.75, f.z, p.x, p.y + 1.1, p.z);
    if (f.kind === 'seer') { const want = d < s.near ? -1 : d > s.far * 0.6 ? 1 : 0; wx = dx / d * want - dz / d * f.side * 0.7; wz = dz / d * want + dx / d * f.side * 0.7; const low = Math.max(p.y, v.floor(f.x, f.y, f.z)), high = low + 4.6 + Math.sin(g.time * 1.4 + f.id) * 1.1; f.vy += ((high - f.y) * 2.2 - f.vy) * Math.min(1, dt * 3); }
    else if (sees && d < s.far * 0.75 && d > s.near && Math.abs(dy) < 9 && f.kind !== 'nib') { wx = -dz / d * f.side; wz = dx / d * f.side; speed *= 0.5; if (!v.solid(Math.floor(f.x + wx * 1.2), Math.floor(f.y - 0.5), Math.floor(f.z + wz * 1.2)) || (f.stuck > 0.3)) { f.side *= -1; f.stuck = 0; wx = wz = 0; } }
    else { const w = g.nav.way(f.x, f.y, f.z); if (w) { wx = w.x; wz = w.z; } else if (d > 1.2 && v.solid(Math.floor(f.x + dx / d), Math.floor(f.y - 0.5), Math.floor(f.z + dz / d))) { wx = dx / d; wz = dz / d; } if (f.kind !== 'nib' && d < s.near && sees) { wx *= -0.6; wz *= -0.6; if (!v.solid(Math.floor(f.x + wx * 2), Math.floor(f.y - 0.5), Math.floor(f.z + wz * 2))) wx = wz = 0; } }
    if (sees && f.rest <= 0 && (f.kind === 'nib' ? d < s.far && Math.abs(dy) < 2.2 : g.mayAttack(f))) { f.mood = 'warn'; f.left = s.warn / g.fierce; g.say({ t: 'warn', foe: f }); }
  } else if (f.mood === 'warn') {
    turn(f, to, dt * (f.kind === 'husk' ? 5 : 3)); if (f.kind === 'seer') f.vy *= 0.9;
    if (f.left <= 0) { f.mood = 'act'; f.shots = f.kind === 'husk' ? 3 : 1; f.left = f.kind === 'nib' ? 0.45 : f.kind === 'brute' ? 0.5 : 0.1; if (f.kind === 'nib') { const n = Math.max(d, 0.5); f.vx = dx / n * 10; f.vz = dz / n * 10; f.vy = 4.6; f.ground = false; } }
  } else if (f.mood === 'act') {
    if (f.kind === 'nib') { if (f.shots && Math.hypot(p.x - f.x, p.z - f.z) < 0.6 + f.r && Math.abs(p.y + 0.6 - f.y) < 1.5 * f.grow) { f.shots = 0; g.hurt(s.dmg * g.harsh, f.x, f.z); g.say({ t: 'bite', foe: f }); } }
    else if (f.shots && f.kind === 'husk' && f.left <= 0) { f.shots--; f.left = f.shots ? 0.13 : 0.25; const n = Math.hypot(dx, dy, dz), t = n / 27 * 0.55, m = 0.045; aimed(f, g, 'laser', dx + p.vx * t, dy, dz + p.vz * t, 27, s.dmg, m); }
    else if (f.shots && f.kind === 'seer') { f.shots = 0; aimed(f, g, 'orb', dx, dy, dz, 9.5, s.dmg, 0); }
    else if (f.shots && f.kind === 'brute') { f.shots = 0; if (d < 4.2) { g.quake(f.x, f.y, f.z, 6, s.dmg * 0.8); } else lob(f, g, p.x + p.vx * 0.45, p.y, p.z + p.vz * 0.45, 0.4, 2.3, 1.3, s.dmg); }
    if (f.left <= 0 && (!f.shots || f.kind === 'nib')) { f.mood = 'move'; f.rest = s.rest * (0.8 + g.rand() * 0.6) / g.fierce; }
  }
  if (f.kind === 'seer' ? v.sees(f.x, f.y + 0.7, f.z, p.x, p.y + 1.1, p.z) : g.nav.way(f.x, f.y, f.z) || d < 3) f.lost = 0; else if (f.mood === 'move' && (f.lost += dt) > 7) { f.lost = 0; if (g.astray(f)) return; }
  for (const o of g.foes) if (o !== f) { const ox = f.x - o.x, oz = f.z - o.z, n = Math.hypot(ox, oz), room = f.r + o.r + 0.35; if (n < room && Math.abs(o.y - f.y) < 1.5) { wx += ox / Math.max(n, 0.05) * (1 - n / room) * 1.6; wz += oz / Math.max(n, 0.05) * (1 - n / room) * 1.6; } }
  const grip = Math.min(1, dt * (f.ground || f.kind === 'seer' ? 9 : 0.6)); if (f.mood === 'move' || f.ground || f.kind === 'seer') { f.vx += (wx * speed - f.vx) * grip; f.vz += (wz * speed - f.vz) * grip; }
  const x = f.x, z = f.z; v.move(f, dt, f.kind === 'seer' ? 0 : 22); const went = Math.hypot(f.x - x, f.z - z); f.stride += went; f.stuck = Math.hypot(wx, wz) > 0.3 && went < speed * dt * 0.25 ? f.stuck + dt : Math.max(0, f.stuck - dt * 2);
  if (f.stuck > 0.35 && f.ground && f.kind !== 'seer') { f.vy = 7.6; f.ground = false; f.stuck = -0.4; } if (f.y < g.realm.low + 2) f.hp = 0;
}
function aimed(f: Foe, g: Game, look: 'laser' | 'orb', dx: number, dy: number, dz: number, speed: number, dmg: number, miss: number) { const n = Math.hypot(dx, dy, dz) || 1, y = f.y + f.h * 0.75, e = () => (g.rand() - 0.5) * 2 * miss; g.bolts.push({ id: g.ids++, mine: false, look, colour: look === 'orb' ? 0xd45bff : RED, x: f.x + dx / n * (f.r + 0.2), y, z: f.z + dz / n * (f.r + 0.2), vx: (dx / n + e()) * speed, vy: (dy / n + e()) * speed, vz: (dz / n + e()) * speed, dmg: dmg * g.harsh * (1 + (f.grow - 1) * 0.4), head: 1, splash: 0, breaks: 0, life: look === 'orb' ? 4.5 : 3, born: g.time, gravity: 0, size: look === 'orb' ? 0.3 : 0.07 }); g.say({ t: 'shoot', foe: f }); }
/** A stone thrown so that it comes down on a spot. */
function lob(f: Foe, g: Game, x: number, y: number, z: number, size: number, splash: number, breaks: number, dmg: number) { const sy = f.y + f.h * 0.95, d = Math.hypot(x - f.x, z - f.z), G = 16, t = Math.max(0.65, d / 17); g.bolts.push({ id: g.ids++, mine: false, look: 'rock', colour: 0x5e5870, x: f.x, y: sy, z: f.z, vx: (x - f.x) / t, vz: (z - f.z) / t, vy: (y - sy) / t + G * t / 2, dmg: dmg * g.harsh, head: 1, splash, breaks, life: 6, born: g.time, gravity: G, size }); g.say({ t: 'shoot', foe: f }); }

/** The golem. Three attacks he takes in turn, and from two thirds of his health he calls for help. */
function mortar(f: Foe, g: Game, dt: number, d: number, to: number) {
  const s = SORTS.mortar, p = g.player, v = g.voxels, home = g.realm.islands[3], k = f.hp / f.max, fast = k < 0.33 ? 1.35 : k < 0.66 ? 1.15 : 1; let wx = 0, wz = 0; f.beam = null;
  if (f.mood === 'move') {
    turn(f, to, dt * 2.2); if (d > 9) { wx = (p.x - f.x) / d; wz = (p.z - f.z) / d; }
    const call = (k < 0.66 && f.phase === 0) || (k < 0.33 && f.phase === 1);
    if (call || (f.rest <= 0 && d < 60)) { f.plan = call ? 'call' : (['volley', 'slam', 'gaze'] as const)[f.shots++ % 3]; if (call) f.phase++; f.mood = 'warn'; f.left = s.warn / fast; g.say({ t: 'warn', foe: f }); }
  } else if (f.mood === 'warn') {
    turn(f, to, dt * 3); if (f.left <= 0) { f.mood = 'act'; f.left = f.plan === 'volley' ? 1.7 : f.plan === 'gaze' ? 2.6 : f.plan === 'slam' ? 1.05 : 0.6; f.stuck = 0;
      if (f.plan === 'slam') { const n = Math.min(d, 13) * 0.8; f.vx = (p.x - f.x) / Math.max(d, 1) * n / 0.95; f.vz = (p.z - f.z) / Math.max(d, 1) * n / 0.95; f.vy = 10.5; f.ground = false; } if (f.plan === 'gaze') f.pitch = Math.atan2(p.y + 0.4 - f.y - 5, Math.max(d, 1)) - 0.25;
      if (f.plan === 'call') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, x = home.x + 0.5 + Math.cos(a) * 12, z = home.z + 0.5 + Math.sin(a) * 10; g.spawn(f.phase === 2 && i % 2 ? 'seer' : 'nib', x, f.phase === 2 && i % 2 ? 24 : Math.max(18, v.floor(x, 30, z)), z); } }
  } else if (f.mood === 'act') {
    if (f.plan === 'volley') { turn(f, to, dt * 3); f.stuck -= dt; if (f.stuck <= 0) { f.stuck = 0.32 / fast; lob(f, g, p.x + p.vx * 0.5 + (g.rand() - 0.5) * 3, p.y, p.z + p.vz * 0.5 + (g.rand() - 0.5) * 3, 0.6, 2.8, 1.4, s.dmg); } }
    if (f.plan === 'gaze') { turn(f, to, dt * 0.36 * fast); f.pitch += Math.max(-0.5 * dt, Math.min(0.5 * dt, Math.atan2(p.y + 0.9 - f.y - 5, Math.max(d, 1)) - f.pitch)); const c = Math.cos(f.pitch), x = -Math.sin(f.yaw) * c, y = Math.sin(f.pitch), z = -Math.cos(f.yaw) * c, ex = f.x + x * 1.6, ey = f.y + 5, ez = f.z + z * 1.6, wall = v.ray(ex, ey, ez, x, y, z, 60), me = strike({ x: p.x, y: p.y, z: p.z, r: p.r, h: p.h } as Foe, ex, ey, ez, x, y, z, wall?.d ?? 60, 0.18), n = me ? me.d : wall?.d ?? 60; f.beam = { x: ex + x * n, y: ey + y * n, z: ez + z * n }; if (me) g.hurt(26 * dt * g.harsh, f.x, f.z); else if (wall) { f.stuck += dt; if (f.stuck > 0.12) { f.stuck = 0; g.crack(v.blast(f.beam.x, f.beam.y, f.beam.z, 0.9), f.beam.x, f.beam.y, f.beam.z); } } }
    if (f.plan === 'slam' && f.ground && f.left < 0.8) { g.quake(f.x, f.y, f.z, 20, s.dmg); f.left = 0; }
    if (f.left <= 0) { f.mood = 'move'; f.rest = s.rest / fast; f.stuck = 0; }
  }
  if (f.ground) { f.vx += (wx * s.speed * fast - f.vx) * Math.min(1, dt * 5); f.vz += (wz * s.speed * fast - f.vz) * Math.min(1, dt * 5); }
  const off = Math.hypot((f.x - home.x) / 17, (f.z - home.z) / 13); if (off > 1) { f.vx -= (f.x - home.x) * 0.6 * (off - 1); f.vz -= (f.z - home.z) * 0.6 * (off - 1); if (Math.hypot((f.x + f.vx * dt - home.x) / 17, (f.z + f.vz * dt - home.z) / 13) > off) f.vx = f.vz = 0; }
  const x = f.x, z = f.z, hx = f.vx, hz = f.vz; v.move(f, dt, 22); f.stride += Math.hypot(f.x - x, f.z - z);
  if (Math.hypot(hx, hz) > 1 && Math.hypot(f.x - x, f.z - z) < 0.3 * dt * Math.hypot(hx, hz)) g.crack(v.blast(f.x + hx * 0.25, f.y + 2.4, f.z + hz * 0.25, 2.4), f.x, f.y + 2, f.z); // columns do not stop him
  if (f.y < 10) Object.assign(f, { x: home.x + 0.5, y: 22, z: home.z + 0.5, vy: 0 });
}
