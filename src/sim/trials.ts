/** What it takes to light a beacon. Standing still beside it is only one of five ways, so no two islands in a row ask for the same. */
import type { Kind } from './foe.ts';
import type { Game } from './game.ts';
import { Nav } from './nav.ts';
import type { Island, Spot } from './realm.ts';
/** `hold` stay in the ring; `knots` break what ties it; `sparks` gather what flew off; `walk` keep the light company on its way home; or someone ate it. */
export type Trial = 'hold' | 'knots' | 'sparks' | 'walk' | { foe: Kind; name: string; grow: number; hp: number };
export type Way = 'hold' | 'knots' | 'sparks' | 'walk' | 'thief';
export const wayOf = (t: Trial): Way => typeof t === 'string' ? t : 'thief';
/** What the screen says when it starts, and what Bit does. */
export const SAYS: Record<Way, { title: string; how: string; line: string }> = {
  hold: { title: 'Hold the light', how: 'Stay inside the ring', line: 'It is catching! Stay close, they hate this part.' },
  knots: { title: 'Four knots', how: 'Break them all to free the light', line: 'It is tied down! See those knots? Break all four and it will light itself.' },
  sparks: { title: 'Catch the sparks', how: 'Run through all five. Each one bursts', line: 'It sneezed! The sparks went everywhere. Run and catch them!' },
  walk: { title: 'Walk the light home', how: 'It only moves while you are near', line: 'The light got out! It is shy. Stay close and walk it home.' },
  thief: { title: 'It ate the light!', how: 'Take it back', line: 'Hey. HEY! That one ate the light! Get it back!' },
};
/** How near the light wants Wick, and how near a spark is caught. */
export const COMPANY = 7, CATCH = 1.9;
const KNOTS = 4, SPARKS = 5;
export class Task {
  way: Way; spots: (Spot & { got: boolean; foe: number })[] = []; /** Where the light walks. */ light: Spot | null = null; near = false; name = ''; private thief = 0; private full = 1; private speed = 1; private far = 1; private nav = new Nav(); private at = 0; private isle: Island;
  constructor(g: Game, t: Trial, isle: Island, seconds: number) {
    this.way = wayOf(t); this.isle = isle; const b = isle.beacon;
    if (this.way === 'knots' || this.way === 'sparks') { const n = this.way === 'knots' ? KNOTS : SPARKS; this.nav.fill(g.voxels, b.x + 2.5, isle.y + 0.5, b.z + 0.5, 20000); for (let k = 0; k < n; k++) { const q = this.place(g, 8, 23, k / n); this.spots.push({ ...q, got: false, foe: this.way === 'knots' ? g.spawn('knot', q.x, q.y, q.z).id : 0 }); } }
    if (typeof t !== 'string') { const q = g.openSpot(b.x + 0.5, b.z + 0.5, isle.y, 8, 14, 1, 6) ?? { x: b.x + 0.5, y: isle.y, z: b.z + 6.5 }, f = g.spawn(t.foe, q.x, q.y, q.z); g.giant(f, t.name, t.grow, t.hp); this.name = t.name; this.thief = f.id; this.full = f.max; }
    if (this.way === 'walk') { this.nav.fill(g.voxels, b.x + 2.5, isle.y + 0.5, b.z + 0.5, 20000); let best: Spot | null = null, want = 99; for (let k = 0; k < 24; k++) { const q = g.openSpot(b.x, b.z, isle.y, 14, 30, 0.6, 0), d = q ? this.nav.dist(q.x, q.y, q.z) : Infinity; if (q && Math.abs(d - 30) < want) { want = Math.abs(d - 30); best = q; } } this.light = best ?? { x: b.x + 0.5, y: isle.y, z: b.z + 9.5 }; this.far = Math.max(8, this.nav.dist(this.light.x, this.light.y, this.light.z)); if (!Number.isFinite(this.far)) this.far = 14; this.speed = this.far / (seconds * 0.8); }
  }
  /** Open ground that can be walked to, one in each slice round the beacon and not beside another. */
  private place(g: Game, r0: number, r1: number, slice: number): Spot { const b = this.isle.beacon; let best: Spot = { x: b.x + 0.5, y: this.isle.y, z: b.z + 5.5 }, score = -1; for (let k = 0; k < 40; k++) { const q = g.openSpot(b.x + 0.5, b.z + 0.5, this.isle.y, r0, r1, 1, 5); if (!q || this.nav.dist(q.x, q.y, q.z) === Infinity) continue; const apart = Math.min(12, ...this.spots.map((o) => Math.hypot(o.x - q.x, o.z - q.z))); let a = Math.atan2(q.z - b.z, q.x - b.x) / 6.2832 - slice; a = Math.abs(a - Math.round(a)); const s = apart - a * 4; if (s > score) { score = s; best = q; } } return best; }
  get got() { return this.spots.filter((q) => q.got).length; }
  /** Where Wick has to go next. */
  aim(g: Game): Spot | null { const p = g.player; if (this.way === 'thief') { const f = g.foes.find((q) => q.id === this.thief); return f ?? null; } if (this.light) return this.light; let best: Spot | null = null, d = 1e9; for (const q of this.spots) { const n = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (!q.got && n < d) { d = n; best = q; } } return best; }
  get text() { return this.way === 'knots' ? `Break the knots: ${this.got} of ${this.spots.length}` : this.way === 'sparks' ? `Catch the sparks: ${this.got} of ${this.spots.length}` : this.way === 'walk' ? this.near ? 'Walk the light home' : 'Go back to the light' : 'Get the light back'; }
  /** One step; says how far along it is, from 0 to 1. */
  step(g: Game, dt: number): number {
    const p = g.player;
    if (this.way === 'thief') { const f = g.foes.find((q) => q.id === this.thief); return f ? Math.min(0.99, 1 - f.hp / this.full) : 1; }
    if (this.light) {
      const q = this.light, b = this.isle.beacon; if (g.time > this.at) { this.at = g.time + 0.5; this.nav.fill(g.voxels, b.x + 2.5, this.isle.y + 0.5, b.z + 0.5, 20000); } this.near = Math.hypot(p.x - q.x, p.z - q.z) < COMPANY; const dx = b.x + 0.5 - q.x, dz = b.z + 0.5 - q.z, d = Math.hypot(dx, dz), left = this.nav.dist(q.x, q.y, q.z);
      if (d < 3.4) return 1; if (this.near) { const w = this.nav.way(q.x, q.y, q.z) ?? { x: dx / d, z: dz / d }; q.x += w.x * this.speed * dt; q.z += w.z * this.speed * dt; const y = g.voxels.floor(q.x, q.y + 1.6, q.z); if (y > 0) q.y += Math.max(-6 * dt, Math.min(6 * dt, y - q.y)); } return Math.min(0.99, 1 - (Number.isFinite(left) ? left : d) / this.far);
    }
    for (const q of this.spots) { if (q.got) continue; if (this.way === 'knots' ? g.foes.some((f) => f.id === q.foe) : Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > CATCH) continue; q.got = true; g.say({ t: 'caught', x: q.x, y: q.y, z: q.z }); if (this.way === 'sparks') g.boom(q.x, q.y + 1, q.z, 55, 6, 0, 0xffc23d); }
    return this.got / this.spots.length;
  }
}
