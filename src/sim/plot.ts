/** What the people of an island need before its beacon can burn. Every island asks for something of its own; `Plot` runs the list, one step at a time. */
import type { Kind } from './foe.ts';
import type { Game } from './game.ts';
import { Nav } from './nav.ts';
import type { Spot } from './realm.ts';
/** What someone says, and what Wick may ask them afterwards. */
export interface Talk { says: string[]; asks?: [string, string][] }
type Band = Partial<Record<Kind, number>>;
export type Look = 'valve' | 'furnace' | 'anchor' | 'lamp' | 'breaker' | 'lever' | 'chime' | 'signal' | 'oil' | 'core' | 'cell' | 'mail';
export type Step = { /** What the screen says. */ text: string; /** What Bit says when it begins. */ bit?: string; /** Who comes: with every spot worked, or when something is picked up or somebody set off. */ foes?: Band } & (
  | ({ do: 'talk'; who: string } & Talk)
  | { do: 'wake'; who: string[] }
  | { do: 'gather'; look: string; spots: Spot[] }
  | { do: 'work'; look: Look; label: string; spots: Spot[]; /** Seconds from the first to the last, or they all go back. */ secs?: number }
  | { do: 'carry'; look: Look; name: string; from: Spot; to: Spot }
  | { do: 'lead'; who: string; to: Spot }
  | { do: 'tune'; look: Look; spots: Spot[]; /** Notes in the last round. */ long: number });
/** One island's errand. */
export interface Chapter { name: string; steps: Step[] }
export const TONES = [0x5fe3ff, 0xffd34d, 0xff6ad5, 0x9be84a];
const far = (g: Game, q: Spot) => Math.hypot(g.player.x - q.x, (g.player.y - q.y) * 0.8, g.player.z - q.z);
export class Plot {
  n: number; steps: Step[]; got: boolean[] = []; until = 0; /** Where the thing to carry is, and whether Wick has it. */ load: Spot | null = null; held = false;
  /** The melody, how far the island or Wick has got in it, and which note sounds now. */ song: number[] = []; round = 0; at = 0; showing = false; private beat = 0; ring = -1; ringAt = -9;
  private nav = new Nav(); private navAt = 0; private began = false; /** Those who come for what is carried have come. */ private met = false; private shot = new Set<number>(); private called = 0;
  constructor(steps: Step[], n = 0) { this.steps = steps; this.n = n; }
  get step(): Step | null { return this.steps[this.n] ?? null; }
  get done() { return this.n >= this.steps.length; }
  text(g: Game) { const q = this.step; if (!q) return ''; const n = this.got.filter(Boolean).length, left = this.until ? `, ${Math.max(0, Math.ceil(this.until - g.time))} s` : ''; if (q.do === 'wake') return `${q.text}: ${q.who.filter((w) => g.story!.woken.has(w)).length} of ${q.who.length}`; if (q.do === 'gather' || q.do === 'work') return q.spots.length > 1 ? `${q.text}: ${n} of ${q.spots.length}${left}` : q.text; if (q.do === 'carry' && !this.held) return `Pick up ${q.name}`; if (q.do === 'tune') return this.showing ? 'Listen' : `${q.text}: ${this.at} of ${this.round}`; return q.text; }
  /** Starts the step again from its beginning, after a fall. */
  again() { this.began = false; this.held = false; this.until = 0; }
  private begin(g: Game) {
    const q = this.step!, s = g.story!; this.began = true; this.met = false; this.held = false; this.until = 0; this.load = null; this.got = 'spots' in q ? q.spots.map(() => false) : []; if (q.bit) s.speak('Bit', [q.bit]);
    if (q.do === 'carry') this.load = { ...q.from }; if (q.do === 'lead' && q.foes) this.send(g, q.foes); if (q.do === 'tune') { this.song = Array.from({ length: q.long }, (_, i) => Math.floor(g.rand() * q.spots.length + i) % q.spots.length); for (let i = 1; i < this.song.length; i++) if (this.song[i] === this.song[i - 1]) this.song[i] = (this.song[i] + 1) % q.spots.length; this.round = 2; this.play(g); }
  }
  private send(g: Game, who: Band) { const p = g.player; g.story!.send(g, who, p.x, p.z, 8, 15); }
  next(g: Game) { const was = this.step; this.n++; this.began = false; g.say({ t: 'errand', done: this.done }); g.gain(30); g.spill(g.player.x, g.player.y + 1, g.player.z, 6); if (was?.do === 'lead') g.story!.settle(was.who, was.to); g.say({ t: 'save' }); }
  /** Where to go now. */
  aim(g: Game): Spot | null {
    const q = this.step, s = g.story!; if (!q) return null; const near = (l: Spot[]) => l.reduce<Spot | null>((a, b) => !a || far(g, b) < far(g, a) ? b : a, null);
    if (q.do === 'talk') return s.where(q.who); if (q.do === 'wake') return near(q.who.filter((w) => !s.woken.has(w)).map((w) => s.where(w))); if (q.do === 'carry') return this.held ? q.to : this.load ?? q.from; if (q.do === 'lead') return far(g, s.where(q.who)) > 14 ? s.where(q.who) : q.to; if (q.do === 'tune') return this.showing ? near(q.spots) : q.spots[this.song[this.at]] && this.at === 0 ? near(q.spots) : near(q.spots); return near(q.spots.filter((_, i) => !this.got[i]));
  }
  /** What the G key does here for this step, if anything. */
  offer(g: Game): { id: string; label: string; quick?: boolean; at: Spot; reach: number } | null {
    const q = this.step; if (!q || !this.began) return null; if (q.do === 'work') { const i = q.spots.findIndex((o, k) => !this.got[k] && far(g, o) < 2.6); return i < 0 ? null : { id: `w${i}`, label: q.label, at: q.spots[i], reach: 2.6 }; }
    if (q.do === 'carry') return this.held ? { id: 'down', label: `put ${q.name} down`, at: this.load!, reach: 9 } : this.load && far(g, this.load) < 2.6 ? { id: 'up', label: `pick up ${q.name}`, at: this.load, reach: 2.6 } : null;
    if (q.do === 'tune' && !this.showing) { const i = q.spots.findIndex((o) => far(g, o) < 2.4); return i < 0 ? null : { id: `n${i}`, label: 'ring it', quick: true, at: q.spots[i], reach: 2.4 }; } return null;
  }
  act(g: Game, id: string) {
    const q = this.step; if (!q) return; if (q.do === 'work') { const i = +id.slice(1), o = q.spots[i]; this.got[i] = true; if (q.secs && !this.until) this.until = g.time + q.secs; g.say({ t: 'did', look: q.look, ...o }); if (q.foes && !this.got.every(Boolean)) this.send(g, q.foes); }
    if (q.do === 'carry') { if (id === 'up') { this.held = true; g.say({ t: 'lift' }); if (q.foes && !this.met) { this.met = true; this.send(g, q.foes); } } else this.drop(g); } if (q.do === 'tune') this.note(g, +id.slice(1));
  }
  /** Puts down what Wick carries, on firm ground. */
  drop(g: Game) { if (!this.held) return; const p = g.player, y = g.voxels.floor(p.x, p.y + 0.5, p.z); this.held = false; this.load = y > 0 ? { x: p.x, y, z: p.z } : { ...p.safe }; g.say({ t: 'land', power: 0.6 }); }
  private play(g: Game) { this.showing = true; this.at = 0; this.beat = g.time + 0.9; }
  private sound(g: Game, k: number, by: 'isle' | 'you' | 'bad') { const q = this.step; if (q?.do !== 'tune') return; this.ring = k; this.ringAt = g.time; g.say({ t: 'note', k, by, ...q.spots[k] }); }
  private note(g: Game, k: number) { if (this.showing || g.time - this.ringAt < 0.3) return; if (k !== this.song[this.at]) { this.sound(g, k, 'bad'); this.play(g); return; } this.sound(g, k, 'you'); if (++this.at < this.round) return; if (this.round >= this.song.length) { this.next(g); return; } this.round++; this.play(g); }
  run(g: Game, dt: number) {
    const q = this.step, s = g.story!, p = g.player; if (!q) return; if (!this.began) this.begin(g);
    if (this.until && g.time > this.until) { this.until = 0; this.got = this.got.map(() => false); g.say({ t: 'slip' }); }
    if (q.do === 'wake' && q.who.every((w) => s.woken.has(w))) this.next(g);
    if (q.do === 'gather') q.spots.forEach((o, i) => { if (!this.got[i] && Math.hypot(p.x - o.x, p.y + 0.3 - o.y, p.z - o.z) < 1.8) { this.got[i] = true; g.say({ t: 'did', look: 'chime', ...o }); } });
    if ((q.do === 'gather' || q.do === 'work') && this.got.every(Boolean)) { this.next(g); return; }
    if (q.do === 'carry') { if (this.held) this.load = { x: p.x, y: p.y, z: p.z }; if (this.held && far(g, q.to) < 3) { this.held = false; g.say({ t: 'did', look: q.look, ...q.to }); this.next(g); } return; }
    if (q.do === 'lead') { const o = s.where(q.who), d = Math.hypot(p.x - o.x, p.z - o.z); if (far(g, q.to) < 12 && Math.hypot(o.x - q.to.x, o.z - q.to.z) < 3.4) { this.next(g); return; } if (d > 2.8 && d < 24) { if (g.time > this.navAt) { this.navAt = g.time + 0.35; if (p.ground) this.nav.fill(g.voxels, p.x, p.y, p.z, 9000); } const w = this.nav.way(o.x, o.y, o.z); if (w) { const v = d > 7 ? 7.4 : 5.6; o.x += w.x * v * dt; o.z += w.z * v * dt; const y = g.voxels.floor(o.x, o.y + 1.3, o.z); if (y > 0) o.y += Math.max(-9 * dt, Math.min(9 * dt, y - o.y)); } } else if (d >= 24 && g.time > this.called) { this.called = g.time + 12; s.speak(s.folk(q.who).name, ['Wait for me!']); } return; }
    if (q.do === 'tune') { if (this.showing) { if (g.time > this.beat) { if (this.at < this.round) { this.sound(g, this.song[this.at++], 'isle'); this.beat = g.time + 0.62; } else { this.showing = false; this.at = 0; } } return; } for (const b of g.bolts) if (b.mine && !this.shot.has(b.id)) q.spots.forEach((o, k) => { if (Math.hypot(b.x - o.x, b.y - o.y - 1.3, b.z - o.z) < 1.35 && !this.shot.has(b.id)) { this.shot.add(b.id); b.life = 0; this.note(g, k); } }); }
  }
}
/** A conversation. The world waits while it goes on. `picks` appear after the last page. */
export interface Chat { id: string; name: string; pages: string[]; page: number; picks: string[] | null; cur: number; /** Questions already asked. */ asked: Set<number>; talk: Talk; /** This is what the island's errand was waiting for. */ key: boolean; /** Wick has heard what their job is, and has taken it. */ told: boolean; job: boolean; fresh: boolean; held: boolean; t: number }
