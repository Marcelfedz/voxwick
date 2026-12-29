/** The market, forever: each wave is bigger, quicker and tougher, and the island mends itself in between. */
import { SPARK } from './blocks.ts';
import { SORTS, type Kind } from './foe.ts';
import type { Game } from './game.ts';
import type { Offer } from './story.ts';
import { SX, SY } from './voxels.ts';
const COST: [Kind, number, number][] = [['nib', 1, 1], ['husk', 2, 1], ['seer', 3, 3], ['brute', 6, 4], ['skimmer', 3, 5], ['rimewing', 2, 6], ['chime', 4, 7], ['corsair', 3, 8], ['digger', 2, 9], ['drowned', 6, 10], ['trooper', 3, 11], ['sapper', 3, 12], ['warden', 6, 13], ['skitter', 2, 14], ['collector', 3, 15], ['lull', 3, 16], ['borer', 6, 17]]; const REST = 9, CROWD = 9;
export class Survival {
  private busy = false; wave = 0; score = 0; streak = 0; private streakAt = -9; rest = 3; queue: Kind[] = []; private next = 0; private whole: Uint8Array | null = null; private mend: number[] = []; seconds = 0;
  get times() { return 1 + Math.min(4, Math.floor(this.streak / 4)); }
  left(g: Game) { return this.queue.length + g.foes.length; }
  scored(g: Game, xp: number) { this.streak = g.time - this.streakAt < 4.5 ? this.streak + 1 : 1; this.streakAt = g.time; this.score += xp * 10 * this.times; }
  begin(g: Game) { this.whole = g.voxels.data.slice(); }
  /** Who comes in wave n, in the order they appear. */
  static band(n: number, rand: () => number) { let budget = 6 + n * 4; const out: Kind[] = []; while (budget > 0) { const can = COST.filter(([, c, from]) => c <= budget && n >= from), [k, c] = can[Math.floor(rand() * can.length)]; if ((c > 5 || k === 'chime') && out.filter((o) => o === k).length > n / 4) { budget--; continue; } out.push(k); budget -= c; } return out; }
  /** The forge stays open in the market; the fight waits while it is used. */ near: Offer | null = null; hold = 0;
  step(g: Game, dt: number, use = false) {
    const q = g.realm.forges[1], p = g.player; this.near = Math.hypot(q.x - p.x, q.z - p.z) < 3.4 && Math.abs(q.y - p.y) < 2 && !g.foes.length ? { t: 'forge', id: '1', label: 'use the forge', ...q } : null; this.hold = this.near && use ? this.hold + dt / 0.6 : 0; if (this.hold >= 1) { this.hold = 0; g.say({ t: 'forge' }); }
    const v = g.voxels, c = g.realm.islands[1]; this.seconds += dt; if (g.time - this.streakAt > 4.5) this.streak = 0;
    if (this.mend.length) for (let k = 0; k < 14 && this.mend.length; k++) { const i = this.mend.pop()!, y = i % SY, r = (i - y) / SY, x = r % SX, z = (r - x) / SX, near = (b: { x: number; y: number; z: number; r: number; h: number }) => Math.abs(b.x - x - 0.5) < b.r + 0.6 && Math.abs(b.z - z - 0.5) < b.r + 0.6 && b.y < y + 1 && b.y + b.h > y; if (near(g.player) || g.foes.some(near)) continue; v.set(x, y, z, this.whole![i]); }
    if (!this.busy) { this.rest -= dt; if (this.rest > 0) return; this.wave++; this.busy = true; this.queue = Survival.band(this.wave, () => g.rand()); this.rest = REST; g.fierce = Math.min(1.7, 1 + this.wave * 0.035); g.harsh = Math.min(2, 0.9 + this.wave * 0.05); g.tough = 1 + (this.wave - 1) * 0.07; if (this.wave === 2) g.learn('rattle'); if (this.wave === 4) g.learn('longlight'); if (this.wave === 6) g.learn('drum'); if (this.wave === 8) g.study('heft'); g.say({ t: 'wave', n: this.wave }); return; }
    if (this.queue.length && g.foes.length < CROWD && g.time > this.next) { const k = this.queue.shift()!; this.next = g.time + 0.55; const q = g.openSpot(c.x, c.z, c.y, 7, 22, SORTS[k].xp > 30 ? 1 : 0.5, 9); if (q) g.spawn(k, q.x, k === 'seer' || k === 'chime' || k === 'rimewing' || k === 'lull' ? q.y + 4 : q.y, q.z); else this.queue.push(k); }
    if (!this.queue.length && !g.foes.length) { this.busy = false; g.say({ t: 'cleared', n: this.wave }); this.score += this.wave * 100; g.spill(g.player.x, g.player.y + 1, g.player.z, 15 + this.wave * 5); g.player.hp = Math.min(g.player.max, g.player.hp + 30); const now = v.data, was = this.whole!; for (let i = 0; i < now.length; i++) if (now[i] !== was[i] && now[i] !== SPARK) this.mend.push(i); }
  }
}
