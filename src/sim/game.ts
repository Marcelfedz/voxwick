/** The whole game without pictures. One call to `step` is a sixtieth of a second; what happened comes out in `events`. */
import { BOLT_COST, CHARGE, FIREBALL_COST, GUNS, magazine, MANA, newArms, ORDER, spread, type Hand } from './arms.ts';
import { AIR, LEAF, BLOSSOM, SPARK } from './blocks.ts';
import { makeFoe, SORTS, strike, think, type Foe, type Kind } from './foe.ts';
import { Nav } from './nav.ts';
import { need, PERKS, type Perk } from './perks.ts';
import { newPlayer, walk, type Input, type Moved } from './player.ts';
import { Story, type Line } from './story.ts';
import { buildSunbreak } from './sunbreak.ts';
import { Survival } from './survival.ts';
import type { Broken } from './voxels.ts';
export const DT = 1 / 60, WALL_REST = 9, WALL_LIFE = 8, NOVA_FULL = 900;
export interface Bolt { id: number; mine: boolean; look: 'ember' | 'fireball' | 'laser' | 'rock' | 'orb'; colour: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; dmg: number; head: number; splash: number; breaks: number; life: number; born: number; gravity: number; size: number }
export type Event = Moved | { t: 'fire'; hand: Hand } | { t: 'fireball' } | { t: 'dry' } | { t: 'reload' } | { t: 'loaded' } | { t: 'swap'; hand: Hand } | { t: 'beam'; x: number; y: number; z: number; tx: number; ty: number; tz: number }
  | { t: 'spark'; x: number; y: number; z: number; colour: number; kind: number } | { t: 'boom'; x: number; y: number; z: number; r: number; colour: number } | { t: 'broke'; blocks: Broken[]; x: number; y: number; z: number }
  | { t: 'hit'; foe: Foe; dmg: number; head: boolean; x: number; y: number; z: number } | { t: 'kill'; foe: Foe; head: boolean } | { t: 'hurt'; dmg: number; x: number; z: number } | { t: 'down' } | { t: 'wall'; x: number; y: number; z: number } | { t: 'wallgone' } | { t: 'nova' } | { t: 'novaready' } | { t: 'warn'; foe: Foe } | { t: 'shoot'; foe: Foe } | { t: 'bite'; foe: Foe } | { t: 'quake'; x: number; y: number; z: number; r: number } | { t: 'spawn'; foe: Foe }
  | { t: 'line'; line: Line } | { t: 'hush' } | { t: 'plank'; x: number; y: number; z: number } | { t: 'prism'; n: number } | { t: 'enter'; name: string } | { t: 'kindle' } | { t: 'lit'; n: number; x: number; y: number; z: number } | { t: 'won' } | { t: 'learn'; hand: Hand } | { t: 'heart'; taken: boolean } | { t: 'level'; n: number } | { t: 'took'; perk: Perk } | { t: 'wave'; n: number } | { t: 'cleared'; n: number };
/** A heart left by a foe; it flies to Wick from close by. */
export interface Heart { x: number; y: number; z: number; vy: number; until: number }
export interface Mods { fire: number; gun: number; mag: number; reload: number; mana: number; leech: number; pop: number; burn: number; guard: number }

export class Game {
  time = 0; voxels = buildSunbreak(); player = newPlayer(); arms = newArms(); foes: Foe[] = []; bolts: Bolt[] = []; events: Event[] = []; down = false; ids = 1; nova = 0; wallWait = 0; walls: { x: number; y: number; z: number; until: number }[] = [];
  mods: Mods = { fire: 1, gun: 1, mag: 1, reload: 1, mana: 1, leech: 0, pop: 0, burn: 0, guard: 0 };
  nav = new Nav(); /** Rings running along the ground; jump them. */ quakes: { x: number; y: number; z: number; r: number; most: number; dmg: number; hit: boolean }[] = []; /** How quick and how hard the Hush is. */ fierce = 1; harsh = 1; tough = 1; private navAt = 0;
  story: Story | null = null; hearts: Heart[] = []; kills = 0; xp = 0; level = 0; /** Three things to learn; the world waits for the answer. */ offer: Perk[] | null = null; private owed = 0; taken = new Map<string, number>(); survival: Survival | null = null;
  constructor(mode?: 'story' | 'survival') { if (mode === 'story') this.story = new Story(); if (mode === 'survival') { this.survival = new Survival(); this.survival.begin(this); Object.assign(this.player, { x: 48.5, y: 14, z: 126.5 }); this.player.safe = { x: 48.5, y: 14, z: 126.5 }; } }
  learn(h: Hand) { if (this.arms.owned.includes(h)) return; this.arms.owned = ORDER.filter((o) => o === h || this.arms.owned.includes(o)); this.say({ t: 'learn', hand: h }); }
  gain(n: number) { this.xp += n; while (this.xp >= need(this.level)) { this.xp -= need(this.level); this.level++; this.owed++; } }
  private ask() { if (this.offer || !this.owed) return; const open = PERKS.filter((q) => (this.taken.get(q.id) ?? 0) < q.most); if (!open.length) { this.owed = 0; return; } this.offer = []; while (this.offer.length < 3 && open.length) this.offer.push(open.splice(Math.floor(this.rand() * open.length), 1)[0]); this.say({ t: 'level', n: this.level }); }
  choose(n: number) { const q = this.offer?.[n]; if (!q) return; this.offer = null; this.owed--; this.taken.set(q.id, (this.taken.get(q.id) ?? 0) + 1); q.take(this); this.say({ t: 'took', perk: q }); }
  private seed = 7; rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  say(e: Event) { this.events.push(e); }
  look() { const p = this.player, c = Math.cos(p.pitch); return { x: -Math.sin(p.yaw) * c, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * c }; }
  spawn(kind: Kind, x: number, y: number, z: number) { const f = makeFoe(this.ids++, kind, x, y, z, this.time, kind === 'dummy' ? 1 : this.tough); this.foes.push(f); this.say({ t: 'spawn', foe: f }); return f; }
  /** At most three aim at once, so a crowd is a problem and not a wall of fire. */
  mayAttack(f: Foe) { let n = 0; for (const o of this.foes) if (o !== f && o.kind !== 'nib' && (o.mood === 'warn' || o.mood === 'act')) n++; return n < 3; }
  /** Open sky above, level ground below, not on top of Wick. */
  openSpot(cx: number, cz: number, y0: number, r0: number, r1: number, wide: number, clear: number) { for (let t = 0; t < 40; t++) { const a = this.rand() * 6.283, d = r0 + this.rand() * (r1 - r0), x = Math.floor(cx + Math.cos(a) * d) + 0.5, z = Math.floor(cz + Math.sin(a) * d) + 0.5, y = this.voxels.floor(x, 47, z); if (y >= y0 - 1 && y <= y0 + 2 && Math.hypot(x - this.player.x, z - this.player.z) > clear && this.voxels.free(x, y, z, wide, 2.7)) return { x, y, z }; } return null; }
  /** Someone shut in a house or cut off by a crater rises again nearby, so nobody has to go looking for the last one. */
  astray(f: Foe) { const p = this.player, q = this.openSpot(p.x, p.z, Math.floor(p.y), 9, 17, f.kind === 'brute' ? 1 : 0.5, 8); if (!q) return false; Object.assign(f, q, { vx: 0, vy: 0, vz: 0, mood: 'rise', left: 0.9, born: this.time }); if (f.kind === 'seer') f.y += 4; this.say({ t: 'spawn', foe: f }); return true; }
  quake(x: number, y: number, z: number, most: number, dmg: number) { this.quakes.push({ x, y, z, r: 0.5, most, dmg: dmg * this.harsh, hit: false }); this.say({ t: 'quake', x, y, z, r: most }); }

  step(i: Input) {
    if (this.down) return; if (this.offer) { if (i.swap >= 1 && i.swap <= 3) this.choose(i.swap - 1); return; } this.time += DT; const p = this.player;
    walk(p, i, this.voxels, DT, (m) => { this.say(m); if (m.t === 'burn') this.hurt(12, p.x, p.z); if (m.t === 'fell') this.hurt(20, p.x, p.z); });
    if (this.time - p.hurtAt > 4 && p.hp < p.max * 0.6) p.hp = Math.min(p.max * 0.6, p.hp + 13 * DT); // a rest gives back a little more than half
    this.hold(i); this.powers(i); this.fly();
    if (this.foes.length && this.time > this.navAt) { this.navAt = this.time + 0.3; if (p.ground || !this.nav.dist(p.x, p.y, p.z)) this.nav.fill(this.voxels, p.x, p.y, p.z); }
    for (const f of [...this.foes]) if (f.hp > 0) think(f, this, DT);
    for (const q of this.quakes) { q.r += 11 * DT; const d = Math.hypot(p.x - q.x, p.z - q.z); if (!q.hit && Math.abs(d - q.r) < 0.5 && p.y - q.y < 0.7 && p.y - q.y > -1.5) { q.hit = true; this.hurt(q.dmg, q.x, q.z); p.vy = 6; p.ground = false; } } this.quakes = this.quakes.filter((q) => q.r < q.most);
    for (const f of this.foes) if (f.burn > 0) { const q = Math.min(f.burn, 14 * DT); f.burn -= q; this.wound(f, q, false, f.x, f.y + f.h / 2, f.z, true); }
    this.foes = this.foes.filter((f) => f.hp > 0); this.story?.step(this, DT, i.use); this.survival?.step(this, DT); this.ask();
    for (const h of this.hearts) { const d = Math.hypot(p.x - h.x, p.y + 0.8 - h.y, p.z - h.z); if (d < 1) { h.until = 0; p.hp = Math.min(p.max, p.hp + 22); this.say({ t: 'heart', taken: true }); } else if (d < 5 && p.hp < p.max) { const k = 11 * DT / d; h.x += (p.x - h.x) * k; h.y += (p.y + 0.8 - h.y) * k; h.z += (p.z - h.z) * k; } else { h.vy -= 14 * DT; const fl = this.voxels.floor(h.x, h.y, h.z) + 0.45; h.y += h.vy * DT; if (fl > 0 && h.y < fl) { h.y = fl; h.vy = 0; } } } this.hearts = this.hearts.filter((h) => h.until > this.time);
  }

  // ---- hands
  private hold(i: Input) {
    const a = this.arms, g = GUNS[a.hand], p = this.player, was = a.held; a.held = i.fire; a.next = Math.max(0, a.next - DT); a.draw = Math.max(0, a.draw - DT); a.heat = Math.max(0, a.heat - DT * 2.6);
    if (this.time - a.manaAt > 0.5) a.mana = Math.min(MANA, a.mana + 30 * this.mods.mana * DT);
    if (i.swap) { let to: Hand | undefined; if (Math.abs(i.swap) === 10) to = a.owned[(a.owned.indexOf(a.hand) + Math.sign(i.swap) + a.owned.length) % a.owned.length]; else to = ORDER[i.swap - 1]; if (to && to !== a.hand && a.owned.includes(to)) { Object.assign(a, { hand: to, reload: 0, draw: 0.28, charge: 0, aim: 0, heat: 0 }); this.say({ t: 'swap', hand: to }); return; } }
    const wand = a.hand === 'ember'; a.aim += ((!wand && i.alt && !a.reload ? 1 : 0) - a.aim) * Math.min(1, DT * 16);
    if (a.reload > 0) { a.reload -= DT; if (a.reload <= 0) { a.reload = 0; a.ammo[a.hand] = magazine(a.hand, this.mods.mag); this.say({ t: 'loaded' }); } return; }
    if (a.draw > 0) return;
    if (wand) {
      if (i.alt && a.mana >= FIREBALL_COST && !a.next) a.charge = Math.min(1, a.charge + DT / CHARGE);
      else if (a.charge > 0) { const k = a.charge; a.charge = 0; if (k > 0.35) { a.mana -= FIREBALL_COST; a.manaAt = this.time; a.next = 0.35; this.shoot('fireball', 85 * k * this.mods.fire, 34, 2.4 + 1.6 * k, 1.4 + 1.6 * k, 7); this.say({ t: 'fireball' }); return; } }
      if (i.fire && !a.charge && !a.next) { if (a.mana < BOLT_COST) { if (!was) this.say({ t: 'dry' }); return; } a.mana -= BOLT_COST; a.manaAt = this.time; a.next = g.every; this.shoot('ember', g.dmg * this.mods.fire, g.speed, 1.5, 0, 2); this.say({ t: 'fire', hand: a.hand }); }
      return;
    }
    if ((i.reload && a.ammo[a.hand] < magazine(a.hand, this.mods.mag)) || (a.ammo[a.hand] <= 0 && !a.next)) { a.reload = g.reload / this.mods.reload; this.say({ t: 'reload' }); return; }
    if (!i.fire || a.next || (!g.auto && was) || a.ammo[a.hand] <= 0) return;
    a.ammo[a.hand]--; a.next = g.every; const wide = spread(a, Math.hypot(p.vx, p.vz)); a.heat = Math.min(1, a.heat + (g.auto ? 0.13 : 0.4));
    if (g.speed) this.shoot('laser', g.dmg * this.mods.gun, g.speed, 0, 0, 0, wide); else this.beam(g.dmg * this.mods.gun, wide);
    this.say({ t: 'fire', hand: a.hand });
  }
  private aim(wide: number) { const d = this.look(), t = this.rand() * Math.PI * 2, r = Math.sqrt(this.rand()) * wide, s = Math.sin(this.player.yaw), c = Math.cos(this.player.yaw); d.x += c * Math.cos(t) * r; d.z += -s * Math.cos(t) * r; d.y += Math.sin(t) * r; const n = Math.hypot(d.x, d.y, d.z); return { x: d.x / n, y: d.y / n, z: d.z / n }; }
  private shoot(look: Bolt['look'], dmg: number, speed: number, splash: number, breaks: number, gravity: number, wide = GUNS.ember.spread[1]) {
    const p = this.player, d = this.aim(wide), g = GUNS[this.arms.hand];
    this.bolts.push({ id: this.ids++, mine: true, look, colour: g.colour, x: p.x, y: p.y + p.eye, z: p.z, vx: d.x * speed, vy: d.y * speed, vz: d.z * speed, dmg, head: g.head, splash, breaks, life: 3, born: this.time, gravity, size: look === 'fireball' ? 0.45 : look === 'ember' ? 0.2 : 0.05 });
  }
  private beam(dmg: number, wide: number) {
    const p = this.player, d = this.aim(wide), x = p.x, y = p.y + p.eye, z = p.z, wall = this.voxels.ray(x, y, z, d.x, d.y, d.z, 160), end = wall?.d ?? 160;
    for (const { f, s } of this.foes.map((f) => ({ f, s: strike(f, x, y, z, d.x, d.y, d.z, end) })).filter((q) => q.s).sort((a, b) => a.s!.d - b.s!.d)) this.wound(f, dmg * (s!.head ? GUNS.longlight.head : 1), s!.head, x + d.x * s!.d, y + d.y * s!.d, z + d.z * s!.d); // goes through everyone in line
    this.say({ t: 'beam', x, y, z, tx: x + d.x * end, ty: y + d.y * end, tz: z + d.z * end }); if (wall) this.boom(x + d.x * end, y + d.y * end, z + d.z * end, 0, 0.9, 0, GUNS.longlight.colour);
  }

  // ---- things in the air
  private fly() {
    const p = this.player;
    for (const b of this.bolts) {
      b.life -= DT; b.vy -= b.gravity * DT; if (b.look === 'orb') { const n = Math.hypot(p.x - b.x, p.y + 1 - b.y, p.z - b.z), s = Math.hypot(b.vx, b.vy, b.vz), k = 1.9 * DT; b.vx += ((p.x - b.x) / n * s - b.vx) * k; b.vy += ((p.y + 1 - b.y) / n * s - b.vy) * k; b.vz += ((p.z - b.z) / n * s - b.vz) * k; } const v = Math.hypot(b.vx, b.vy, b.vz), dx = b.vx / v, dy = b.vy / v, dz = b.vz / v, wall = this.voxels.ray(b.x, b.y, b.z, dx, dy, dz, v * DT); let d = wall ? wall.d : v * DT, foe: Foe | null = null, head = false, me = false;
      if (b.mine) for (const f of this.foes) { const s = strike(f, b.x, b.y, b.z, dx, dy, dz, d, b.size); if (s) { d = s.d; foe = f; head = s.head; } }
      else { const s = strike({ x: p.x, y: p.y, z: p.z, r: p.r - 0.05, h: p.h } as Foe, b.x, b.y, b.z, dx, dy, dz, d, b.size * 0.6); if (s) { d = s.d; me = true; } }
      b.x += dx * d; b.y += dy * d; b.z += dz * d;
      if (!foe && !me && !wall) { if (b.y < -12) b.life = 0; continue; }
      b.life = 0; const dmg = b.dmg * (head ? b.head : 1);
      if (foe) this.wound(foe, dmg, head, b.x, b.y, b.z); if (me) this.hurt(b.dmg, b.x - b.vx, b.z - b.vz);
      if (b.splash) this.boom(b.x - dx * 0.1, b.y - dy * 0.1, b.z - dz * 0.1, b.mine ? b.dmg * 0.6 : b.dmg * 0.7, b.splash, b.breaks, b.colour, b.mine, foe ?? undefined, me);
      else this.say({ t: 'spark', x: b.x, y: b.y, z: b.z, colour: b.colour, kind: wall && !foe && !me ? wall.kind : 0 });
      if (wall && b.look === 'ember' && (wall.kind === LEAF || wall.kind === BLOSSOM)) this.crack(this.voxels.blast(b.x + dx * 0.3, b.y + dy * 0.3, b.z + dz * 0.3, 1.1), b.x, b.y, b.z);
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);
  }
  crack(blocks: Broken[], x: number, y: number, z: number) { if (blocks.length) this.say({ t: 'broke', blocks, x, y, z }); }
  /** A burst. Wick's own never hurt Wick, but they do throw: jump, look down, and fly. */
  boom(x: number, y: number, z: number, dmg: number, r: number, breaks: number, colour: number, mine = true, spare?: Foe, direct = false) {
    this.say({ t: 'boom', x, y, z, r, colour }); if (breaks) this.crack(this.voxels.blast(x, y, z, breaks), x, y, z); const p = this.player;
    if (mine) for (const f of this.foes) { if (f === spare || f.hp <= 0) continue; const d = Math.max(0, Math.hypot(f.x - x, f.y + f.h / 2 - y, f.z - z) - f.r); if (d < r && dmg) this.wound(f, dmg * (1 - d / r * 0.6), false, f.x, f.y + f.h * 0.6, f.z); }
    const d = Math.hypot(p.x - x, p.y + 0.8 - y, p.z - z); if (d < r + 0.5) { if (mine && breaks) { const k = 13 * (1 - d / (r + 0.5) * 0.5) / Math.max(d, 0.5); p.vx += (p.x - x) * k * 0.7; p.vz += (p.z - z) * k * 0.7; p.vy = Math.max(p.vy, 0) + Math.min(12, Math.max(4, (p.y + 0.8 - y) * k)); p.ground = false; } else if (!mine && !direct) this.hurt(dmg * (1 - d / (r + 0.5) * 0.5), x, z); }
  }

  // ---- harm
  wound(f: Foe, dmg: number, head: boolean, x: number, y: number, z: number, quiet = false) {
    if (f.hp <= 0) return; if (f.kind === 'mortar') { if (f.mood === 'rise') return; if (!head) dmg *= 0.55; } f.hp -= dmg; if (!quiet) { f.hurtAt = this.time; this.say({ t: 'hit', foe: f, dmg, head, x, y, z }); if (this.mods.burn && this.arms.hand === 'ember') f.burn = this.mods.burn; }
    const was = this.nova; this.nova = Math.min(NOVA_FULL, this.nova + Math.min(dmg, dmg + f.hp)); if (was < NOVA_FULL && this.nova >= NOVA_FULL) this.say({ t: 'novaready' });
    if (f.hp > 0) return; f.hp = 0; this.say({ t: 'kill', foe: f, head }); this.kills++; this.gain(SORTS[f.kind].xp); this.survival?.scored(this, SORTS[f.kind].xp); if (this.rand() < (f.kind === 'brute' ? 1 : f.kind === 'nib' ? 0.16 : 0.32)) { this.hearts.push({ x: f.x, y: f.y + 0.6, z: f.z, vy: 5, until: this.time + 14 }); this.say({ t: 'heart', taken: false }); } this.player.hp = Math.min(this.player.max, this.player.hp + this.mods.leech);
    if (this.mods.pop && head) this.boom(f.x, f.y + f.h * 0.7, f.z, this.mods.pop, 4, 0, 0xffc23d, true, f);
  }
  hurt(dmg: number, x: number, z: number) { const p = this.player; if (this.down || p.dash > 0) return; dmg *= 1 - this.mods.guard; p.hp -= dmg; p.hurtAt = this.time; this.say({ t: 'hurt', dmg, x, z }); if (p.hp <= 0) { p.hp = 0; this.down = true; this.say({ t: 'down' }); } }

  // ---- wall and nova
  private powers(i: Input) {
    const p = this.player, v = this.voxels; this.wallWait = Math.max(0, this.wallWait - DT);
    if (i.wall && !this.wallWait) {
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), n = Math.abs(s) > Math.abs(c), cx = Math.floor(p.x - s * 3), cz = Math.floor(p.z - c * 3); let any = false;
      for (let a = -2; a <= 2; a++) { const x = cx + (n ? 0 : a), z = cz + (n ? a : 0), y = v.floor(x + 0.5, p.y + 1.5, z + 0.5); if (y < 0 || y < p.y - 3) continue; for (let j = y; j < y + 3; j++) if (!v.solid(x, j, z) && !this.foes.some((f) => Math.abs(f.x - x - 0.5) < f.r + 0.5 && Math.abs(f.z - z - 0.5) < f.r + 0.5 && f.y < j + 1 && f.y + f.h > j)) { v.set(x, j, z, SPARK); this.walls.push({ x, y: j, z, until: this.time + WALL_LIFE }); any = true; } }
      if (any) { this.wallWait = WALL_REST; this.say({ t: 'wall', x: cx + 0.5, y: p.y, z: cz + 0.5 }); }
    }
    if (this.walls.length && this.walls[0].until < this.time) { const now = this.walls.filter((w) => w.until < this.time); this.walls = this.walls.filter((w) => w.until >= this.time); for (const w of now) if (v.get(w.x, w.y, w.z) === SPARK) v.set(w.x, w.y, w.z, AIR); this.say({ t: 'wallgone' }); }
    if (i.nova && this.nova >= NOVA_FULL) { this.nova = 0; this.say({ t: 'nova' }); for (const f of [...this.foes]) { const d = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z); if (d < 16) { if (f.kind === 'mortar') { this.wound(f, 260, true, f.x, f.y + 3, f.z); continue; } f.vx += (f.x - p.x) / Math.max(d, 1) * 9; f.vz += (f.z - p.z) / Math.max(d, 1) * 9; f.vy = 6; this.wound(f, 140, false, f.x, f.y + f.h / 2, f.z); } } this.nova = 0; this.bolts = this.bolts.filter((b) => b.mine); }
  }
}
