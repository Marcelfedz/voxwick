/** What a world is made of. Each world is one file with one of these; the rules do not know which one is being played. */
import type { Hand } from './arms.ts';
import type { Kind } from './foe.ts';
import { AIR, LIGHT, PAD } from './blocks.ts';
import type { Spell } from './spells.ts';
import type { Chapter } from './plot.ts';
import type { Route } from './routes.ts';
import type { Trial } from './trials.ts';
import { SY, type Voxels } from './voxels.ts';
export interface Spot { x: number; y: number; z: number }
export interface Island { name: string; x: number; z: number; rx: number; rz: number; y: number; beacon: { x: number; z: number } }
/** Bridges run north and appear, block by block, when the beacon before them is lit. */
export interface Bridge { x: number; x1?: number; z0: number; z1: number; y0: number; y1: number }
/** A pad throws whoever steps on it with this speed. */
export interface Pad extends Spot { vx: number; vy: number; vz: number }
/** A line across an island: a train comes along it every so many seconds, after its horn. */
export interface Rail { zone: number; axis: 'x' | 'z'; lane: number; y: number; dir: 1 | -1; every: number; first: number }
export interface Line { id: string; who: string; text: string }
export type Prize = { relic: string } | { spell: Spell } | { heart: number } | { mana: number } | { hat: string };
/** A chest: open to whoever finds it, guarded by an ambush, or shut until every prism is found. */
export interface Chest extends Spot { id: string; name: string; zone: number; lock?: 'ambush' | 'prisms'; prize: Prize }
/** Someone the Hush turned to grey. Waking them brings a story and sometimes a job. */
export interface Folk extends Spot { id: string; name: string; zone: number; coat: number; hair: number; yaw: number; says: string[]; after: string; job?: string }
export interface Job { id: string; name: string; zone: number; task: string; prize: Prize; done: string; kind: 'gather' | 'light' | 'race' | 'hunt'; /** Things to pick up, lanterns to hit or rings to cross. */ spots: Spot[]; /** Seconds allowed, for lanterns and races. */ time?: number; foe?: { kind: Kind; name: string; grow: number; hp: number }; look?: 'seed' | 'cog' | 'bell' | 'fuse' | 'ticket' }
export interface Realm {
  id: string; number: number; name: string; place: string; intro: string[]; islands: Island[]; start: Spot & { yaw: number }; bridges: Bridge[]; pads: Pad[]; rails?: Rail[]; /** Where Nell sets up, one for each island but the last, once its beacon is lit. */ forges: Spot[]; prisms: Spot[]; chests: Chest[]; folk: Folk[]; jobs: Job[]; build: () => Voxels;
  /** Who lives here: one that shoots, one that bites, a heavy one and another. */ cast: [Kind, Kind, Kind, Kind]; /** Who waits on each island: kind, x, z. */ guards: [Kind, number, number][][]; /** Who comes while each beacon is being lit. */ bands: { after: number; who: Partial<Record<Kind, number>> }[][]; /** Lines of stones in the air, for whoever wants them. */ routes: Route[]; /** What this world is about, in one line. */ purpose: string; /** What each island needs before its beacon can burn; the last one has its guardian. */ plot: Chapter[]; /** How each beacon is lit. */ trials: Trial[]; lighting: number[]; /** How far each beacon throws its colour. */ reach: number[];
  /** What each beacon teaches. */ gifts: (Hand | Exclude<Spell, 'ember'> | null)[]; boss: { kind: Kind; name: string; task: string; at: Spot }; /** What the last beacon teaches the wand. */ spell: Spell; lines: Record<string, Line[]>; page: string; /** How much harder than the first world. */ tough: number; harsh: number; /** Falling below this is a fall. */ low: number; next: string;
}
export const say = (id: string, text: string, who = 'Bit'): Line => ({ id, who, text });
/** The blocks of a bridge in the order they appear. */
export function bridgeBlocks(b: Bridge) {
  const out: Spot[] = [];
  for (let z = b.z0 + 3; z >= b.z1 - 3; z--) { const t = Math.min(1, Math.max(0, (b.z0 - z) / (b.z0 - b.z1))), y = Math.round(b.y0 + (b.y1 - b.y0) * t) - 1, cx = Math.round(b.x + ((b.x1 ?? b.x) - b.x) * t); for (let x = cx - 2; x <= cx + 2; x++) if (y < SY) out.push({ x, y, z }); }
  return out;
}
export const BRIDGE_BLOCK = LIGHT;
/** Clears the way above each pad and lays it. */
export function layPads(v: Voxels, pads: Pad[]) { for (const p of pads) { v.box(p.x - 1, p.y - 1, p.z - 1, p.x + 1, p.y - 1, p.z + 1, PAD); v.box(p.x - 1, p.y, p.z - 1, p.x + 1, p.y + 9, p.z + 1, AIR); } }
