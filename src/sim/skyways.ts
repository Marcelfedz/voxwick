/** The sky routes of every world, two in each: one anybody can finish and one that asks for more. Each world has its own kind of trouble. */
import type { Leap, Route, Stone } from './routes.ts';
const l = (gap: number, turn = 0, up = 0, more: Partial<Leap> = {}): Leap => ({ gap, turn, up, ...more }), k = (kind: Stone, more: Partial<Leap> = {}): Partial<Leap> => ({ kind, ...more }), flag = (gap: number, turn = 0, up = 0): Leap => l(gap, turn, up, { kind: 'flag', wide: 3 }), end = (gap: number, turn = 0, up = 0): Leap => l(gap, turn, up, { kind: 'end', wide: 4.6 });
const petal = k('crumble'), on = (beat: 0 | 1, more: Partial<Leap> = {}) => k('blink', { beat, ...more }), lift = (x: number, y: number, z: number, every = 5): Partial<Leap> => k('lift', { by: [x, y, z], every, wide: 2.6 }), puff = k('bounce', { wide: 2.8 });
export const ROUTES: Record<string, Route[]> = {
  sunbreak: [
    { id: 'washing', name: 'The washing line', about: 'Fennel hung her sheets up here once. Once', hard: 1, zone: 0, look: 'petal', from: { x: 24.5, y: 15, z: 176.5 }, way: 90, gold: 22, prize: { relic: 'heels' },
      leaps: [l(2, 0, 0.6), l(2.2, -30, 0.8), l(2.4, -40, 1), l(2.4, 0, 1), flag(2.6, -10, 1), l(2.4, 0, 0.8, petal), l(2.4, -45, 0.8, petal), l(2.6, -60, 1), flag(2.6, -40, 1.2), l(2.6, 0, 0.6, petal), l(2.6, 10, 0.6, petal), l(3, 40, 1), end(3, 50, 1.2)] },
    { id: 'vane', name: 'The weathervane', about: 'Mortar put one on the highest rock he could throw', hard: 2, zone: 2, look: 'petal', from: { x: 81.7, y: 19, z: 74.5 }, way: 180, gold: 24, prize: { hat: 'party' },
      leaps: [l(3, 0, 1), l(3, 60, 1.4, petal), l(3.2, 60, 1.4, petal), l(3.4, 60, 1.2, lift(0, 4, 0)), flag(3, 0, 4), l(3.4, 30, 1, petal), l(3.4, -20, 1, petal), l(3.4, -40, 1.2, petal), l(3.6, -50, 0.6, lift(-4, 0, 0)), flag(3.4, -60, 1.4), l(3.6, -30, 1.4, petal), l(3.8, -30, 1.4, petal), l(3.8, -20, 1.4, petal), end(3.6, 0, 1.4)] },
  ],
  glasswater: [
    { id: 'gulls', name: 'Gull steps', about: 'Ice does not like to be stood on', hard: 1, zone: 0, look: 'ice', from: { x: 24.5, y: 14, z: 168.5 }, way: 90, gold: 22, prize: { relic: 'breath' },
      leaps: [l(2.4, 0, 0.8), l(2.6, -40, 0.8, petal), l(2.6, -50, 0.8, petal), flag(2.8, 0, 0.8), l(2.4, 0, 0.4, puff), l(3, 0, 5.4), flag(2.8, 60, 1), l(2.8, 40, 0.6, petal), l(2.8, 20, 0.6, petal), l(2.8, 30, 0.8, petal), l(2.4, 0, 0.2, puff), end(3, 40, 5.6)] },
    { id: 'mast', name: 'Above the masts', about: 'One breath of the sea at a time', hard: 2, zone: 1, look: 'ice', from: { x: 85.5, y: 13, z: 118.5 }, way: 0, gold: 27, prize: { hat: 'captain' },
      leaps: [l(3, 0, 1, petal), l(3, 0, 0.4, puff), l(3.2, 30, 5.6), l(3.2, 30, 1, petal), flag(3.2, 30, 1), l(3.4, 60, 0.4, lift(0, 0, 5)), l(3.2, 0, 1, petal), l(3.2, 20, 0.4, puff), l(3.2, 0, 5.4, petal), flag(3.4, 0, 1), l(3.6, -40, 1, petal), l(3.6, -40, 1, petal), l(3.4, -40, 0.4, lift(0, 5, 0)), end(3.4, -30, 5)] },
  ],
  rustroot: [
    { id: 'spores', name: 'Spore road', about: 'The mushrooms are pleased to help', hard: 2, zone: 0, look: 'leaf', from: { x: 72, y: 15, z: 172.5 }, way: 270, gold: 25, prize: { relic: 'bark' },
      leaps: [l(2.8, 0, 0.6, puff), l(3, 40, 5.4), l(3, 40, 1), l(3, 0, 0.6, lift(0, 0, -4)), flag(3, 0, 1), l(3, 50, 0.4, puff), l(3.2, 0, 5.8, petal), l(3.2, 30, 1), l(3, 30, 0.6, lift(-4, 0, 0)), flag(3, 0, 1), l(3, 0, 0.4, puff), l(3, 40, 5.4), end(3, 40, 1)] },
    { id: 'antenna', name: 'The last antenna', about: 'It is still listening for an answer', hard: 3, zone: 2, look: 'leaf', from: { x: 15.5, y: 19, z: 70.5 }, way: 0, gold: 35, prize: { hat: 'flower' },
      leaps: [l(3.6, 0, 1.4), l(3.8, -10, 1, lift(0, 5, 0)), l(3.6, 20, 5, petal), l(3.8, 40, 1.4, petal), flag(3.8, 40, 1.2), l(3.6, 40, 0.4, puff), l(3.8, 0, 6, petal), l(4, 30, 1, lift(0, 0, 5, 4)), l(3.8, 30, 1.4, petal), flag(3.8, 30, 1.4), l(4, 30, 1.6, petal), l(4.2, 30, 1.6, petal), l(4, 30, 0.6, puff), l(4, 30, 6, lift(5, 0, 0, 4)), flag(4, 0, 1.4), l(4.2, 0, 1.6, petal), l(4.2, -30, 1.6, petal), end(4, -30, 1.6)] },
  ],
  neonhollow: [
    { id: 'beat', name: 'The beat', about: 'Pink, then blue. Never both', hard: 2, zone: 0, look: 'neon', from: { x: 71.5, y: 15, z: 168.5 }, way: 270, gold: 35, prize: { relic: 'gears' },
      leaps: [l(2.6, 0, 0.6), l(2.8, -30, 0.8, on(0)), l(2.8, -30, 0.8, on(1)), l(2.8, -30, 0.8, on(0)), flag(2.8, 0, 0.8), l(3, 0, 0.6, on(1)), l(3, -60, 0.6, on(0)), l(3, -60, 0.6, on(1)), flag(3, -40, 0.6), l(3, 0, 0.6, on(0)), l(3, 40, 0.6, on(1)), l(3, 60, 0.6, on(0)), end(3, 40, 0.8)] },
    { id: 'rush', name: 'Rush hour', about: 'The city does not wait', hard: 3, zone: 2, look: 'neon', from: { x: 14.6, y: 19, z: 74.5 }, way: 0, gold: 46, prize: { hat: 'tophat' },
      leaps: [l(3.4, 0, 1), l(3.4, -30, 1, petal), l(3.4, -30, 1, lift(0, 5, 0, 4)), flag(3.4, -30, 5), l(3.8, 0, 1, on(0)), l(3.6, 0, 1, on(1)), l(4, 0, 1, petal), l(3.8, 10, 0.6, lift(6, 0, 0, 4)), flag(3.8, 40, 1.2), l(3.8, 90, 1, on(1)), l(3.8, 40, 1, on(0)), l(3.6, 10, 1, on(1)), l(4, 0, 1, petal), flag(4, -40, 1), l(3.6, -50, 0.4, puff), l(3.4, -20, 5.2), l(4, -20, 1, on(0)), l(3.8, 0, 1, on(1)), end(3.8, 0, 1)] },
  ],
};
