/** What the browser keeps: settings, records, and Wick's journey through the worlds. */
import type { Hero } from './sim/game.ts';
import { REALMS } from './sim/realms.ts';
import type { Past } from './sim/story.ts';
import type { Lang } from './lang.ts';
export interface Settings { /** Empty until it has been chosen. */ lang: Lang | ''; sense: number; volume: number; fov: number; shake: boolean }
export interface Journey { hero: Hero | null; pasts: Record<string, Past>; /** The world visited last. */ at: string; /** Achievements, and how far the ones that count have got. */ feats: string[]; tally: Record<string, number> }
const kept = (() => { try { return JSON.parse(localStorage.getItem('voxwick') ?? '{}'); } catch { return {}; } })();
export const settings: Settings = { lang: '', sense: 1, volume: 0.8, fov: 82, shake: true, ...kept.settings };
export const best: { wave: number; score: number } = { wave: 0, score: 0, ...kept.best };
export const journey: Journey = { hero: null, pasts: {}, at: 'sunbreak', feats: [], tally: {}, ...kept.journey };
export const keep = () => { try { localStorage.setItem('voxwick', JSON.stringify({ settings, best, journey })); } catch { /* private window */ } };
/** A world opens when the one before it is awake. */
export const open = (n: number) => n === 0 || !!journey.pasts[REALMS[n - 1]?.id]?.done;
export const wipe = () => { Object.assign(journey, { hero: null, pasts: {}, at: 'sunbreak', feats: [], tally: {} }); keep(); };
