/** Sky routes: a line of stones in the air beside an island, with a treasure at the end. Nobody has to run them. The stones are not blocks: they move, break and blink, and one can jump up through them. */
import type { Game } from './game.ts';
import type { Prize, Spot } from './realm.ts';
export type Stone = 'rock' | 'flag' | 'crumble' | 'blink' | 'lift' | 'bounce' | 'end';
/** One jump: the gap from edge to edge, how much it turns, how much it climbs, how wide the stone is. */
export interface Leap { gap: number; turn?: number; up?: number; wide?: number; kind?: Stone; /** Lifts: how far and which way, in metres, and seconds for the round trip. Blinkers: 0 or 1, the two halves of the beat. */ by?: [number, number, number]; every?: number; beat?: 0 | 1 }
export interface Route { id: string; name: string; about: string; hard: 1 | 2 | 3; zone: number; /** The first stone, at the rim of the island, and which way the route sets off, in degrees; 0 is north and 90 west. */ from: Spot; way: number; leaps: Leap[]; /** Seconds for gold. */ gold: number; prize: Prize; look: 'petal' | 'ice' | 'leaf' | 'neon' }
export interface Slab { i: number; kind: Stone; /** Middle of its top. */ x: number; y: number; z: number; half: number; x0: number; y0: number; z0: number; by: [number, number, number]; every: number; beat: 0 | 1; /** When it was stepped on, and when it comes back. */ trod: number; back: number; on: boolean }
/** How long a stone lasts under one's feet, how long it is gone, and half a beat of the ones that blink. */
export const HOLDS = 0.85, GONE = 2.6, BEAT = 1.7;
export function slabs(r: Route): Slab[] {
  const make = (i: number, kind: Stone, x: number, y: number, z: number, wide: number, l?: Leap): Slab => ({ i, kind, x, y, z, half: wide / 2, x0: x, y0: y, z0: z, by: l?.by ?? [0, 0, 0], every: l?.every ?? 5, beat: l?.beat ?? 0, trod: 0, back: 0, on: true }), out = [make(0, 'flag', r.from.x, r.from.y, r.from.z, 3)]; let a = r.way;
  for (const l of r.leaps) { const was = out[out.length - 1], wide = l.wide ?? 2.2, c = (a += l.turn ?? 0) * Math.PI / 180, dx = -Math.sin(c), dz = -Math.cos(c), /* edge to edge along the way, for squares */ box = 1 / Math.max(Math.abs(dx), Math.abs(dz)), d = l.gap + (was.half + wide / 2) * box; out.push(make(out.length, l.kind ?? 'rock', +(was.x0 + dx * d).toFixed(2), +(was.y0 + (l.up ?? 0)).toFixed(2), +(was.z0 + dz * d).toFixed(2), wide, l)); }
  return out;
}
/** Where a stone is at a moment, and whether it is there at all. */
export function pose(q: Slab, t: number) {
  if (q.kind === 'lift') { const k = (1 - Math.cos(t / q.every * Math.PI * 2)) / 2; q.x = q.x0 + q.by[0] * k; q.y = q.y0 + q.by[1] * k; q.z = q.z0 + q.by[2] * k; }
  q.on = q.kind === 'blink' ? Math.floor(t / BEAT) % 2 === q.beat || (t / BEAT) % 1 < 0.28 : q.kind === 'crumble' ? !(q.trod && t - q.trod > HOLDS && t < q.back) : true; if (q.kind === 'crumble' && q.trod && t >= q.back) q.trod = 0;
}
export class Routes {
  list: { route: Route; slabs: Slab[] }[]; /** The one being run. */ on: number = -1; check = 0; from = 0; /** Falls on this run. */ slips = 0; /** Seconds of this run; it starts on leaving the first stone. */ time = 0; standing: Slab | null = null; best: Record<string, number>; private loose = 0; private last = -1; /** Highest stone touched. */ far = 0;
  constructor(list: Route[], best: Record<string, number> = {}) { this.list = list.map((route) => ({ route, slabs: slabs(route) })); this.best = { ...best }; }
  get route() { return this.list[this.on]?.route ?? null; }
  leave() { this.on = -1; this.last = -1; }
  /** Before Wick moves: stones move, and take along whoever stands on them. */
  carry(g: Game) { const p = g.player; for (const q of this.list) for (const s of q.slabs) { const x = s.x, y = s.y, z = s.z; pose(s, g.time); if (s === this.standing && s.on && s.kind === 'lift') { const nx = p.x + s.x - x, nz = p.z + s.z - z; if (g.voxels.free(nx, s.y, nz, p.r, p.h)) { p.x = nx; p.z = nz; p.y += s.y - y; } } } }
  /** After Wick has moved from height `was`: lands on stones, and minds the run. */
  land(g: Game, was: number) {
    const p = g.player, before = this.standing; this.standing = null; const zone = g.story!.zone;
    for (const [n, q] of this.list.entries()) { if (q.route.zone > zone) continue; const a = q.slabs[0]; if (Math.hypot(a.x0 - p.x, a.z0 - p.z) > 90) continue;
      for (const s of q.slabs) { if (!s.on || p.vy > 0.5 || Math.abs(p.x - s.x) > s.half + p.r * 0.7 || Math.abs(p.z - s.z) > s.half + p.r * 0.7) continue; const slack = s.kind === 'lift' ? 0.3 : 0.05; /* the lip is forgiving: whoever nearly made it is pulled up */ if (p.y > s.y + (before === s ? 0.12 : 0.02) || (was < s.y - slack && p.y < s.y - 0.5)) continue; if (!g.voxels.free(p.x, s.y, p.z, p.r, 1)) continue; this.touch(g, n, s, before); break; }
      if (this.standing) break; }
    if (this.on < 0) return; const q = this.list[this.on], c = q.slabs[this.check]; if (this.time || this.standing !== q.slabs[0]) this.time = Math.max(0.001, g.time - this.from); else this.from = g.time;
    if (p.ground && !this.standing) { this.loose += 1 / 60; if (this.loose > 0.35) { g.say({ t: 'route', what: 'left', route: q.route }); this.leave(); return; } } else if (this.standing) this.loose = 0;
    if (!p.ground && p.y < Math.min(c.y0, q.slabs[Math.min(q.slabs.length - 1, this.far + 1)].y0, q.slabs[this.far].y0) - 7) { this.slips++; Object.assign(p, { x: c.x, y: c.y + 0.05, z: c.z, vx: 0, vy: 0, vz: 0, dash: 0, launched: 0 }); this.far = this.check; for (const s of q.slabs) { s.trod = 0; s.on = true; } const next = q.slabs[this.check + 1]; if (next) p.yaw = Math.atan2(-(next.x0 - p.x), -(next.z0 - p.z)); g.say({ t: 'route', what: 'slip', route: q.route }); }
  }
  private touch(g: Game, n: number, s: Slab, before: Slab | null) {
    const p = g.player, q = this.list[n], fall = -p.vy; p.y = s.y; p.vy = 0; p.ground = true; p.jumps = p.extra; p.coyote = 0.1; this.standing = s; this.loose = 0; if (before !== s && fall > 3) g.say({ t: 'land', power: Math.min(1, fall / 18) });
    if (s.kind === 'crumble' && !s.trod) { s.trod = g.time; s.back = g.time + HOLDS + GONE; g.say({ t: 'crack', x: s.x, y: s.y, z: s.z }); } if (s.kind === 'bounce') { p.vy = 15.5; p.ground = false; p.coyote = 0; p.launched = 0.5; g.say({ t: 'pad' }); this.standing = null; }
    if (s.i === 0 && (this.on !== n || this.time > 0)) { this.on = n; this.check = this.far = 0; this.slips = 0; this.time = 0; this.from = g.time; if (this.last !== n) g.say({ t: 'route', what: 'start', route: q.route }); this.last = n; } if (this.on !== n) return;
    this.far = Math.max(this.far, s.i); if (s.kind === 'flag' && s.i > this.check) { this.check = s.i; g.say({ t: 'route', what: 'flag', route: q.route }); p.safe = { x: s.x, y: s.y, z: s.z }; }
    if (s.kind === 'end') { const t = this.time, old = this.best[q.route.id] ?? 0, first = !old; this.best[q.route.id] = old ? Math.min(old, t) : t; this.leave(); g.say({ t: 'finish', route: q.route, time: t, first, record: !old || t < old, gold: t <= q.route.gold, slips: this.slips, x: s.x, y: s.y, z: s.z }); g.gain(first ? 120 : 20); if (first) { g.spill(s.x, s.y + 1, s.z, 70); g.win(q.route.prize); } g.say({ t: 'save' }); const a = q.slabs[0]; p.safe = { x: a.x0, y: a.y0, z: a.z0 }; }
  }
}
