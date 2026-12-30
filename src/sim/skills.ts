/** The skill map: three paths that grow out of Wick. Every level gives one point; one point, one step. */
import type { Game } from './game.ts';
export type Way = 'magic' | 'guns' | 'body';
export interface Skill { id: string; way: Way; /** Place on the path, 1 to 5. */ step: number; name: string; /** What it does at n points, in a handful of words. */ says: (n: number) => string; most: number; take: (g: Game) => void }
export const WAYS: Record<Way, { name: string; colour: number }> = { magic: { name: 'Magic', colour: 0xff8a2a }, guns: { name: 'Guns', colour: 0x5fe3ff }, body: { name: 'Body', colour: 0x8dff6a } };
export const SKILLS: Skill[] = [
  { id: 'hot', way: 'magic', step: 1, name: 'Hot hands', says: (n) => `Spells hit ${n * 20}% harder`, most: 5, take: (g) => { g.mods.fire += 0.2; } },
  { id: 'river', way: 'magic', step: 2, name: 'Wide river', says: (n) => `Mana comes back ${n * 40}% faster`, most: 3, take: (g) => { g.mods.mana += 0.4; } },
  { id: 'kiss', way: 'magic', step: 3, name: 'Ember kiss', says: (n) => `Ember leaves them burning for ${n * 24}`, most: 3, take: (g) => { g.mods.burn += 24; } },
  { id: 'thanks', way: 'magic', step: 4, name: 'Warm thanks', says: (n) => `Each one you beat heals you ${n * 4}`, most: 3, take: (g) => { g.mods.leech += 4; } },
  { id: 'echo', way: 'magic', step: 5, name: 'Echo', says: () => 'One big spell in three is free', most: 1, take: (g) => { g.mods.echo = 1; } },
  { id: 'tuned', way: 'guns', step: 1, name: 'Fine tuning', says: (n) => `Guns hit ${n * 20}% harder`, most: 5, take: (g) => { g.mods.gun += 0.2; } },
  { id: 'pockets', way: 'guns', step: 2, name: 'Deep pockets', says: (n) => `Magazines hold ${n * 34}% more`, most: 3, take: (g) => { g.mods.mag += 0.34; } },
  { id: 'quick', way: 'guns', step: 3, name: 'Quick fingers', says: (n) => `Reload ${n * 30}% faster`, most: 3, take: (g) => { g.mods.reload += 0.3; } },
  { id: 'cracker', way: 'guns', step: 4, name: 'Firecracker', says: (n) => `A finishing head shot explodes for ${n * 42}`, most: 3, take: (g) => { g.mods.pop += 42; } },
  { id: 'steady', way: 'guns', step: 5, name: 'Dead eye', says: () => 'Head shots hit half as hard again', most: 1, take: (g) => { g.mods.eye = 0.5; } },
  { id: 'heart', way: 'body', step: 1, name: 'Big heart', says: (n) => `${n * 25} more health`, most: 4, take: (g) => { g.player.max += 25; g.player.hp += 25; } },
  { id: 'coat', way: 'body', step: 2, name: 'Thick coat', says: (n) => `Everything hurts ${n * 12}% less`, most: 3, take: (g) => { g.mods.guard += 0.12; } },
  { id: 'legs', way: 'body', step: 3, name: 'Long legs', says: (n) => `Run ${n * 8}% faster`, most: 3, take: (g) => { g.player.speed += 0.08; } },
  { id: 'feather', way: 'body', step: 4, name: 'Feather', says: () => 'One more jump in the air', most: 1, take: (g) => { g.player.extra++; } },
  { id: 'wind', way: 'body', step: 5, name: 'Second wind', says: () => 'Beating someone gives the dash back', most: 1, take: (g) => { g.mods.wind = 1; } },
];
/** Which step opens each one: a row is read from left to right. */
export const AFTER: Record<number, number[]> = { 1: [], 2: [1], 3: [2], 4: [3], 5: [4] };
export const skill = (id: string) => SKILLS.find((q) => q.id === id)!;
/** Experience from one level to the next. */
export const need = (level: number) => 45 + level * 30;
