import type { Spell } from './spells.ts';
/** What Wick can hold. The wand spends mana, which comes back alone; the guns spend a magazine. */
export type Hand = 'ember' | 'pip' | 'rattle' | 'longlight' | 'drum';
export interface Gun { name: string; about: string; dmg: number; /** Seconds between shots. */ every: number; auto: boolean; mag: number; reload: number; /** Widest and narrowest cone, in radians. */ spread: [number, number]; speed: number; kick: number; zoom: number; head: number; colour: number }
export const ORDER: Hand[] = ['ember', 'pip', 'rattle', 'longlight', 'drum'];
export const GUNS: Record<Hand, Gun> = {
  ember: { name: 'Ember', about: 'Wand. Hold right click for the big spell', dmg: 24, every: 0.3, auto: true, mag: 0, reload: 0, spread: [0.006, 0.002], speed: 46, kick: 0.7, zoom: 1, head: 1.5, colour: 0xff8a2a },
  pip: { name: 'Pistol', about: 'One click, one bolt', dmg: 21, every: 0.17, auto: false, mag: 14, reload: 1.05, spread: [0.014, 0.003], speed: 105, kick: 1, zoom: 1.3, head: 2, colour: 0x5fe3ff },
  rattle: { name: 'Machine gun', about: 'Hold to fire. Loud, fast, a little rude', dmg: 11, every: 0.075, auto: true, mag: 42, reload: 1.6, spread: [0.05, 0.016], speed: 105, kick: 0.45, zoom: 1.35, head: 1.6, colour: 0x8dff6a },
  longlight: { name: 'Sniper', about: 'Right click to look far. Aim at the head', dmg: 95, every: 1.05, auto: false, mag: 5, reload: 2, spread: [0.05, 0], speed: 0, kick: 3.4, zoom: 4, head: 2, colour: 0xff6ad5 },
  drum: { name: 'Shotgun', about: 'Get close: it hits hard and pushes them away', dmg: 16, every: 0.72, auto: false, mag: 6, reload: 1.7, spread: [0.075, 0.055], speed: 95, kick: 2.8, zoom: 1.15, head: 1.4, colour: 0xffc23d },
};
/** Metres at which the shotgun still does everything it can, and those at which it does the least. */
export const CLOSE = 8, FAR = 24;
export const CHARGE = 0.75, MANA = 100;
export interface Arms { hand: Hand; owned: Hand[]; ammo: Record<Hand, number>; mana: number; manaAt: number; next: number; reload: number; draw: number; charge: number; aim: number; heat: number; held: boolean; /** What the wand is made of, and what else it knows. */ spell: Spell; spells: Spell[] }
export const newArms = (): Arms => ({ hand: 'ember', owned: ['ember', 'pip'], ammo: { ember: 0, pip: 14, rattle: 42, longlight: 5, drum: 6 }, mana: MANA, manaAt: 0, next: 0, reload: 0, draw: 0, charge: 0, aim: 0, heat: 0, held: false, spell: 'ember', spells: ['ember'] });
export const spread = (a: Arms, moving: number) => { const [wide, tight] = GUNS[a.hand].spread; return tight + (wide - tight) * (1 - a.aim) * (0.35 + 0.35 * Math.min(1, moving / 8) + 0.3 * a.heat) + tight * a.heat; };
