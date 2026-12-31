/** The whole game without pictures. One call to `step` is a sixtieth of a second; what happened comes out in `events`. */
import { CHARGE, CLOSE, FAR, GUNS, MANA, newArms, ORDER, spread, type Hand } from './arms.ts';
import { AIR, ICE, KINDS, SPARK, STEM } from './blocks.ts';
import { COST, STRONGER, TOOLS, TOP, type Tool } from './forge.ts';
import { makeFoe, SONG, SORTS, strike, think, type Foe, type Kind } from './foe.ts';
import { Nav } from './nav.ts';
import { AFTER, need, skill, SKILLS, type Skill } from './skills.ts';
import { idle, newPlayer, walk, type Input, type Moved, type Player } from './player.ts';
import type { Job, Line, Prize, Realm } from './realm.ts';
import { realm } from './realms.ts';
import { relic, type Relic } from './relics.ts';
import { BOOK, SPELLS, type Spell } from './spells.ts';
import { Story, type Past } from './story.ts';
import type { Look } from './plot.ts';
import type { Route } from './routes.ts';
import type { Way } from './trials.ts';
import { Survival } from './survival.ts';
import type { Broken, Voxels } from './voxels.ts';
/** Guardians cannot be frozen or thrown. */
export const BOSSES = new Set<Kind>(['mortar', 'tidewright', 'gardener', 'conductor']);
/** Coins for each point of experience a foe gives. */
export const WORTH = 0.3;
export const DT = 1 / 60, WALL_REST = 9, WALL_LIFE = 8, NOVA_FULL = 900;
export interface Bolt { id: number; mine: boolean; /** Which spell, and whether it is the big one. */ spell?: Spell; big?: boolean; /** Sets alight whoever it hits. */ burn?: number; look: 'ember' | 'fireball' | 'laser' | 'rock' | 'orb' | 'seed'; colour: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; dmg: number; head: number; splash: number; breaks: number; life: number; born: number; gravity: number; size: number; /** From the shotgun: weaker the further it goes, and it pushes. */ shell?: boolean; /** Hangs in the air until then. */ wait?: number; /** Reels Wick in towards here. */ pull?: { x: number; z: number } }
/** What Wick keeps from one world to the next. */
export interface Hero { xp: number; level: number; taken: [string, number][]; hands: Hand[]; spells: Spell[]; spell: Spell; relics: string[]; hearts: number; mana: number; /** Coins in the purse. */ coins?: number; /** Marks above the first. */ tools?: Partial<Record<Tool, number>>; /** Hats for Bit, and the one it wears. */ hats?: string[]; hat?: string }
/** A coin on its way to the purse. */
export interface Coin { x: number; y: number; z: number; vx: number; vy: number; vz: number; n: number; born: number }
export type Event = Moved | { t: 'fire'; hand: Hand } | { t: 'fireball' } | { t: 'dry' } | { t: 'reload' } | { t: 'loaded' } | { t: 'swap'; hand: Hand } | { t: 'beam'; x: number; y: number; z: number; tx: number; ty: number; tz: number }
  | { t: 'spark'; x: number; y: number; z: number; colour: number; kind: number } | { t: 'boom'; x: number; y: number; z: number; r: number; colour: number } | { t: 'broke'; blocks: Broken[]; x: number; y: number; z: number }
  | { t: 'hit'; foe: Foe; dmg: number; head: boolean; x: number; y: number; z: number } | { t: 'kill'; foe: Foe; head: boolean } | { t: 'hurt'; dmg: number; x: number; z: number } | { t: 'down' } | { t: 'wall'; x: number; y: number; z: number } | { t: 'wallgone' } | { t: 'nova' } | { t: 'novaready' } | { t: 'warn'; foe: Foe } | { t: 'shoot'; foe: Foe } | { t: 'bite'; foe: Foe } | { t: 'quake'; x: number; y: number; z: number; r: number } | { t: 'spawn'; foe: Foe }
  | { t: 'line'; line: Line } | { t: 'hush' } | { t: 'plank'; x: number; y: number; z: number } | { t: 'prism'; n: number } | { t: 'enter'; name: string } | { t: 'kindle'; way: Way } | { t: 'caught'; x: number; y: number; z: number } | { t: 'lit'; n: number; x: number; y: number; z: number } | { t: 'won' } | { t: 'learn'; hand: Hand } | { t: 'heart'; taken: boolean } | { t: 'level'; n: number } | { t: 'took'; skill: Skill } | { t: 'wave'; n: number } | { t: 'cleared'; n: number }
  | { t: 'route'; what: 'start' | 'flag' | 'slip' | 'left'; route: Route } | { t: 'finish'; route: Route; time: number; first: boolean; record: boolean; gold: boolean; slips: number; x: number; y: number; z: number } | { t: 'ask' } | { t: 'cold' } | { t: 'crack'; x: number; y: number; z: number } | { t: 'hat'; hat: string } | { t: 'errand'; done: boolean } | { t: 'did'; look: Look; x: number; y: number; z: number } | { t: 'slip' } | { t: 'lift' } | { t: 'note'; k: number; by: 'isle' | 'you' | 'bad'; x: number; y: number; z: number } | { t: 'chat'; who: string; text: string } | { t: 'bye' } | { t: 'wake'; x: number; y: number; z: number; name: string } | { t: 'job'; job: Job } | { t: 'item'; job: Job; n: number; of: number; x: number; y: number; z: number } | { t: 'late'; job: Job } | { t: 'done'; job: Job } | { t: 'chest'; x: number; y: number; z: number; name: string; prize: Prize } | { t: 'ambush'; name: string } | { t: 'treasure'; relic: Relic } | { t: 'study'; spell: Spell } | { t: 'more'; what: 'heart' | 'mana'; n: number } | { t: 'save' } | { t: 'revive' }
  | { t: 'coin'; n: number } | { t: 'clang'; x: number; y: number; z: number } | { t: 'dig'; foe: Foe } | { t: 'forge' } | { t: 'forged'; tool: Tool; mk: number } | { t: 'spell'; spell: Spell } | { t: 'zap'; x: number; y: number; z: number; tx: number; ty: number; tz: number } | { t: 'freeze'; foe: Foe } | { t: 'bloom'; x: number; y: number; z: number } | { t: 'well'; x: number; y: number; z: number } | { t: 'horn'; x: number; z: number; look: 'train' | 'wave' } | { t: 'film'; kind: Film['kind']; foe: Foe } | { t: 'cut' } | { t: 'mark'; x: number; y: number; z: number; r: number };
/** A heart left by a foe; it flies to Wick from close by. */
export interface Heart { x: number; y: number; z: number; vy: number; until: number }
export interface Mods { fire: number; gun: number; mag: number; reload: number; mana: number; leech: number; pop: number; burn: number; guard: number; glide: number; thrift: number; dash: number; revive: number; compass: number; skates: number; magnet: number; sail: number; regen: number; nova: number; thorns: number; hop: number; pool: number; echo: number; eye: number; wind: number; luck: number; stop: number; ticket: number; spring: number }
/** Something wide that crosses the ground in a straight line: a train, or a piece of a wave. `pos` is its front, along `axis`; it waits until `at`. */
export interface Train { look: 'train' | 'wave'; axis: 'x' | 'z'; lane: number; half: number; y: number; dir: 1 | -1; a: number; b: number; pos: number; long: number; speed: number; born: number; at: number; dmg: number; /** Who it has already run over. */ hit: number[]; crash?: number }
/** A few seconds in which only the camera moves: a guardian arrives, or changes. */
export interface Film { kind: 'enter' | 'turn'; foe: Foe; y: number; t: number; long: number; /** Nothing is pressed any more, so the next key skips it. */ free: boolean }
/** A circle on the ground where something is about to come down. */
export interface Mark { x: number; y: number; z: number; r: number; at: number; full: number; dmg: number; colour: number; mine: boolean }

const bare = (): Mods => ({ fire: 1, gun: 1, mag: 1, reload: 1, mana: 1, leech: 0, pop: 0, burn: 0, guard: 0, glide: 0, thrift: 0, dash: 0, revive: 0, compass: 0, skates: 0, magnet: 0, sail: 0, regen: 0, nova: 0, thorns: 0, hop: 0, pool: 0, echo: 0, eye: 0, wind: 0, luck: 0, stop: 0, ticket: 0, spring: 0 });
export class Game {
  realm: Realm; time = 0; voxels: Voxels; player: Player; arms = newArms(); foes: Foe[] = []; bolts: Bolt[] = []; events: Event[] = []; down = false; ids = 1; nova = 0; wallWait = 0; walls: { x: number; y: number; z: number; until: number }[] = [];
  mods: Mods = bare();
  hats: string[] = []; hat = ''; relics: string[] = []; private plus = 0; /** Falls that are not the end, until the next beacon. */ spare = 0; marks: Mark[] = []; trains: Train[] = []; film: Film | null = null; private ranOver = -9; /** Vines that turn round a point at knee height; jump them. */ sweeps: { x: number; y: number; z: number; a: number; turn: number; long: number; until: number; dmg: number; last: number; /** A hand of a clock instead of a vine. */ hand?: boolean }[] = []; /** Holes in the air that pull. */ wells: { x: number; y: number; z: number; r: number; until: number; born: number; dmg: number }[] = []; gardens: { x: number; y: number; z: number; r: number; until: number; born: number }[] = [];
  nav = new Nav(); /** Rings running along the ground; jump them. */ quakes: { x: number; y: number; z: number; r: number; most: number; dmg: number; hit: boolean }[] = []; /** How quick and how hard the Hush is. */ fierce = 1; harsh = 1; tough = 1; private navAt = 0;
  story: Story | null = null; hearts: Heart[] = []; coins: Coin[] = []; purse = 0; tools: Partial<Record<Tool, number>> = {}; private sixth = 0; private third = 0; kills = 0; xp = 0; level = 0; /** Points put in each skill. */ taken = new Map<string, number>(); survival: Survival | null = null;
  constructor(mode?: 'story' | 'survival', at = 'sunbreak', hero?: Hero, past?: Past) {
    const r = this.realm = realm(at); this.voxels = r.build(); this.player = newPlayer(r.start); if (hero) this.dress(hero); if (mode) { this.tough = r.tough; this.harsh = r.harsh; }
    if (mode === 'story') { this.story = new Story(r, past); this.story.resume(this); } if (mode === 'survival') { const i = r.islands[1], s = { x: i.x + 0.5, y: i.y, z: i.z + 8.5 }; this.survival = new Survival(); this.survival.begin(this); Object.assign(this.player, s); this.player.safe = s; }
  }
  // ---- what Wick carries
  private dress(h: Hero) { this.xp = h.xp; this.level = h.level; this.purse = h.coins ?? 0; this.tools = { ...h.tools }; this.hats = [...(h.hats ?? [])]; this.hat = h.hat ?? ''; this.arms.owned = ORDER.filter((o) => o === 'ember' || o === 'pip' || h.hands.includes(o)); this.arms.spells = BOOK.filter((s) => s === 'ember' || h.spells.includes(s)); this.arms.spell = this.arms.spells.includes(h.spell) ? h.spell : 'ember'; this.taken = new Map(h.taken.filter(([id]) => skill(id))); this.relics = [...h.relics]; this.plus = h.hearts; this.mods.pool = h.mana; this.refit(); this.player.hp = this.player.max; this.arms.mana = this.pool; }
  /** Works everything out again from the skills and the treasure Wick has. */
  private refit() { const p = this.player, pool = this.mods.pool, worn = this.relics, hp = p.hp, spare = this.spare; this.mods = bare(); this.mods.pool = pool; Object.assign(p, { max: 100, speed: 1, extra: 1 }); this.relics = []; for (const id of worn) this.wear(id); for (const [id, n] of this.taken) for (let k = 0; k < n; k++) skill(id).take(this); p.max += this.plus; p.hp = Math.min(hp, p.max); this.spare = Math.min(this.mods.revive, this.relics.length && this.time ? spare : this.mods.revive); }
  hero(): Hero { return { xp: this.xp, level: this.level, taken: [...this.taken], hands: [...this.arms.owned], spells: [...this.arms.spells], spell: this.arms.spell, relics: [...this.relics], hearts: this.plus, mana: this.mods.pool, coins: this.purse + this.coins.reduce((n, c) => n + c.n, 0), tools: { ...this.tools }, hats: [...this.hats], hat: this.hat }; }
  // ---- the forge
  mk(t: Tool) { return this.tools[t] ?? 1; } power(t: Tool) { return 1 + STRONGER * (this.mk(t) - 1); }
  knows(t: Tool) { return (this.arms.owned as string[]).includes(t) && t !== 'ember' || (this.arms.spells as string[]).includes(t); }
  /** What the next mark costs; 0 when there is none. */
  price(t: Tool) { const m = this.mk(t); return m >= TOP ? 0 : COST[m - 1]; }
  forge(t: Tool) { const c = this.price(t); if (!c || !this.knows(t) || this.purse < c) return false; this.purse -= c; this.tools[t] = this.mk(t) + 1; this.say({ t: 'forged', tool: t, mk: this.mk(t) }); this.say({ t: 'save' }); return true; }
  /** Whether there are coins for anything. */
  get canForge() { return TOOLS.some((t) => this.knows(t) && this.price(t) && this.purse >= this.price(t)); }
  /** What is in Wick's hand, as the forge sees it. */
  get tool(): Tool { return this.arms.hand === 'ember' ? this.arms.spell : this.arms.hand; }
  clip(h: Hand) { return Math.round((GUNS[h].mag + (h === 'pip' && this.mk('pip') >= 3 ? 8 : 0)) * this.mods.mag); }
  /** Throws coins out of a place, in at most ten pieces. They always end up in the purse. */
  spill(x: number, y: number, z: number, n: number) { const many = Math.min(10, Math.ceil(n / 2)); for (let k = 0, left = n; k < many; k++) { const c = Math.ceil(left / (many - k)), a = this.rand() * 6.283, v = 1.5 + this.rand() * 2.5; left -= c; this.coins.push({ x, y, z, vx: Math.cos(a) * v, vy: 4 + this.rand() * 3, vz: Math.sin(a) * v, n: c, born: this.time }); } }
  /** They lie for a moment, then fly to Wick through anything. */
  private gather() { const p = this.player; for (const c of this.coins) { const age = this.time - c.born, dx = p.x - c.x, dy = p.y + 0.8 - c.y, dz = p.z - c.z, d = Math.hypot(dx, dy, dz); if (age > 0.55 && (d < 0.9 || age > 6)) { this.purse += c.n; this.say({ t: 'coin', n: c.n }); c.n = 0; continue; } if (age > 0.9) { const s = Math.min(d, (8 + (age - 0.9) * 26) * DT) / Math.max(d, 0.01); c.x += dx * s; c.y += dy * s; c.z += dz * s; continue; } c.vy -= 16 * DT; const fl = this.voxels.floor(c.x, c.y + 0.3, c.z) + 0.25; c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT; if (fl > 0.3 && c.y < fl) { c.y = fl; c.vy *= -0.4; c.vx *= 0.6; c.vz *= 0.6; } } this.coins = this.coins.filter((c) => c.n); }
  private wear(id: string) { const r = relic(id); if (!r || this.relics.includes(id)) return null; const hop = this.mods.hop; this.relics.push(id); r.take(this.mods); const p = this.player, m = this.mods; p.glide = !!m.glide; p.quick = m.dash ? 2 : 1; p.skates = !!m.skates; p.spring = 1 + m.spring; p.extra += m.hop - hop; this.spare = m.revive; return r; }
  win(q: Prize) { if ('relic' in q) { const r = this.wear(q.relic); if (r) this.say({ t: 'treasure', relic: r }); } if ('spell' in q) this.study(q.spell); if ('heart' in q) { this.plus += q.heart; this.player.max += q.heart; this.player.hp = this.player.max; this.say({ t: 'more', what: 'heart', n: q.heart }); } if ('hat' in q && !this.hats.includes(q.hat)) { this.hats.push(q.hat); this.hat = q.hat; this.say({ t: 'hat', hat: q.hat }); } if ('mana' in q) { this.mods.pool += q.mana; this.say({ t: 'more', what: 'mana', n: q.mana }); } }
  study(s: Spell) { const a = this.arms; if (a.spells.includes(s)) return; a.spells = BOOK.filter((q) => q === s || a.spells.includes(q)); a.spell = s; this.say({ t: 'study', spell: s }); }
  get pool() { return MANA + this.mods.pool; } get magic() { return SPELLS[this.arms.spell]; } get bigCost() { return Math.round(this.magic.bigCost * (1 - this.mods.thrift)); }
  /** One of a kind: bigger, tougher, with a name. */
  giant(f: Foe, name: string, grow: number, hp: number) { f.name = name; f.grow = grow; f.r *= Math.min(grow, 2.2); f.h *= grow; f.hp = f.max = hp * this.tough; }
  learn(h: Hand) { if (this.arms.owned.includes(h)) return; this.arms.owned = ORDER.filter((o) => o === h || this.arms.owned.includes(o)); this.say({ t: 'learn', hand: h }); }
  gain(n: number) { this.xp += n; while (this.xp >= need(this.level)) { this.xp -= need(this.level); this.level++; this.say({ t: 'level', n: this.level }); } }
  // ---- the skill map
  has(id: string) { return this.taken.get(id) ?? 0; }
  /** Points not spent yet. */
  get points() { let n = this.level; for (const k of this.taken.values()) n -= k; return Math.max(0, n); }
  /** Whether the way to a skill is open. */
  opens(q: Skill) { const from = AFTER[q.step]; return !from.length || SKILLS.some((o) => o.way === q.way && from.includes(o.step) && this.has(o.id)); }
  canGrow(q: Skill) { return this.points > 0 && this.has(q.id) < q.most && this.opens(q); }
  grow(id: string) { const q = skill(id); if (!q || !this.canGrow(q)) return false; this.taken.set(id, this.has(id) + 1); q.take(this); this.say({ t: 'took', skill: q }); this.say({ t: 'save' }); return true; }
  /** Every point back, for free. */
  forget() { this.taken.clear(); this.refit(); this.say({ t: 'save' }); }
  private seed = 7; rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  say(e: Event) { this.events.push(e); }
  look() { const p = this.player, c = Math.cos(p.pitch); return { x: -Math.sin(p.yaw) * c, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * c }; }
  spawn(kind: Kind, x: number, y: number, z: number) { const f = makeFoe(this.ids++, kind, x, y, z, this.time, kind === 'dummy' ? 1 : this.tough); this.foes.push(f); this.say({ t: 'spawn', foe: f }); return f; }
  /** At most three aim at once, so a crowd is a problem and not a wall of fire. */
  mayAttack(f: Foe) { let n = 0; for (const o of this.foes) if (o !== f && o.kind !== 'nib' && o.kind !== 'digger' && o.kind !== 'rimewing' && (o.mood === 'warn' || o.mood === 'act')) n++; return n < 3; }
  /** Open sky above, level ground below, not on top of Wick. */
  openSpot(cx: number, cz: number, y0: number, r0: number, r1: number, wide: number, clear: number) { for (let t = 0; t < 40; t++) { const a = this.rand() * 6.283, d = r0 + this.rand() * (r1 - r0), x = Math.floor(cx + Math.cos(a) * d) + 0.5, z = Math.floor(cz + Math.sin(a) * d) + 0.5, y = this.voxels.floor(x, 47, z); if (y >= y0 - 1 && y <= y0 + 2 && Math.hypot(x - this.player.x, z - this.player.z) > clear && this.voxels.free(x, y, z, wide, 2.7)) return { x, y, z }; } return null; }
  /** Someone shut in a house or cut off by a crater rises again nearby, so nobody has to go looking for the last one. */
  astray(f: Foe) { const p = this.player, q = this.openSpot(p.x, p.z, Math.floor(p.y), 9, 17, f.kind === 'brute' ? 1 : 0.5, 8); if (!q) return false; Object.assign(f, q, { vx: 0, vy: 0, vz: 0, mood: 'rise', left: 0.9, born: this.time }); if (f.kind === 'seer' || f.kind === 'rimewing' || f.kind === 'lull') f.y += 4; f.under = false; this.say({ t: 'spawn', foe: f }); return true; }
  quake(x: number, y: number, z: number, most: number, dmg: number) { this.quakes.push({ x, y, z, r: 0.5, most, dmg: dmg * this.harsh, hit: false }); this.say({ t: 'quake', x, y, z, r: most }); }

  step(i: Input) {
    if (this.down) return; if (this.story?.chat) { this.story.converse(this, i); return; } this.time += DT; const p = this.player; if (this.film) i = this.roll(i); p.heavy = !!this.story?.plot.held; if (p.heavy) i = { ...i, fire: false, alt: false, dash: false, slide: false, swap: 0, wall: false };
    const r = this.story?.routes, was = p.y; r?.carry(this);
    walk(p, i, this.voxels, DT, (m) => { this.say(m); if (m.t === 'burn') this.hurt(12, p.x, p.z); if (m.t === 'fell' && !this.mods.ticket) this.hurt(20, p.x, p.z); if (m.t === 'dash' && this.mods.stop) for (const f of this.foes) if (Math.hypot(f.x - p.x, f.z - p.z) < 10) f.slow = Math.max(f.slow, this.time + 1.7); if (m.t === 'slide' || m.t === 'dash') this.rammed.clear(); }, this.realm.pads, r && r.on >= 0 ? -99 : this.realm.low); r?.land(this, was); this.ram();
    if (this.time - p.hurtAt > 4 && p.hp < p.max * (this.mods.regen ? 1 : 0.6)) p.hp = Math.min(p.max * (this.mods.regen ? 1 : 0.6), p.hp + 13 * DT); // a rest gives back a little more than half
    this.hold(i); this.powers(i); this.fly();
    if (this.foes.length && this.time > this.navAt) { this.navAt = this.time + 0.3; if (p.ground || !this.nav.dist(p.x, p.y, p.z)) this.nav.fill(this.voxels, p.x, p.y, p.z); }
    for (const f of [...this.foes]) { if (f.hp <= 0 || (this.film && this.film.foe !== f)) continue; if (f.frozen > this.time) { f.vx = f.vz = 0; f.beam = null; this.voxels.move(f, DT, 22); if (f.y < this.realm.low + 2) f.hp = 0; continue; } f.chill = Math.max(0, f.chill - DT * 0.5); think(f, this, f.slow > this.time ? DT * 0.55 : DT); }
    for (const f of this.foes) if (BOSSES.has(f.kind) && !f.second && f.mood !== 'rise' && f.hp < f.max * 0.5 && f.hp > 0) this.turn(f);
    for (const f of this.foes) if (BOSSES.has(f.kind) && !f.under && p.y < f.y + f.h && p.y + p.h > f.y) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 0.01, room = f.r + 0.7; if (d < room) { const x = f.x + dx / d * room, z = f.z + dz / d * room; if (this.voxels.free(x, p.y, z, p.r, p.h)) { p.x = x; p.z = z; } p.vx += dx / d * 3; p.vz += dz / d * 3; } } // nobody stands inside a guardian
    this.ground(); this.rails();
    for (const q of this.quakes) { q.r += 11 * DT; const d = Math.hypot(p.x - q.x, p.z - q.z); if (!q.hit && (Math.abs(d - q.r) < 0.5 || (q.r < 1.5 && d < q.r)) && p.y - q.y < 0.7 && p.y - q.y > -1.5) { q.hit = true; this.hurt(q.dmg, q.x, q.z); p.vy = 6; p.ground = false; } } this.quakes = this.quakes.filter((q) => q.r < q.most);
    for (const f of this.foes) if (f.burn > 0) { const q = Math.min(f.burn, 14 * DT); f.burn -= q; this.wound(f, q, false, f.x, f.y + f.h / 2, f.z, true); }
    this.foes = this.foes.filter((f) => f.hp > 0); this.story?.step(this, DT, i.use); this.survival?.step(this, DT, i.use); this.gather();
    for (const h of this.hearts) { const d = Math.hypot(p.x - h.x, p.y + 0.8 - h.y, p.z - h.z); if (d < 1) { h.until = 0; p.hp = Math.min(p.max, p.hp + (this.mods.magnet ? 33 : 22)); this.say({ t: 'heart', taken: true }); } else if (d < (this.mods.magnet ? 18 : 5) && p.hp < p.max) { const k = (this.mods.magnet ? 16 : 11) * DT / d; h.x += (p.x - h.x) * k; h.y += (p.y + 0.8 - h.y) * k; h.z += (p.z - h.z) * k; } else { h.vy -= 14 * DT; const fl = this.voxels.floor(h.x, h.y, h.z) + 0.45; h.y += h.vy * DT; if (fl > 0 && h.y < fl) { h.y = fl; h.vy = 0; } } } this.hearts = this.hearts.filter((h) => h.until > this.time);
  }

  // ---- films
  show(kind: Film['kind'], foe: Foe, long: number) { this.film = { kind, foe, y: this.voxels.floor(foe.x, foe.y + 1, foe.z), t: 0, long, free: false }; this.say({ t: 'film', kind, foe }); }
  /** One step of the film: Wick stands still, and any new key ends it. */
  private roll(i: Input): Input { const q = this.film!, any = i.jump || i.fire || i.use; q.t += DT; if (!any && q.t > 0.4) q.free = true; if (q.t >= q.long || (any && q.free) || q.foe.hp <= 0) { const p = this.player, f = q.foe; this.film = null; if (f.mood === 'rise') f.left = Math.min(f.left, 0.35); p.yaw = Math.atan2(-(f.x - p.x), -(f.z - p.z)); p.pitch = 0.1; this.arms.held = true; this.say({ t: 'cut' }); } return idle(); }
  /** Half way through, a guardian stops, changes, and starts with what it has just learnt. */
  private turn(f: Foe) { Object.assign(f, { second: true, open: false, under: false, beam: null, plan: 'call', mood: 'rise', left: this.story ? 2.4 : 1.2, stuck: f.kind === 'gardener' ? -1 : 0, pitch: 0, rest: 0.4, vx: 0, vz: 0, shots: f.kind === 'tidewright' ? 4 : 3 }); f.y = Math.max(f.y, this.voxels.floor(f.x, f.y + 9, f.z)); this.clearAir(); if (this.story) this.show('turn', f, 2.6); }
  /** Takes away everything that could still hurt Wick. */
  clearAir() { this.bolts = this.bolts.filter((b) => b.mine); this.marks = this.marks.filter((m) => m.mine); this.quakes = []; this.sweeps = []; this.trains = []; }
  /** Trains and waves: they hurt Wick, and a train does not care who else is on the line. */
  private rails() {
    const p = this.player; for (const q of this.trains) {
      if (this.time < q.at) continue; q.pos += q.dir * q.speed * DT; const on = (x: number, y: number, z: number, r: number) => { const w = q.axis === 'x' ? z : x, l = ((q.axis === 'x' ? x : z) - q.pos) * q.dir; return Math.abs(w - q.lane) < q.half + r && l < r && l > -q.long - r && y < q.y + 2.9 && y > q.y - 2; };
      if (this.time - this.ranOver > 1 && p.dash <= 0 && !this.film && on(p.x, p.y, p.z, p.r)) { this.ranOver = this.time; const out = Math.sign((q.axis === 'x' ? p.z : p.x) - q.lane) || 1, w = q.look === 'train' ? 11 : 0, l = q.dir * (q.look === 'train' ? 7 : 10), x = q.axis === 'x'; this.hurt(q.dmg * this.harsh, x ? p.x - q.dir * 3 : p.x, x ? p.z : p.z - q.dir * 3); p.vx = x ? l : out * w; p.vz = x ? out * w : l; p.vy = 7.5; p.ground = false; }
      if (q.look === 'train' && this.time > (q.crash ?? 0)) { q.crash = this.time + 0.05; const x = q.axis === 'x' ? q.pos : q.lane, z = q.axis === 'x' ? q.lane : q.pos; this.crack(this.voxels.blast(x, q.y + 2.05, z, 1.95), x - (q.axis === 'x' ? q.dir : 0), q.y + 1, z - (q.axis === 'z' ? q.dir : 0)); }
      if (q.look === 'train') for (const f of this.foes) if (!q.hit.includes(f.id) && !BOSSES.has(f.kind) && !f.under && on(f.x, f.y, f.z, f.r)) { q.hit.push(f.id); f.vy = 8; f.ground = false; if (q.axis === 'x') f.vx = q.dir * 14; else f.vz = q.dir * 14; this.wound(f, 160, false, f.x, f.y + f.h / 2, f.z); }
    } this.trains = this.trains.filter((q) => (q.pos - q.dir * q.long - q.b) * q.dir < 0);
  }

  // ---- hands
  private hold(i: Input) {
    const a = this.arms, g = GUNS[a.hand], p = this.player, was = a.held; a.held = i.fire; a.next = Math.max(0, a.next - DT); a.draw = Math.max(0, a.draw - DT); a.heat = Math.max(0, a.heat - DT * 2.6);
    if (this.time - a.manaAt > 0.5) a.mana = Math.min(this.pool, a.mana + 30 * this.mods.mana * DT);
    if (i.swap) { let to: Hand | undefined; if (Math.abs(i.swap) === 10) to = a.owned[(a.owned.indexOf(a.hand) + Math.sign(i.swap) + a.owned.length) % a.owned.length]; else to = ORDER[i.swap - 1]; if (i.swap === 1 && a.hand === 'ember' && a.spells.length > 1) { a.spell = a.spells[(a.spells.indexOf(a.spell) + 1) % a.spells.length]; a.charge = 0; a.draw = 0.16; this.say({ t: 'spell', spell: a.spell }); return; } if (to && to !== a.hand && a.owned.includes(to)) { Object.assign(a, { hand: to, reload: 0, draw: 0.28, charge: 0, aim: 0, heat: 0 }); this.say({ t: 'swap', hand: to }); return; } }
    const wand = a.hand === 'ember'; a.aim += ((!wand && i.alt && !a.reload ? 1 : 0) - a.aim) * Math.min(1, DT * 16);
    if (a.reload > 0) { a.reload -= DT; if (a.reload <= 0) { a.reload = 0; a.ammo[a.hand] = this.clip(a.hand); this.say({ t: 'loaded' }); } return; }
    if (a.draw > 0) return;
    if (wand) {
      const m = this.magic, cost = this.bigCost;
      if (i.alt && a.mana >= cost && !a.next) a.charge = Math.min(1, a.charge + DT / CHARGE);
      else if (a.charge > 0) { const k = a.charge; a.charge = 0; if (k > 0.35) { if (!this.mods.echo || ++this.third % 3) a.mana -= cost; a.manaAt = this.time; a.next = 0.35; this.big(a.spell, m.bigDmg * k * this.mods.fire * this.power(a.spell), k); return; } }
      if (i.fire && !a.charge && !a.next) { if (a.mana < m.cost) { if (!was) this.say({ t: 'dry' }); return; } a.mana -= m.cost; a.manaAt = this.time; a.next = m.every; const s = a.spell, best = this.mk(s) >= 5, dmg = m.dmg * this.mods.fire * this.power(s), cast = (d: number, wide?: number) => { this.shoot('ember', d, m.speed, m.splash * (s === 'ember' && this.mk(s) >= 3 ? 1.7 : 1), 0, m.gravity, wide).spell = s; }; if (best && s === 'ember') cast(dmg * 0.55, 0.07); if (best && s === 'thorn') cast(dmg * 0.6, 0.16); cast(dmg); this.say({ t: 'fire', hand: a.hand }); }
      return;
    }
    if ((i.reload && a.ammo[a.hand] < this.clip(a.hand)) || (a.ammo[a.hand] <= 0 && !a.next)) { a.reload = g.reload / this.mods.reload * (a.hand === 'longlight' && this.mk('longlight') >= 3 ? 0.6 : 1); this.say({ t: 'reload' }); return; }
    const mk = this.mk(a.hand), power = this.power(a.hand) * this.mods.gun; if (!i.fire || a.next || (!g.auto && !(a.hand === 'pip' && mk >= 5) && was) || a.ammo[a.hand] <= 0) return;
    a.ammo[a.hand]--; a.next = g.every; const wide = spread(a, Math.hypot(p.vx, p.vz)) * (a.hand === 'rattle' && mk >= 3 ? 0.55 : 1); a.heat = Math.min(1, a.heat + (g.auto ? 0.13 : 0.4));
    if (a.hand === 'drum') { for (let k = 0; k < (mk >= 3 ? 12 : 9); k++) { const b = this.shoot('laser', g.dmg * power, g.speed, 0, 0, 0, wide); b.life = 0.55; b.shell = true; if (mk >= 5) b.burn = 30; } if (!p.ground) { const d = this.look(); p.vx -= d.x * 4; p.vy = Math.max(p.vy, -d.y * 9); p.vz -= d.z * 4; } } else if (g.speed) this.shoot('laser', g.dmg * power, g.speed, a.hand === 'rattle' && mk >= 5 && ++this.sixth % 6 === 0 ? 2.2 : 0, 0, 0, wide); else { const was = this.kills; this.beam(g.dmg * power, wide); if (mk >= 5 && this.kills > was) a.ammo.longlight++; }
    this.say({ t: 'fire', hand: a.hand });
  }
  private aim(wide: number) { const d = this.look(), t = this.rand() * Math.PI * 2, r = Math.sqrt(this.rand()) * wide, s = Math.sin(this.player.yaw), c = Math.cos(this.player.yaw); d.x += c * Math.cos(t) * r; d.z += -s * Math.cos(t) * r; d.y += Math.sin(t) * r; const n = Math.hypot(d.x, d.y, d.z); return { x: d.x / n, y: d.y / n, z: d.z / n }; }
  private shoot(look: Bolt['look'], dmg: number, speed: number, splash: number, breaks: number, gravity: number, wide = GUNS.ember.spread[1]) {
    const p = this.player, d = this.aim(wide), g = GUNS[this.arms.hand];
    const b: Bolt = { id: this.ids++, mine: true, look, colour: look === 'laser' ? g.colour : this.magic.colour, x: p.x, y: p.y + p.eye, z: p.z, vx: d.x * speed, vy: d.y * speed, vz: d.z * speed, dmg, head: g.head, splash, breaks, life: 3, born: this.time, gravity, size: look === 'fireball' ? 0.45 : look === 'ember' ? 0.2 : 0.05 }; this.bolts.push(b); return b;
  }
  // ---- spells
  private big(s: Spell, dmg: number, k: number) {
    const p = this.player, d = this.look(), y = p.y + p.eye; let b: Bolt | null = null;
    if (s === 'ember') b = this.shoot('fireball', dmg, 34, 2.4 + 1.6 * k, 1.4 + 1.6 * k, 7); if (s === 'rime') b = this.shoot('fireball', dmg, 30, 3 + 2.4 * k, 0, 5); if (s === 'thorn') b = this.shoot('fireball', dmg, 24, 2, 0, 12); if (s === 'heft') b = this.shoot('fireball', dmg * 0.4, 26, 0, 0, 3); if (b) { b.spell = s; b.big = true; }
    if (s === 'volt') { let n = this.voxels.ray(p.x, y, p.z, d.x, d.y, d.z, 70)?.d ?? 70; for (const f of this.foes) { const q = strike(f, p.x, y, p.z, d.x, d.y, d.z, n, 0.5); if (q) n = q.d; } const x = p.x + d.x * n, z = p.z + d.z * n, fl = this.voxels.floor(x, p.y + d.y * n + p.eye + 1, z), h = fl > 0 ? fl : y + d.y * n; this.marks.push({ x, y: h, z, r: 2.6 + 1.4 * k, at: this.time + 0.22, full: 0.22, dmg, colour: SPELLS.volt.colour, mine: true }); if (this.mk('volt') >= 5) this.marks.push({ x, y: h, z, r: 2.6 + 1.4 * k, at: this.time + 0.62, full: 0.62, dmg: dmg * 0.7, colour: SPELLS.volt.colour, mine: true }); }
    this.say({ t: 'fireball' });
  }
  /** What a spell does besides hurting, where its bolt ends. */
  private magicAt(b: Bolt, foe: Foe | null) {
    this.story?.spark(this, b);
    if (b.spell === 'rime' && !b.big && foe) this.chill(foe, this.mk('rime') >= 3 ? 1.55 : 1); if (b.spell === 'volt' && foe) this.arc(foe, b.dmg * 0.6, this.mk('volt') >= 3 ? 4 : 2);
    if (b.spell === 'rime' && b.big) { for (const f of this.foes) if (Math.hypot(f.x - b.x, f.y + f.h / 2 - b.y, f.z - b.z) < b.splash + f.r) this.chill(f, 4); for (let x = Math.floor(b.x - 4); x <= b.x + 4; x++) for (let z = Math.floor(b.z - 4); z <= b.z + 4; z++) for (let y = Math.floor(b.y - 3); y <= b.y + 1; y++) { const k = this.voxels.get(x, y, z); if (KINDS[k].hurts && Math.hypot(x + 0.5 - b.x, z + 0.5 - b.z) < 4) this.voxels.set(x, y, z, ICE); } }
    if (b.spell === 'heft' && !b.big && foe) { this.lift(foe); if (this.mk('heft') >= 5) for (const o of this.foes) if (o !== foe && Math.hypot(o.x - foe.x, o.y - foe.y, o.z - foe.z) < 3.6) this.lift(o); }
    if (b.spell === 'heft' && b.big) { const v = Math.hypot(b.vx, b.vy, b.vz) || 1, x = b.x - b.vx / v * 0.8, y = Math.max(b.y - b.vy / v * 0.8, this.voxels.floor(b.x - b.vx / v * 0.8, b.y + 1.5, b.z - b.vz / v * 0.8) + 1.6), z = b.z - b.vz / v * 0.8; this.wells.push({ x, y, z, r: this.mk('heft') >= 3 ? 10 : 7, until: this.time + 2.1, born: this.time, dmg: b.dmg / 0.4 }); this.say({ t: 'well', x, y, z }); }
    if (b.spell === 'thorn' && b.big) { const y = this.voxels.floor(b.x, b.y + 1, b.z); this.gardens.push({ x: b.x, y: y > 0 ? y : b.y, z: b.z, r: this.mk('thorn') >= 3 ? 6.2 : 4.6, until: this.time + (this.mk('thorn') >= 3 ? 13 : 8), born: this.time }); this.say({ t: 'bloom', x: b.x, y: y > 0 ? y : b.y, z: b.z }); }
  }
  /** Up in the air, away from Wick; the heavy ones not so high. */
  lift(f: Foe) { if (f.hp <= 0 || f.under || !SORTS[f.kind].speed || BOSSES.has(f.kind) || f.frozen > this.time) return; const p = this.player, d = Math.max(1, Math.hypot(f.x - p.x, f.z - p.z)), k = SORTS[f.kind].xp > 30 || f.grow > 1 ? 0.6 : 1; f.vy = Math.max(f.vy, 8.5 * k); f.vx += (f.x - p.x) / d * 3 * k; f.vz += (f.z - p.z) / d * 3 * k; f.ground = false; f.aloft = this.time + 0.9 * k; }
  chill(f: Foe, n: number) { if (f.hp <= 0 || f.frozen > this.time) return; f.chill += n; f.slow = this.time + 1.6; if (f.chill < 4 || BOSSES.has(f.kind)) return; f.chill = 0; f.frozen = this.time + (f.grow > 1 ? 1.2 : 2.6); this.say({ t: 'freeze', foe: f }); }
  /** Lightning from one to the next. */
  private arc(from: Foe, dmg: number, n: number) { const hit = new Set([from]); let a = from; for (let k = 0; k < n; k++) { const next = this.foes.filter((f) => !hit.has(f) && f.hp > 0 && Math.hypot(f.x - a.x, f.y - a.y, f.z - a.z) < 7).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; if (!next) return; hit.add(next); this.say({ t: 'zap', x: a.x, y: a.y + a.h * 0.6, z: a.z, tx: next.x, ty: next.y + next.h * 0.6, tz: next.z }); this.wound(next, dmg, false, next.x, next.y + next.h * 0.7, next.z); a = next; } }
  /** Warns of something about to come down. */
  mark(x: number, z: number, r: number, wait: number, dmg: number, colour: number, y0 = this.player.y + 3) { const y = this.voxels.floor(x, y0, z); if (y < 0) return; this.marks.push({ x, y, z, r, at: this.time + wait, full: wait, dmg: dmg * this.harsh, colour, mine: false }); this.say({ t: 'mark', x, y, z, r }); }
  private ground() {
    const p = this.player, due = this.marks.filter((m) => m.at <= this.time); this.marks = this.marks.filter((m) => m.at > this.time);
    for (const m of due) { if (m.mine) { this.say({ t: 'zap', x: m.x, y: m.y + 34, z: m.z, tx: m.x, ty: m.y, tz: m.z }); this.story?.spark(this, { x: m.x, y: m.y + 0.8, z: m.z, spell: 'volt' } as Bolt); const near = this.foes.find((f) => Math.hypot(f.x - m.x, f.z - m.z) < m.r + f.r); this.boom(m.x, m.y + 0.6, m.z, m.dmg, m.r, 0, m.colour); if (near) this.arc(near, m.dmg * 0.5, 4); } else { this.say({ t: 'boom', x: m.x, y: m.y + 0.4, z: m.z, r: m.r, colour: m.colour }); if (Math.hypot(p.x - m.x, p.z - m.z) < m.r && Math.abs(p.y - m.y) < 2.4) this.hurt(m.dmg, m.x, m.z); } }
    for (const q of this.sweeps) { q.a += q.turn * DT; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); let off = Math.atan2(dx, dz) - q.a; off -= Math.round(off / 6.28318) * 6.28318; if (d < q.long && d > 1 && Math.abs(off) * d < 0.6 && p.y - q.y < 0.75 && p.y - q.y > -1.5 && this.time - q.last > 0.7) { q.last = this.time; this.hurt(q.dmg * this.harsh, q.x, q.z); p.vy = 7; p.ground = false; } } this.sweeps = this.sweeps.filter((q) => q.until > this.time);
    for (const q of this.wells) { const end = q.until <= this.time;
      for (const f of this.foes) { const dx = q.x - f.x, dy = q.y - f.y - f.h / 2, dz = q.z - f.z, d = Math.hypot(dx, dy, dz) || 1; if (d > q.r || BOSSES.has(f.kind) || f.under || !SORTS[f.kind].speed) continue; if (end) { f.vy = -14; continue; } const k = Math.min(9, d * 3.2) / d, w = Math.min(1, DT * 9); f.vx += (dx * k - f.vx) * w; f.vy += (dy * k + 0.4 - f.vy) * w; f.vz += (dz * k - f.vz) * w; f.ground = false; f.aloft = this.time + 0.3; }
      this.bolts = this.bolts.filter((b) => b.mine || Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z) > 2.6); if (end) this.boom(q.x, q.y - 0.6, q.z, q.dmg, 4.6, 0, SPELLS.heft.colour); } this.wells = this.wells.filter((q) => q.until > this.time);
    for (const q of this.gardens) { if (Math.hypot(p.x - q.x, p.z - q.z) < q.r && Math.abs(p.y - q.y) < 3) p.hp = Math.min(p.max, p.hp + 9 * DT); for (const f of this.foes) if (Math.hypot(f.x - q.x, f.z - q.z) < q.r && f.y < q.y + 3) { f.slow = this.time + 0.2; this.wound(f, 13 * this.mods.fire * DT, false, f.x, f.y, f.z, true); } } this.gardens = this.gardens.filter((q) => q.until > this.time);
  }
  /** Skates and crown: whoever Wick goes through feels it. */
  private rammed = new Set<number>();
  private ram() { const p = this.player, m = this.mods, dmg = p.dash > 0 ? m.thorns : p.slide && m.skates ? 34 : 0; if (!dmg) return; for (const f of this.foes) if (!this.rammed.has(f.id) && Math.hypot(f.x - p.x, f.z - p.z) < f.r + 1.1 && Math.abs(f.y - p.y) < 1.8) { this.rammed.add(f.id); this.wound(f, dmg, false, f.x, f.y + f.h * 0.6, f.z); if (f.hp > 0 && !BOSSES.has(f.kind)) { f.vx += p.vx * 0.5; f.vz += p.vz * 0.5; f.vy = 4; f.ground = false; } } }
  private beam(dmg: number, wide: number) {
    const p = this.player, d = this.aim(wide), x = p.x, y = p.y + p.eye, z = p.z, wall = this.voxels.ray(x, y, z, d.x, d.y, d.z, 160), end = wall?.d ?? 160;
    for (const { f, s } of this.foes.map((f) => ({ f, s: strike(f, x, y, z, d.x, d.y, d.z, end) })).filter((q) => q.s).sort((a, b) => a.s!.d - b.s!.d)) this.wound(f, dmg * (s!.head ? GUNS.longlight.head : 1), s!.head, x + d.x * s!.d, y + d.y * s!.d, z + d.z * s!.d); // goes through everyone in line
    this.say({ t: 'beam', x, y, z, tx: x + d.x * end, ty: y + d.y * end, tz: z + d.z * end }); if (wall) this.boom(x + d.x * end, y + d.y * end, z + d.z * end, 0, 0.9, 0, GUNS.longlight.colour);
  }

  // ---- things in the air
  private fly() {
    const p = this.player;
    for (const b of this.bolts) {
      if (b.wait && this.time < b.wait) continue;
      if (b.spell === 'thorn' && !b.big) this.seek(b); b.life -= DT; b.vy -= b.gravity * DT; if (b.look === 'orb') { const n = Math.hypot(p.x - b.x, p.y + 1 - b.y, p.z - b.z), s = Math.hypot(b.vx, b.vy, b.vz), k = 1.9 * DT; b.vx += ((p.x - b.x) / n * s - b.vx) * k; b.vy += ((p.y + 1 - b.y) / n * s - b.vy) * k; b.vz += ((p.z - b.z) / n * s - b.vz) * k; } const v = Math.hypot(b.vx, b.vy, b.vz), dx = b.vx / v, dy = b.vy / v, dz = b.vz / v, wall = this.voxels.ray(b.x, b.y, b.z, dx, dy, dz, v * DT); let d = wall ? wall.d : v * DT, foe: Foe | null = null, head = false, me = false;
      if (b.mine) for (const f of this.foes) { const s = strike(f, b.x, b.y, b.z, dx, dy, dz, d, b.size); if (s) { d = s.d; foe = f; head = s.head; } }
      else { const s = strike({ x: p.x, y: p.y, z: p.z, r: p.r - 0.05, h: p.h } as Foe, b.x, b.y, b.z, dx, dy, dz, d, b.size * 0.6); if (s) { d = s.d; me = true; } }
      b.x += dx * d; b.y += dy * d; b.z += dz * d;
      if (!foe && !me && !wall) { if (b.y < -12) b.life = 0; continue; }
      const gone = (this.time - b.born) * v; b.life = 0; const dmg = b.dmg * (head ? b.head : 1) * (b.shell ? 1 - 0.65 * Math.min(1, Math.max(0, (gone - CLOSE) / (FAR - CLOSE))) : 1);
      if (foe) this.wound(foe, dmg, head, b.x, b.y, b.z); if (foe && b.shell && gone < CLOSE + 2 && foe.hp > 0 && !BOSSES.has(foe.kind) && SORTS[foe.kind].speed) { const k = SORTS[foe.kind].xp > 30 || foe.grow > 1 ? 0.5 : 1.5; foe.vx += dx * k; foe.vz += dz * k; foe.vy = Math.max(foe.vy, 2.6); foe.ground = false; } if (me) { this.hurt(b.dmg, b.x - b.vx, b.z - b.vz); if (b.pull && p.dash <= 0) { const x = b.pull.x - p.x, z = b.pull.z - p.z, n = Math.hypot(x, z) || 1, q = Math.min(17, n * 1.5); p.vx = x / n * q; p.vz = z / n * q; p.vy = 5.5; p.ground = false; this.say({ t: 'zap', x: b.pull.x, y: p.y + 1.4, z: b.pull.z, tx: p.x, ty: p.y + 0.9, tz: p.z }); } } if (b.spell) this.magicAt(b, foe); if (foe && b.burn) foe.burn = b.burn;
      if (b.splash) this.boom(b.x - dx * 0.1, b.y - dy * 0.1, b.z - dz * 0.1, b.mine ? b.dmg * 0.6 : b.dmg * 0.7, b.splash, b.breaks, b.colour, b.mine, foe ?? undefined, me);
      else this.say({ t: 'spark', x: b.x, y: b.y, z: b.z, colour: b.colour, kind: wall && !foe && !me ? wall.kind : 0 });
      if (wall && b.look === 'ember' && b.spell === 'ember' && wall.kind === STEM) this.crack(this.voxels.blast(b.x + dx * 0.3, b.y + dy * 0.3, b.z + dz * 0.3, 1.1), b.x, b.y, b.z);
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);
  }
  /** A seed turns towards whoever is most in front of it. */
  private seek(b: Bolt) { const s = Math.hypot(b.vx, b.vy, b.vz); let best = 0.55, to: Foe | null = null; for (const f of this.foes) { const dx = f.x - b.x, dy = f.y + f.h * 0.6 - b.y, dz = f.z - b.z, d = Math.hypot(dx, dy, dz) || 1, k = (dx * b.vx + dy * b.vy + dz * b.vz) / d / s - d * 0.006; if (d < 34 && k > best) { best = k; to = f; } } if (!to) return; const dx = to.x - b.x, dy = to.y + to.h * 0.6 - b.y, dz = to.z - b.z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, 7 * DT); b.vx += (dx / d * s - b.vx) * k; b.vy += (dy / d * s - b.vy) * k; b.vz += (dz / d * s - b.vz) * k; }
  crack(blocks: Broken[], x: number, y: number, z: number) { if (blocks.length) this.say({ t: 'broke', blocks, x, y, z }); }
  /** A burst. Wick's own never hurt Wick, but they do throw: jump, look down, and fly. */
  boom(x: number, y: number, z: number, dmg: number, r: number, breaks: number, colour: number, mine = true, spare?: Foe, direct = false) {
    this.say({ t: 'boom', x, y, z, r, colour }); if (breaks) this.crack(this.voxels.blast(x, y, z, breaks), x, y, z); const p = this.player;
    if (mine) for (const f of this.foes) { if (f === spare || f.hp <= 0) continue; const d = Math.max(0, Math.hypot(f.x - x, f.y + f.h / 2 - y, f.z - z) - f.r); if (d < r && dmg) this.wound(f, dmg * (1 - d / r * 0.6), false, f.x, f.y + f.h * 0.6, f.z); }
    const d = Math.hypot(p.x - x, p.y + 0.8 - y, p.z - z); if (d < r + 0.5) { if (mine && breaks) { const k = 13 * (1 - d / (r + 0.5) * 0.5) / Math.max(d, 0.5); p.vx += (p.x - x) * k * 0.7; p.vz += (p.z - z) * k * 0.7; p.vy = Math.max(p.vy, 0) + Math.min(12, Math.max(4, (p.y + 0.8 - y) * k)); p.ground = false; } else if (!mine && !direct) this.hurt(dmg * (1 - d / (r + 0.5) * 0.5), x, z); }
  }

  // ---- harm
  /** Whether a warden's shield is between Wick and it. */
  blocks(f: Foe) { if (f.kind !== 'warden' || f.mood === 'act' || f.frozen > this.time) return false; const p = this.player; let a = Math.atan2(-(p.x - f.x), -(p.z - f.z)) - f.yaw; a -= Math.round(a / 6.28318) * 6.28318; return Math.abs(a) < 1.05; }
  wound(f: Foe, dmg: number, head: boolean, x: number, y: number, z: number, quiet = false) {
    if (f.hp <= 0 || (f.under && dmg < 1e4)) return; if (!quiet && this.blocks(f)) { dmg *= 0.2; head = false; this.say({ t: 'clang', x, y, z }); } if (f.frozen > this.time && !quiet) dmg *= 1.5; if (f.aloft > this.time && !quiet) dmg *= 1.33; if (head && !quiet) dmg *= 1 + this.mods.eye; if (BOSSES.has(f.kind)) { if (f.mood === 'rise' || f.under) return; dmg *= f.kind === 'gardener' && !f.open ? 0.12 : head ? 1 : 0.55; } if (f.kind !== 'chime' && this.foes.some((o) => o.kind === 'chime' && o.hp > 0 && o.frozen <= this.time && Math.hypot(o.x - f.x, o.z - f.z) < SONG)) { dmg *= 0.35; f.sung = this.time; } f.hp -= dmg; if (!quiet) { f.hurtAt = this.time; this.say({ t: 'hit', foe: f, dmg, head, x, y, z }); if (this.mods.burn && this.arms.hand === 'ember' && this.arms.spell === 'ember') f.burn = this.mods.burn; }
    const was = this.nova; this.nova = Math.min(NOVA_FULL, this.nova + Math.min(dmg, dmg + f.hp) * (1 + this.mods.nova)); if (was < NOVA_FULL && this.nova >= NOVA_FULL) this.say({ t: 'novaready' });
    if (f.hp > 0) return; f.hp = 0; if (f.frozen > this.time && this.mk('rime') >= 5) { this.say({ t: 'boom', x: f.x, y: f.y + f.h / 2, z: f.z, r: 2.4, colour: SPELLS.rime.colour }); for (const o of this.foes) if (o !== f && o.hp > 0 && Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z) < 5.5) { this.chill(o, 4); this.wound(o, 30, false, o.x, o.y + o.h * 0.6, o.z); } } this.say({ t: 'kill', foe: f, head }); this.kills++; this.gain(SORTS[f.kind].xp); if (this.mods.wind) this.player.dashWait = 0; this.spill(f.x, f.y + f.h / 2, f.z, Math.ceil(Math.min(120, SORTS[f.kind].xp * (f.grow > 1 ? 4 : 1)) * WORTH * (1 + this.mods.luck))); this.survival?.scored(this, SORTS[f.kind].xp); if (this.rand() < (SORTS[f.kind].xp > 30 ? 1 : f.kind === 'nib' ? 0.16 : 0.32)) { this.hearts.push({ x: f.x, y: f.y + 0.6, z: f.z, vy: 5, until: this.time + 14 }); this.say({ t: 'heart', taken: false }); } this.player.hp = Math.min(this.player.max, this.player.hp + this.mods.leech);
    if (this.mods.pop && head) this.boom(f.x, f.y + f.h * 0.7, f.z, this.mods.pop, 4, 0, 0xffc23d, true, f);
  }
  hurt(dmg: number, x: number, z: number) { const p = this.player; if (this.down || p.dash > 0 || this.film) return; dmg *= 1 - this.mods.guard; p.hp -= dmg; p.hurtAt = this.time; this.say({ t: 'hurt', dmg, x, z }); if (p.hp <= 0 && this.spare > 0) { this.spare--; p.hp = p.max * 0.5; p.vy = 8; p.ground = false; this.say({ t: 'revive' }); for (const f of this.foes) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < 9 && !BOSSES.has(f.kind)) { f.vx += (f.x - p.x) / Math.max(d, 1) * 10; f.vz += (f.z - p.z) / Math.max(d, 1) * 10; f.vy = 5; f.ground = false; } } return; } if (p.hp <= 0) { p.hp = 0; this.down = true; this.say({ t: 'down' }); } }

  // ---- wall and nova
  private powers(i: Input) {
    const p = this.player, v = this.voxels; this.wallWait = Math.max(0, this.wallWait - DT);
    if (i.wall && !this.wallWait) {
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), n = Math.abs(s) > Math.abs(c), cx = Math.floor(p.x - s * 3), cz = Math.floor(p.z - c * 3); let any = false;
      const span = this.mods.sail ? 3 : 2; for (let a = -span; a <= span; a++) { const x = cx + (n ? 0 : a), z = cz + (n ? a : 0), y = v.floor(x + 0.5, p.y + 1.5, z + 0.5); if (y < 0 || y < p.y - 3) continue; for (let j = y; j < y + 3; j++) if (!v.solid(x, j, z) && !this.foes.some((f) => Math.abs(f.x - x - 0.5) < f.r + 0.5 && Math.abs(f.z - z - 0.5) < f.r + 0.5 && f.y < j + 1 && f.y + f.h > j)) { v.set(x, j, z, SPARK); this.walls.push({ x, y: j, z, until: this.time + WALL_LIFE * (this.mods.sail ? 2 : 1) }); any = true; } }
      if (any) { this.wallWait = WALL_REST; this.say({ t: 'wall', x: cx + 0.5, y: p.y, z: cz + 0.5 }); }
    }
    if (this.walls.length && this.walls[0].until < this.time) { const now = this.walls.filter((w) => w.until < this.time); this.walls = this.walls.filter((w) => w.until >= this.time); for (const w of now) if (v.get(w.x, w.y, w.z) === SPARK) v.set(w.x, w.y, w.z, AIR); this.say({ t: 'wallgone' }); }
    if (i.nova && this.nova >= NOVA_FULL) { this.nova = 0; this.say({ t: 'nova' }); for (const f of [...this.foes]) { const d = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z); if (d < 16) { if (BOSSES.has(f.kind)) { this.wound(f, 260, true, f.x, f.y + 3, f.z); continue; } f.vx += (f.x - p.x) / Math.max(d, 1) * 9; f.vz += (f.z - p.z) / Math.max(d, 1) * 9; f.vy = 6; this.wound(f, 140, false, f.x, f.y + f.h / 2, f.z); } } this.nova = 0; this.bolts = this.bolts.filter((b) => b.mine); }
  }
}
