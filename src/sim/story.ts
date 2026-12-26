/** The first world as a story: four islands, four beacons, one golem. */
import type { Kind } from './foe.ts';
import type { Game } from './game.ts';
import { AIR, SPARK } from './blocks.ts';
import { BRIDGE_BLOCK, bridgeBlocks, ISLANDS, PRISMS, START } from './sunbreak.ts';
/** Seconds to light each beacon, and how near one has to stay. */
export const LIGHTING = [20, 34, 42, 6], NEAR = 13;
/** How far each beacon throws its colour. */
export const REACH = [33, 52, 40, 340];
interface Band { after: number; who: Partial<Record<Kind, number>> }
/** Who waits on each island, and who comes while the beacon is being lit. */
const GUARDS: [Kind, number, number][][] = [
  [['nib', 42, 164], ['nib', 54, 163], ['husk', 48, 156]],
  [['husk', 44, 128], ['husk', 53, 126], ['nib', 38, 122], ['nib', 58, 121], ['nib', 48, 114], ['husk', 30, 121], ['husk', 66, 120], ['seer', 48, 110]],
  [['husk', 44, 82], ['husk', 53, 82], ['brute', 48, 76], ['seer', 38, 74], ['seer', 58, 74], ['nib', 42, 66], ['nib', 54, 66], ['husk', 48, 64]], [],
];
const BANDS: Band[][] = [
  [{ after: 1, who: { nib: 2 } }, { after: 7, who: { husk: 2 } }, { after: 13, who: { nib: 3 } }],
  [{ after: 1, who: { husk: 2, nib: 2 } }, { after: 9, who: { brute: 1, nib: 2 } }, { after: 18, who: { seer: 2, husk: 1 } }, { after: 26, who: { nib: 4, husk: 1 } }],
  [{ after: 1, who: { husk: 3 } }, { after: 9, who: { nib: 4, seer: 1 } }, { after: 18, who: { brute: 1, husk: 2 } }, { after: 28, who: { seer: 2, nib: 3 } }, { after: 35, who: { brute: 1 } }], [],
];
export interface Line { id: string; who: 'Bit' | 'Mortar'; text: string }
const say = (id: string, text: string, who: Line['who'] = 'Bit'): Line => ({ id, who, text });
const LINES = {
  start: [say('start1', 'You are awake! Good. Look: everything is grey. The Hush got here first.'), say('start2', 'Wherever you stand, the colour holds. You carry the last Spark, Wick.')],
  shoot: [say('shoot', 'Something is moving. Point the Spark at it and think of fire.')],
  beacon1: [say('beacon1', 'There, the beacon! Stand next to it and hold G. I will be right here. Behind you.')],
  lighting1: [say('lighting1', 'It is catching! Stay close, they hate this part.')],
  lit1: [say('lit1', 'Did you SEE that? Green! I had forgotten green!'), say('lit1b', 'The Spark learned a new shape. Press 3. It is called Rattle, and it is rude.')],
  market: [say('market', 'This was the market. On feast days you could not hear yourself think.')],
  lit2: [say('lit2', 'The awnings are red. I would have bet on blue.'), say('lit2b', 'Another shape, press 4: Longlight. Breathe, then one straight answer.')],
  foundry: [say('foundry', 'The Foundry. The Engines held the islands up from here. Mind the floor, it is lava.')],
  lit3: [say('lit3', 'One more and Sunbreak is awake. Wick... the last bridge goes to the Court.')],
  court: [say('court1', 'WHO LIT MY LAMPS?', 'Mortar'), say('court2', 'That is Mortar. He built all this. The Hush is inside his heart. Aim for the light in his chest!')],
  half: [say('half', 'QUIET. I HAD FINALLY MADE IT QUIET.', 'Mortar')],
  free: [say('free1', '...I built a fountain once. Is it still pink?', 'Mortar'), say('free2', 'It is, Mortar. Go and see. Wick, light the last one.')],
  end: [say('end', 'He dropped a page. "Day 1. I will keep them safe. I will keep them still." Wick, this is a lamplighter\'s handwriting.')],
  fallen: [say('fallen', 'Up, up, up! The last beacon still remembers you.')],
} satisfies Record<string, Line[]>;
export const ALL_LINES = Object.values(LINES).flat();

export class Story {
  zone = 0; lit = 0; charge = 0; lighting = false; clock = 0; band = 0; entered = -1; lines: { line: Line; until: number }[] = []; building: { x: number; y: number; z: number }[] = []; prisms = new Set<number>(); falls = 0; won = false; wonAt = 0; boss = 0; bossDone = false; seconds = 0; private told = new Set<string>(); private half = false;
  get goal() { const i = ISLANDS[Math.min(3, this.zone)]; return { x: i.beacon.x + 0.5, y: i.y + 2.4, z: i.beacon.z + 0.5 }; }
  get task() { if (this.won) return ''; if (this.zone === 3 && !this.bossDone) return this.boss ? 'Break the Hush in Mortar\'s heart' : 'Cross to the Court'; if (this.lighting) return 'Stay close to the beacon'; return this.entered < this.zone ? `Cross to ${ISLANDS[this.zone].name}` : 'Light the beacon'; }
  tell(k: keyof typeof LINES, again = false) { if (this.told.has(k) && !again) return; this.told.add(k); if (k !== 'shoot' && this.lines.length) { this.lines.length = this.lines[0].until ? 1 : 0; if (this.lines[0]) this.lines[0].until = Math.min(this.lines[0].until, this.clock + 0.5); } /* what happens now matters more than what was left to say */ for (const line of LINES[k]) this.lines.push({ line, until: 0 }); }

  step(g: Game, dt: number, use: boolean) {
    const p = g.player, isle = ISLANDS[Math.min(3, this.zone)], b = { x: isle.beacon.x + 0.5, z: isle.beacon.z + 0.5 }, d = Math.hypot(p.x - b.x, p.z - b.z); if (!this.won) this.seconds += dt; this.clock += dt;
    if (this.lines.length) { const q = this.lines[0]; if (!q.until) { q.until = this.clock + 1.6 + q.line.text.length * 0.052; g.say({ t: 'line', line: q.line }); } else if (this.clock > q.until) { this.lines.shift(); if (!this.lines.length) g.say({ t: 'hush' }); } }
    if (this.building.length) for (let i = 0; i < 2 && this.building.length; i++) { const q = this.building.shift()!; if (!g.voxels.solid(q.x, q.y, q.z)) { g.voxels.set(q.x, q.y, q.z, BRIDGE_BLOCK); for (let j = 1; j < 4; j++) if (g.voxels.get(q.x, q.y + j, q.z)) g.voxels.set(q.x, q.y + j, q.z, AIR); if (i === 0) g.say({ t: 'plank', ...q }); } }
    PRISMS.forEach((q, i) => { if (!this.prisms.has(i) && Math.hypot(p.x - q.x, p.y + 0.8 - q.y, p.z - q.z) < 1.5) { this.prisms.add(i); g.say({ t: 'prism', n: this.prisms.size }); g.gain(60); } });
    if (this.won) return;
    if (this.entered < this.zone && Math.abs(p.z - isle.z) < isle.rz - 1 && Math.abs(p.x - isle.x) < isle.rx) {
      this.entered = this.zone; g.say({ t: 'enter', name: isle.name }); if (this.zone === 0) this.tell('start'); if (this.zone === 1) this.tell('market'); if (this.zone === 2) this.tell('foundry');
      if (this.zone === 3) { this.tell('court'); const m = g.spawn('mortar', 48.5, 18, 22.5); m.hp = m.max * this.left; if (this.left < 0.66) m.phase = 1; if (this.left < 0.33) m.phase = 2; this.boss = m.id; this.gift = Math.ceil(this.left * 8) - 1; } else if (this.zone) this.guards(g);
    }
    if (this.zone === 0 && this.entered === 0 && !this.told.has('shoot') && p.z < 175) { this.tell('shoot'); this.guards(g); }
    if (this.zone === 0 && d < 9) this.tell('beacon1');
    if (this.zone === 3 && !this.bossDone) { const f = g.foes.find((q) => q.id === this.boss); if (f) { this.left = f.hp / f.max; if (this.left * 8 < this.gift) { this.gift--; const a = g.rand() * 6.28; g.hearts.push({ x: f.x + Math.cos(a) * 4, y: f.y + 3, z: f.z + Math.sin(a) * 4, vy: 6, until: g.time + 16 }); g.say({ t: 'heart', taken: false }); } } if (f && f.hp < f.max * 0.5 && !this.half) { this.half = true; this.tell('half'); } if (this.boss && !f) { this.bossDone = true; for (const q of g.foes) g.wound(q, 1e4, false, q.x, q.y, q.z, true); g.bolts = g.bolts.filter((q) => q.mine); this.tell('free'); } return; }
    if (!this.lighting) { if (d < 4.2 && use) { this.charge += dt / 0.7; if (this.charge >= 1) { this.charge = 0; this.lighting = true; this.band = 0; this.clockAt = 0; g.say({ t: 'kindle' }); if (this.zone === 0) this.tell('lighting1'); } } else this.charge = Math.max(0, this.charge - dt * 2); return; }
    if (d < NEAR) { this.clockAt += dt; this.charge = Math.min(1, this.clockAt / LIGHTING[this.zone]); }
    const bands = BANDS[this.zone]; if (this.band < bands.length && this.clockAt >= bands[this.band].after) this.send(g, bands[this.band++].who, isle.beacon.x, isle.beacon.z);
    if (this.charge >= 1) this.light(g);
  }
  clockAt = 0; /** How much of Mortar is left; a fall gives him back only a little. */ left = 1; private gift = 0;
  private guards(g: Game) { for (const [k, x, z] of GUARDS[this.zone]) this.put(g, k, x + 0.5, z + 0.5); }
  put(g: Game, k: Kind, x: number, z: number) { const y = g.voxels.floor(x, ISLANDS[this.zone].y + 5, z); if (y > 0) g.spawn(k, x, k === 'seer' ? y + 4 : y, z); }
  /** Newcomers rise in a ring round the beacon, on open ground and never next to Wick. */
  send(g: Game, who: Partial<Record<Kind, number>>, cx: number, cz: number, r0 = 9, r1 = 16) { const isle = ISLANDS[this.zone]; for (const [k, n] of Object.entries(who) as [Kind, number][]) for (let i = 0; i < n; i++) for (let t = 0; t < 40; t++) { const a = g.rand() * 6.283, r = r0 + g.rand() * (r1 - r0), x = Math.floor(cx + Math.cos(a) * r) + 0.5, z = Math.floor(cz + Math.sin(a) * r) + 0.5, y = g.voxels.floor(x, isle.y + 3, z); if (y < isle.y - 1 || y > isle.y + 2 || Math.hypot(x - g.player.x, z - g.player.z) < 6 || !g.voxels.free(x, y, z, k === 'brute' ? 1 : 0.5, 2.7)) continue; g.spawn(k, x, k === 'seer' ? y + 4 : y, z); break; } }
  light(g: Game) {
    const n = this.zone, isle = ISLANDS[n]; g.say({ t: 'lit', n, x: isle.beacon.x + 0.5, y: isle.y, z: isle.beacon.z + 0.5 }); this.lit++; this.zone++; this.lighting = false; this.charge = 0; g.player.hp = g.player.max;
    for (const f of g.foes) g.wound(f, 1e4, false, f.x, f.y, f.z, true); g.bolts = g.bolts.filter((b) => b.mine); if (n < 3) this.building.push(...bridgeBlocks(n));
    if (n === 0) { g.learn('rattle'); this.tell('lit1'); } if (n === 1) { g.learn('longlight'); this.tell('lit2'); } if (n === 2) this.tell('lit3'); if (n === 3) { this.won = true; this.wonAt = this.clock; this.tell('end'); g.say({ t: 'won' }); }
  }
  /** After a fall: back to the last beacon, with everything on this island as it was. */
  again(g: Game) {
    this.falls++; this.left = Math.min(1, this.left + 0.12); const n = this.zone, at = n ? ISLANDS[n - 1] : null, p = g.player; Object.assign(p, at ? { x: at.beacon.x + 0.5, y: at.y, z: at.beacon.z + (n === 3 ? 2.6 : -2.2) } : { x: START.x, y: START.y, z: START.z }, { vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: p.max, dash: 0, slide: 0, launched: 0 }); p.y = Math.max(p.y, g.voxels.floor(p.x, p.y + 4, p.z)); p.safe = { x: p.x, y: p.y, z: p.z };
    g.foes = []; g.bolts = []; g.quakes = []; g.down = false; this.entered = n - 1; this.lighting = false; this.charge = 0; this.boss = 0; this.half = false; for (const w of g.walls) if (g.voxels.get(w.x, w.y, w.z) === SPARK) g.voxels.set(w.x, w.y, w.z, AIR); g.walls = []; if (n === 0) this.told.delete('shoot'); this.lines = []; this.tell('fallen', true);
    while (this.building.length) { const q = this.building.shift()!; if (!g.voxels.solid(q.x, q.y, q.z)) g.voxels.set(q.x, q.y, q.z, BRIDGE_BLOCK); }
  }
}
