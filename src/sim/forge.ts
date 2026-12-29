/** What Nell does for coins: every spell and every gun goes from mark 1 to mark 5. Each mark hits harder; the third and the fifth change how it works. */
import { GUNS, type Hand } from './arms.ts';
import { SPELLS, type Spell } from './spells.ts';
export type Tool = Spell | Exclude<Hand, 'ember'>;
export const TOP = 5, STRONGER = 0.15;
/** Coins from mark 1 to 2, 2 to 3, and so on. */
export const COST = [50, 100, 160, 250];
export const TRAITS: Record<Tool, { three: string; five: string }> = {
  ember: { three: 'The fire splashes much wider', five: 'Casts a second ember beside the first' }, volt: { three: 'Jumps to four more instead of two', five: 'The thunderhead strikes twice' }, rime: { three: 'Three hits freeze instead of four', five: 'Whoever falls frozen bursts and freezes the rest' }, thorn: { three: 'The garden is bigger and lasts longer', five: 'Casts two seeds' }, heft: { three: 'The well reaches much further', five: 'Whoever stands beside is thrown too' },
  pip: { three: 'Eight more in the magazine', five: 'Keeps firing while you hold' }, rattle: { three: 'Shoots almost twice as straight', five: 'One bolt in six explodes' }, longlight: { three: 'Reloads in little more than half the time', five: 'A shot that finishes someone comes back' }, drum: { three: 'Twelve bolts instead of nine', five: 'Whatever it hits catches fire' },
};
export const TOOLS = Object.keys(TRAITS) as Tool[];
export const isSpell = (t: Tool): t is Spell => t in SPELLS;
export const nameOf = (t: Tool) => isSpell(t) ? SPELLS[t].name : GUNS[t].name, colourOf = (t: Tool) => isSpell(t) ? SPELLS[t].colour : GUNS[t].colour, harmOf = (t: Tool, mk: number) => Math.round((isSpell(t) ? SPELLS[t].dmg : GUNS[t].dmg) * (1 + STRONGER * (mk - 1)));
