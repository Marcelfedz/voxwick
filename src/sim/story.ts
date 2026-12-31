/** A world played as a story: beacons to light, people to wake, jobs, treasure and a guardian. What it says comes from the realm. */
import { AIR, SPARK } from './blocks.ts';
import type { Hand } from './arms.ts';
import { SORTS, type Foe, type Kind } from './foe.ts';
import { SPELLS, type Spell } from './spells.ts';
import type { Bolt, Game } from './game.ts';
import { bridgeBlocks, BRIDGE_BLOCK, type Chest, type Folk, type Job, type Line, type Prize, type Realm, type Spot } from './realm.ts';
import { ASKS } from './people.ts';
import { Routes } from './routes.ts';
import { Plot, type Chat, type Talk } from './plot.ts';
import { idle, type Input } from './player.ts';
import { SAYS, Task as Rite, wayOf } from './trials.ts';
/** How near one has to stay to a beacon that is catching. */
export const NEAR = 13;
/** What is kept of a world between visits. */
export interface Past { /** Best time on each sky route. */ routes?: Record<string, number>; /** Steps done of the errand on this island. */ step?: number; zone: number; prisms: number[]; chests: string[]; folk: string[]; jobs: string[]; done: boolean; seconds: number; falls: number; best: number }
export const newPast = (): Past => ({ zone: 0, prisms: [], chests: [], folk: [], jobs: [], done: false, seconds: 0, falls: 0, best: 0 });
/** A job being done now. */
export interface Task { job: Job; spots: Spot[]; got: boolean[]; /** When it runs out; 0 without a limit. */ until: number; foe: number }
/** What the G key would do here. */
export interface Offer { t: 'beacon' | 'folk' | 'chest' | 'forge' | 'plot'; /** Cannot be done yet; the label says why. */ no?: boolean; quick?: boolean; id: string; label: string; x: number; y: number; z: number }

/** What the smith says the first time in each world. */
const NELL = [['A light! Good. I am Nell. The Hush missed me, I was asleep inside a boiler.', 'I was an Engine. Bring me coins and I will make that Spark of yours hit like it means it.'], ['Followed the light. My tongs froze to my gloves, but the forge is hot. Come and warm your hands.'], ['A whole freighter to pick apart! Do not tell the captain. What are we making better today?'], ['Hung upside down and still open for business. Hold on to your coins, they fall towards the ceiling. ...No? Good. What will it be?']];
const AIRY = (k: Kind) => k === 'seer' || k === 'chime' || k === 'rimewing' || k === 'lull';
export class Story {
  realm: Realm; past: Past; zone = 0; lit = 0; charge = 0; lighting = false; clock = 0; band = 0; entered = -1; lines: { line: Line; until: number }[] = []; building: Spot[] = []; falls = 0; won = false; wonAt = 0; boss = 0; bossDone = false; seconds = 0;
  prisms: Set<number>; chests: Set<string>; woken: Set<string>; jobs: Set<string>; tasks: Task[] = []; near: Offer | null = null; hold = 0; ambush = ''; private told = new Set<string>(); private rail: number[] = []; private half = false; /** The guardian has already made its entrance. */ private met = false; private tight = false;
  /** What it takes to light this beacon, when it is not only waiting. */ rite: Rite | null = null; private aimed: Spot | null = null;
  routes: Routes;
  /** The errand of this island, and the conversation going on. */ plot: Plot; chat: Chat | null = null; /** People who are not where they fell asleep. */ private moved = new Map<string, Spot>();
  clockAt = 0; /** How much of the guardian is left; a fall gives back only a little. */ left = 1; private gift = 0; spots: { prisms: Spot[]; chests: Chest[]; folk: Folk[] };
  constructor(r: Realm, past: Past = newPast()) { this.realm = r; this.past = past; this.prisms = new Set(past.prisms); this.chests = new Set(past.chests); this.woken = new Set(past.folk); this.jobs = new Set(past.jobs); this.spots = { prisms: r.prisms, chests: r.chests, folk: r.folk }; this.plot = new Plot(r.plot[past.zone]?.steps ?? [], past.step ?? 0); this.plotOf = past.zone; this.routes = new Routes(r.routes, past.routes); }
  /** What to keep. */
  keep(): Past { return { routes: this.routes.best, step: this.won ? 0 : this.plot.n, zone: this.won ? 0 : this.zone, prisms: [...this.prisms], chests: [...this.chests], folk: [...this.woken], jobs: [...this.jobs], done: this.past.done || this.won, seconds: this.won ? 0 : this.seconds, falls: this.won ? 0 : this.falls, best: this.won ? Math.min(this.past.best || 1e9, this.seconds) : this.past.best }; }
  folk(id: string) { return this.realm.folk.find((f) => f.id === id)!; }
  /** Where someone is now. */
  where(id: string): Spot { let q = this.moved.get(id); if (!q) { const f = this.folk(id); q = { x: f.x, y: f.y, z: f.z }; this.moved.set(id, q); } return q; }
  private plotOf: number; /** Zones can change from outside; the errand follows. */ private sync() { if (this.plotOf === this.zone) return; this.plotOf = this.zone; this.plot = new Plot(this.realm.plot[this.zone]?.steps ?? []); }
  /** Everything done here but the beacon. */ ready() { this.sync(); this.plot.n = this.plot.steps.length; }
  settle(id: string, to: Spot) { const q = this.where(id); if (Math.hypot(q.x - to.x, q.z - to.z) > 6) Object.assign(q, { x: to.x, y: to.y, z: to.z }); }
  get last() { return this.realm.islands.length - 1; }
  get isle() { return this.realm.islands[Math.min(this.last, this.zone)]; }
  get goal() { const i = this.isle, a = this.aimed ?? this.errand; if (a) return { x: a.x, y: a.y + 2.4, z: a.z }; return { x: i.beacon.x + 0.5, y: i.y + 2.4, z: i.beacon.z + 0.5 }; }
  get task() { if (this.won) return ''; if (this.zone === this.last && !this.bossDone) return this.boss ? this.realm.boss.task : `Cross to ${this.isle.name}`; if (this.lighting) return this.rite?.text ?? 'Stay close to the beacon'; return this.entered < this.zone ? `Cross to ${this.isle.name}` : this.due ?? 'Light the beacon'; }
  private errand: Spot | null = null; private due: string | null = null; /** The name of what this island is about. */ get chapter() { return this.won || this.entered < this.zone ? '' : this.realm.plot[this.zone]?.name ?? ''; }
  tell(k: string, again = false) { const list = this.realm.lines[k]; if (!list || (this.told.has(k) && !again)) return; this.told.add(k); if (k !== 'shoot' && k !== 'folk' && this.lines.length) { this.lines.length = this.lines[0].until ? 1 : 0; if (this.lines[0]) this.lines[0].until = Math.min(this.lines[0].until, this.clock + 0.5); } /* what happens now matters more than what was left to say */ for (const line of list) this.lines.push({ line, until: 0 }); }
  speak(who: string, texts: string[]) { this.lines = []; texts.forEach((text, i) => this.lines.push({ line: { id: `${who}${i}`, who, text }, until: 0 })); }
  /** Starts from a beacon that was lit on another day. */
  resume(g: Game) { const n = Math.min(this.past.zone, this.last); this.seconds = this.past.seconds; this.falls = this.past.falls; if (!n) return; for (let k = 0; k < n; k++) for (const q of bridgeBlocks(this.realm.bridges[k])) this.plank(g, q); this.zone = this.lit = n; this.entered = n - 1; for (const k of ['start', 'shoot', 'folk', 'beacon', 'lighting']) this.told.add(k); this.stand(g); }
  private plank(g: Game, q: Spot) { if (g.voxels.solid(q.x, q.y, q.z)) return false; g.voxels.set(q.x, q.y, q.z, BRIDGE_BLOCK); for (let j = 1; j < 4; j++) if (g.voxels.get(q.x, q.y + j, q.z)) g.voxels.set(q.x, q.y + j, q.z, AIR); return true; }

  step(g: Game, dt: number, use: boolean) {
    const p = g.player, r = this.realm, isle = this.isle, b = { x: isle.beacon.x + 0.5, z: isle.beacon.z + 0.5 }, d = Math.hypot(p.x - b.x, p.z - b.z), last = this.zone === this.last; if (!this.won) this.seconds += dt; this.clock += dt; this.sync();
    if (this.lines.length) { const q = this.lines[0]; if (!q.until) { q.until = this.clock + 1.6 + q.line.text.length * 0.052; g.say({ t: 'line', line: q.line }); } else if (this.clock > q.until) { this.lines.shift(); if (!this.lines.length) g.say({ t: 'hush' }); } }
    if (this.building.length) for (let i = 0; i < 2 && this.building.length; i++) { const q = this.building.shift()!; if (this.plank(g, q) && i === 0) g.say({ t: 'plank', ...q }); }
    r.prisms.forEach((q, i) => { if (!this.prisms.has(i) && Math.hypot(p.x - q.x, p.y + 0.8 - q.y, p.z - q.z) < 1.5) { this.prisms.add(i); g.say({ t: 'prism', n: this.prisms.size }); g.gain(60); g.spill(q.x, q.y, q.z, 15); g.say({ t: 'save' }); } });
    if (this.entered === this.zone && !this.lighting && !this.won) this.plot.run(g, dt); this.errand = this.entered === this.zone && !this.lighting ? this.plot.aim(g) : null; this.due = this.plot.done ? null : this.plot.text(g);
    this.trains(g); this.side(g, dt, use, d);
    if (this.won) return;
    // the next island is not there yet for whoever jumps or glides across: the wind brings them back
    const next = this.zone < this.last ? r.islands[this.zone + 1] : null; if (next && this.routes.on < 0 && Math.hypot((p.x - next.x) / next.rx, (p.z - next.z) / next.rz) < 1.1) { const y = g.voxels.floor(b.x, isle.y + 2, b.z + 2.6); Object.assign(p, { x: b.x, y, z: b.z + 2.6, vx: 0, vy: 0, vz: 0, dash: 0, launched: 0, safe: { x: b.x, y, z: b.z + 2.6 } }); this.speak('Bit', ['The wind says no. It wants its beacon first.']); g.say({ t: 'fell' }); }
    if (this.entered < this.zone && Math.abs(p.z - isle.z) < isle.rz - 1 && Math.abs(p.x - isle.x) < isle.rx) {
      this.entered = this.zone; g.say({ t: 'enter', name: isle.name }); this.tell(this.zone === 0 ? 'start' : last ? 'boss' : `arrive${this.zone}`);
      if (last) { const m = g.spawn(r.boss.kind, r.boss.at.x, r.boss.at.y, r.boss.at.z); m.hp = m.max * this.left; if (this.left < 0.66) m.phase = 1; if (this.left < 0.33) m.phase = 2; m.second = this.left < 0.5; this.boss = m.id; if (!this.met) { this.met = true; m.left = 3.4; if (m.kind === 'mortar') { m.y += 17; m.born -= 9; } g.show('enter', m, 4.6); } this.gift = Math.ceil(this.left * 8) - 1; } else if (this.zone) this.guards(g);
    }
    if (this.zone === 0 && this.entered === 0 && !this.told.has('shoot') && p.z < r.start.z - 4.5) { this.tell('shoot'); this.guards(g); }
    if (this.zone === 0 && d < 9) this.tell('beacon');
    if (last && !this.bossDone) {
      const f = g.foes.find((q) => q.id === this.boss); if (f) { this.left = f.hp / f.max; if (this.left * 8 < this.gift) { this.gift--; const a = g.rand() * 6.28; g.hearts.push({ x: p.x + Math.cos(a) * 5, y: p.y + 4, z: p.z + Math.sin(a) * 5, vy: 3, until: g.time + 16 }); g.say({ t: 'heart', taken: false }); } } if (f && f.hp < f.max * 0.5 && !this.half) { this.half = true; this.tell('half'); }
      if (this.boss && !f) { this.bossDone = true; this.clear(g); this.tell('free'); } return;
    }
    if (!this.lighting) return;
    if (this.rite) { this.clockAt += dt; this.charge = this.rite.step(g, dt); this.aimed = this.rite.aim(g); } else if (d < NEAR) { this.clockAt += dt; this.charge = Math.min(1, this.clockAt / r.lighting[this.zone]); }
    const bands = r.bands[this.zone]; if (this.band < bands.length && (this.clockAt >= bands[this.band].after * (this.rite ? 0.7 : 1) || (this.rite && this.charge * 0.95 > this.band / bands.length))) /* whoever is quick meets them sooner, not fewer */ this.send(g, bands[this.band++].who, isle.beacon.x, isle.beacon.z);
    if (this.charge >= 1) this.light(g);
  }
  /** The trains keep running wherever Wick is, lit or not. */
  private trains(g: Game) { const p = g.player; this.realm.rails?.forEach((q, i) => { const isle = this.realm.islands[q.zone]; if (g.film || Math.abs(p.z - isle.z) > isle.rz + 3) { this.rail[i] = this.clock + q.first; return; } if (this.clock < (this.rail[i] ??= this.clock + q.first)) return; this.rail[i] = this.clock + q.every; const a = q.dir > 0 ? -2 : 98; g.trains.push({ look: 'train', axis: q.axis, lane: q.lane, half: 1.5, y: q.y, dir: q.dir, a, b: 96 - a, pos: a, long: 13, speed: 27, born: g.time, at: g.time + 1.9, dmg: 22, hit: [] }); g.say({ t: 'horn', x: p.x + (q.axis === 'x' ? -q.dir * 14 : 0), z: q.axis === 'x' ? q.lane : p.z - q.dir * 14, look: 'train' }); }); }
  private clear(g: Game) { for (const q of [...g.foes]) g.wound(q, 1e5, false, q.x, q.y, q.z, true); g.clearAir(); }

  // ---- people, jobs and chests
  private side(g: Game, dt: number, use: boolean, d: number) {
    const p = g.player, r = this.realm, far = (q: Spot) => Math.hypot(p.x - q.x, (p.y - q.y) * 0.8, p.z - q.z), isleAt = this.isle.beacon, calm = !g.foes.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 13 && f.kind !== 'dummy'); let best = 3.2, at: Offer | null = null; const now = this.entered === this.zone ? this.plot.step : null, key = now?.do === 'talk' ? now.who : '';
    if (!this.lighting && !this.won && d < 4.2 && !(this.zone === this.last && !this.bossDone) && this.entered === this.zone) { best = 1.7; at = { t: 'beacon', id: '', no: !this.plot.done, label: this.plot.done ? 'light the beacon' : `Not yet. ${this.plot.text(g)}`, x: isleAt.x + 0.5, y: this.isle.y + 2.4, z: isleAt.z + 0.5 }; }
    for (const f of r.folk) { const q = this.where(f.id); const due = key === f.id && far(q) < 3.4 ? far(q) - 9 : far(q); if (this.lighting || due >= best) continue; best = due; /* whoever the island is waiting for goes before anyone else */ at = { t: 'folk', id: f.id, no: !calm, label: calm ? this.woken.has(f.id) ? `talk to ${f.name}` : 'wake them' : 'Not with the Hush so close', ...q }; }
    for (const c of r.chests) if (!this.chests.has(c.id) && this.ambush !== c.id && far(c) < Math.min(best, 2.4)) { best = far(c); at = { t: 'chest', id: c.id, no: c.lock === 'prisms' && this.prisms.size < r.prisms.length, label: c.lock === 'prisms' && this.prisms.size < r.prisms.length ? `It needs ${r.prisms.length - this.prisms.size} more prisms` : 'open the chest', x: c.x, y: c.y, z: c.z }; }
    for (const [i, q] of r.forges.entries()) { const d = far(q); if (i >= this.lit || d > 9) continue; if (!this.told.has('nell') && !this.lines.length && !g.foes.length) { this.told.add('nell'); this.speak('Nell', NELL[r.number - 1] ?? NELL[0]); } if (d < Math.min(best, 3.4) && !g.foes.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 14)) { best = d; at = { t: 'forge', id: `${i}`, label: 'use the forge', ...q }; } }
    if (!this.lighting && this.entered === this.zone) { const o = this.plot.offer(g); if (o && (!this.plot.held || at?.t !== 'beacon')) at = { t: 'plot', id: o.id, label: o.label, quick: o.quick, ...o.at }; }
    if (at?.id !== this.near?.id || at?.t !== this.near?.t) this.hold = 0; this.near = at; if (this.zone === 0 && at?.t === 'folk') this.tell('folk');
    if (at && use && !at.no && !this.stale) this.hold += dt / (at.quick ? 0.12 : 0.6); else this.hold = Math.max(0, this.hold - dt * 3); if (!this.lighting) this.charge = at?.t === 'beacon' ? Math.min(1, this.hold) : 0;
    if (!use) this.stale = false;
    if (at && this.hold >= 1) { this.hold = 0; this.stale = at.t === 'plot' || at.t === 'folk'; if (at.t === 'plot') this.plot.act(g, at.id); if (at.t === 'forge') g.say({ t: 'forge' }); if (at.t === 'beacon') { this.charge = 0; this.lighting = true; this.band = 0; this.clockAt = 0; const trial = r.trials[this.zone], way = wayOf(trial); this.rite = way === 'hold' ? null : new Rite(g, trial, this.isle, r.lighting[this.zone]); this.aimed = this.rite?.aim(g) ?? null; g.say({ t: 'kindle', way }); if (this.rite) this.speak('Bit', [SAYS[way].line, ...(this.zone ? [] : r.lines.lighting.map((q) => q.text))]); else if (this.zone === 0) this.tell('lighting'); } if (at.t === 'folk') this.meet(g, at.id); if (at.t === 'chest') { const c = r.chests.find((q) => q.id === at.id)!; if (c.lock === 'ambush') { this.ambush = c.id; g.say({ t: 'ambush', name: c.name }); this.ring(g, c); } else this.open(g, c); } }
    if (this.ambush && this.tight && !g.foes.some((f) => f.name === 'ambush')) { const c = r.chests.find((q) => q.id === this.ambush)!; this.ambush = ''; this.tight = false; this.open(g, c); }
    for (const t of [...this.tasks]) this.work(g, t);
  }
  private ring(g: Game, c: Chest) { const [shot, bite, heavy, other] = this.realm.cast, who: Kind[] = [shot, bite, bite, shot, other, ...(this.zone > 1 ? [heavy] : [])]; this.tight = true; for (const k of who) { const q = g.openSpot(c.x, c.z, Math.floor(c.y), 5, 14, SORTS[k].xp > 30 ? 1 : 0.5, 5); if (q) g.spawn(k, q.x, AIRY(k) ? q.y + 4 : q.y, q.z).name = 'ambush'; } }
  private open(g: Game, c: Chest) { this.chests.add(c.id); g.say({ t: 'chest', x: c.x, y: c.y, z: c.z, name: c.name, prize: c.prize }); g.gain(40); g.spill(c.x, c.y + 0.6, c.z, 45); this.pay(g, c.prize); }
  private pay(g: Game, prize: Prize) { g.win(prize); g.say({ t: 'save' }); }
  /** The key has to come up before it counts again. */ private stale = false;
  // ---- conversations
  /** Wakes someone if they sleep, and starts to talk. */
  meet(g: Game, id: string) {
    const f = this.folk(id), first = !this.woken.has(id), q = this.plot.step, key = this.entered === this.zone && q?.do === 'talk' && q.who === id, talk: Talk = key ? { says: q.says, asks: q.asks ?? ASKS[id] } : { says: first ? f.says : [f.after], asks: ASKS[id] }, at = this.where(id);
    if (first) { this.woken.add(id); g.say({ t: 'wake', ...at, name: f.name }); g.gain(25); } this.lines = []; g.say({ t: 'hush' }); this.plot.drop(g); this.chat = { id, name: f.name, pages: talk.says, page: 0, picks: null, cur: 0, asked: new Set(), talk, key, told: first && !key, job: false, fresh: true, held: true, t: 0 }; Object.assign(g.player, { vx: 0, vz: 0 });
  }
  /** What can still be asked, then the job, then goodbye. */
  private picks(c: Chat): { label: string; ask?: number; job?: boolean }[] { const f = this.folk(c.id), l: { label: string; ask?: number; job?: boolean }[] = (c.talk.asks ?? []).map(([label], ask) => ({ label, ask })).filter((q) => !c.asked.has(q.ask)); if (f.job && !this.jobs.has(f.job) && !this.tasks.some((t) => t.job.id === f.job)) { const j = this.realm.jobs.find((q) => q.id === f.job)!; l.unshift({ label: c.told ? 'Yes, I will do it' : `Do you need anything else? (${j.name})`, job: true }); } l.push({ label: f.job && c.told && l.some((q) => q.job) ? 'Not now' : 'I have to go' }); return l; }
  /** One step of a conversation. G, a click or space goes on; numbers, or W and S, choose. */
  converse(g: Game, i: Input): Input {
    const c = this.chat!, f = this.where(c.id), p = g.player, press = i.use || i.fire || i.jump, go = press && !c.held, move = i.mz ? -Math.sign(i.mz) : 0; c.t += 1 / 60; let a = Math.atan2(-(f.x - p.x), -(f.z - p.z)) - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); p.yaw += a * 0.14; { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 0.01, x = p.x + dx / d * 0.05, z = p.z + dz / d * 0.05; if (d < 2.5 && g.voxels.free(x, p.y, z, p.r, p.h) && g.voxels.floor(x, p.y + 0.2, z) === Math.round(p.y)) { p.x = x; p.z = z; } } p.pitch += (Math.atan2(f.y + 0.78 - p.y - p.eye, Math.hypot(f.x - p.x, f.z - p.z)) - p.pitch) * 0.14;
    if (c.fresh) { c.fresh = false; g.say({ t: 'chat', who: c.name, text: c.pages[c.page] }); } c.held = press || !!move;
    if (c.picks) { const n = i.swap >= 1 && i.swap <= c.picks.length ? i.swap - 1 : go ? c.cur : -1; if (move && !this.moving) c.cur = (c.cur + move + c.picks.length) % c.picks.length; this.moving = !!move; if (n < 0) return idle(); const q = this.picks(c)[n], f0 = this.folk(c.id); if (q.ask !== undefined) { c.asked.add(q.ask); g.say({ t: 'ask' }); Object.assign(c, { pages: [c.talk.asks![q.ask][1]], page: 0, picks: null, cur: 0, fresh: true }); return idle(); } if (q.job && !c.told) { Object.assign(c, { pages: f0.says.slice(1), page: 0, picks: null, cur: 0, fresh: true, told: true, job: true }); return idle(); } this.end(g, c, !!q.job); return idle(); }
    if (go && c.t > 0.25) { if (c.page < c.pages.length - 1) { c.page++; c.fresh = true; } else if (c.job) this.end(g, c, true); else c.picks = this.picks(c).map((q) => q.label); } return idle();
  }
  private end(g: Game, c: Chat, job: boolean) { this.chat = null; this.stale = true; g.arms.held = true; g.say({ t: 'bye' }); if (job) this.accept(g, this.realm.jobs.find((j) => j.id === this.folk(c.id).job)!); if (c.key) this.plot.next(g); else g.say({ t: 'save' }); }
  private moving = false;
  private told2 = 0;
  accept(g: Game, job: Job) {
    const spots = job.spots.map((q) => ({ x: q.x, y: q.y || g.voxels.floor(q.x, 47, q.z), z: q.z })), t: Task = { job, spots, got: spots.map(() => false), until: job.time ? g.time + job.time + 4 : 0, foe: 0 }; this.tasks.push(t); g.say({ t: 'job', job });
    if (job.foe) { const q = spots[0], f = g.spawn(job.foe.kind, q.x, q.y, q.z); g.giant(f, job.foe.name, job.foe.grow, job.foe.hp); t.foe = f.id; }
  }
  private work(g: Game, t: Task) {
    const p = g.player, k = t.job.kind, n = t.got.filter(Boolean).length;
    if (t.until && g.time > t.until) { this.tasks = this.tasks.filter((q) => q !== t); g.say({ t: 'late', job: t.job }); return; }
    if (k === 'gather') t.spots.forEach((q, i) => { if (!t.got[i] && Math.hypot(p.x - q.x, p.y + 0.3 - q.y, p.z - q.z) < 1.7) this.tick(g, t, i); });
    if (k === 'race' && n < t.spots.length) { const q = t.spots[n]; if (Math.hypot(p.x - q.x, p.y + 0.9 - q.y, p.z - q.z) < 2.6) this.tick(g, t, n); }
    if (k === 'light') for (const b of g.bolts) if (b.mine) t.spots.forEach((q, i) => { if (!t.got[i] && Math.hypot(b.x - q.x, b.y - q.y - 0.8, b.z - q.z) < 1.25) { if (!b.spell) { if (this.clock > this.told2) { this.told2 = this.clock + 8; g.say({ t: 'cold' }); } return; } b.life = 0; this.tick(g, t, i); } });
    if (k === 'hunt' && t.foe && !g.foes.some((f) => f.id === t.foe)) { t.foe = 0; this.tick(g, t, 0); }
    if (t.got.every(Boolean)) { this.tasks = this.tasks.filter((q) => q !== t); this.jobs.add(t.job.id); g.gain(80); g.spill(p.x, p.y + 1, p.z, 60); this.speak('Bit', [t.job.done]); g.say({ t: 'done', job: t.job }); this.pay(g, t.job.prize); }
  }
  private tick(g: Game, t: Task, i: number) { t.got[i] = true; g.say({ t: 'item', job: t.job, n: t.got.filter(Boolean).length, of: t.got.length, ...t.spots[i] }); }
  /** A cast that ends near a cold lantern lights it. */
  spark(g: Game, b: Bolt) { if (!b.spell) return; for (const t of this.tasks) if (t.job.kind === 'light') t.spots.forEach((q, i) => { if (!t.got[i] && Math.hypot(b.x - q.x, b.y - q.y - 0.8, b.z - q.z) < 1.5) this.tick(g, t, i); }); }

  // ---- beacons
  private guards(g: Game) { for (const [k, x, z] of this.realm.guards[this.zone]) this.put(g, k, x + 0.5, z + 0.5); }
  put(g: Game, k: Kind, x: number, z: number): Foe | null { const y = g.voxels.floor(x, this.isle.y + 5, z); return y > 0 ? g.spawn(k, x, AIRY(k) ? y + 4 : y, z) : null; }
  /** Newcomers rise in a ring round the beacon, on open ground and never next to Wick. */
  send(g: Game, who: Partial<Record<Kind, number>>, cx: number, cz: number, r0 = 9, r1 = 16) { for (const [k, n] of Object.entries(who) as [Kind, number][]) for (let i = 0; i < n; i++) { const q = g.openSpot(cx, cz, this.isle.y, r0, r1, SORTS[k].xp > 30 ? 1 : 0.5, 6); if (q) g.spawn(k, q.x, AIRY(k) ? q.y + 4 : q.y, q.z); } }
  light(g: Game) {
    const n = this.zone, isle = this.realm.islands[n], end = n === this.last; const gift = this.realm.gifts[n]; g.say({ t: 'lit', n, x: isle.beacon.x + 0.5, y: isle.y, z: isle.beacon.z + 0.5 }); this.lit++; this.zone++; this.sync(); this.lighting = false; this.charge = 0; this.rite = this.aimed = null; g.player.hp = g.player.max; g.spare = g.mods.revive;
    this.clear(g); if (!end) this.building.push(...bridgeBlocks(this.realm.bridges[n])); if (gift) { if (gift in SPELLS) g.study(gift as Spell); else g.learn(gift as Hand); }
    this.tell(end ? 'end' : `lit${n}`); if (end) { this.won = true; this.wonAt = this.clock; g.study(this.realm.spell); g.say({ t: 'won' }); } g.say({ t: 'save' });
  }
  /** After a fall: back to the last beacon, with everything on this island as it was. */
  again(g: Game) {
    this.falls++; this.routes.leave(); this.chat = null; this.plot.again(); this.left = Math.min(1, this.left + 0.12); const n = this.zone; g.foes = []; g.bolts = []; g.quakes = []; g.marks = []; g.sweeps = []; g.trains = []; g.film = null; g.wells = []; g.gardens = []; g.down = false; g.spare = g.mods.revive; this.entered = n - 1; this.lighting = false; this.charge = 0; this.rite = this.aimed = null; this.hold = 0; this.boss = 0; this.half = false; this.tasks = []; this.ambush = ''; this.tight = false; this.stand(g);
    for (const w of g.walls) if (g.voxels.get(w.x, w.y, w.z) === SPARK) g.voxels.set(w.x, w.y, w.z, AIR); g.walls = []; if (n === 0) this.told.delete('shoot'); this.lines = []; this.tell('fallen', true); while (this.building.length) this.plank(g, this.building.shift()!);
  }
  private stand(g: Game) { const n = this.zone, at = n ? this.realm.islands[n - 1] : null, s = this.realm.start, p = g.player; Object.assign(p, at ? { x: at.beacon.x + 0.5, y: at.y, z: at.beacon.z + (n === this.last ? 2.6 : -2.2) } : { x: s.x, y: s.y, z: s.z }, { vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: p.max, dash: 0, slide: 0, launched: 0 }); p.y = Math.max(p.y, g.voxels.floor(p.x, p.y + 4, p.z)); p.safe = { x: p.x, y: p.y, z: p.z }; }
}
