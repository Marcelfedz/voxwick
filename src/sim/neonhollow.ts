/** World 4, Neon Hollow: a city that hangs from the roof of a cavern. A stop at the end of the line, a night market among houses that stand on their roofs, a switchyard and the great station. Trains cross it all. North is -z. */
import { AIR, CLOTH, CORE, GIRDER, LAMP, METAL, NEON, PANEL, PLANK, RAIL, ROOF, RUST, SAND, SHRINE, STREET, TIMBER, TOWER } from './blocks.ts';
import { hash, plant, shrine, corner, frame, post } from './build.ts';
import { PLOTS } from './people.ts';
import { ROUTES } from './skyways.ts';
import { layPads, say, type Island, type Pad, type Rail, type Realm } from './realm.ts';
import { SX, Voxels } from './voxels.ts';

const ISLANDS: Island[] = [
  { name: 'The Last Stop', x: 48, z: 168, rx: 21, rz: 18, y: 14, beacon: { x: 48, z: 158 } }, { name: 'The Night Market', x: 48, z: 118, rx: 35, rz: 24, y: 14, beacon: { x: 48, z: 101 } },
  { name: 'The Switchyard', x: 48, z: 71, rx: 30, rz: 17, y: 18, beacon: { x: 48, z: 60 } }, { name: 'Grand Central', x: 48, z: 26, rx: 25, rz: 21, y: 18, beacon: { x: 48, z: 9 } },
];
const PADS: Pad[] = [
  { x: 30, z: 110, y: 14, vx: -5.2, vy: 21, vz: 0 }, { x: 31, z: 130, y: 14, vx: -5.2, vy: 21, vz: 0 }, { x: 65, z: 130, y: 14, vx: 5.4, vy: 21, vz: 0 }, { x: 74, z: 128, y: 23, vx: 0, vy: 17, vz: -12 },
  { x: 65, z: 61, y: 18, vx: 4.6, vy: 23, vz: 0 }, { x: 54, z: 61, y: 18, vx: 0, vy: 20.5, vz: 3 },
];
const RAILS: Rail[] = [
  { zone: 0, axis: 'x', lane: 171.5, y: 14, dir: 1, every: 11, first: 5 }, { zone: 1, axis: 'x', lane: 121.5, y: 14, dir: -1, every: 10, first: 6 },
  { zone: 2, axis: 'x', lane: 79.5, y: 18, dir: 1, every: 10, first: 4 }, { zone: 2, axis: 'x', lane: 69.5, y: 18, dir: -1, every: 12, first: 9 },
];
/** The towers that hang down from the roof: corner, width, depth and how low they come. The renderer goes on with them above the blocks. */
export const TOWERS: [number, number, number, number, number][] = [
  [2, 150, 9, 9, 24], [82, 156, 10, 9, 21], [85, 178, 8, 9, 30], [1, 176, 9, 10, 27], [0, 116, 9, 10, 25], [87, 126, 8, 10, 23], [0, 94, 9, 8, 20], [86, 98, 9, 9, 28], [3, 64, 9, 9, 29], [84, 70, 10, 9, 25], [2, 30, 10, 10, 27], [84, 14, 10, 10, 23], [85, 42, 9, 8, 30], [5, 46, 8, 8, 22], [3, 6, 9, 9, 31], [55, 114, 8, 7, 33], [33, 135, 7, 6, 35], [28, 58, 7, 6, 36],
];
/** A square of city with a lit rim, and under it the rooms of whoever lives below. */
function plate(v: Voxels, i: Island, rim: number) {
  for (let x = i.x - i.rx; x <= i.x + i.rx; x++) for (let z = i.z - i.rz; z <= i.z + i.rz; z++) {
    const q = (((x - i.x) / i.rx) ** 4 + ((z - i.z) / i.rz) ** 4) ** 0.25; if (q > 1) continue;
    v.set(x, i.y - 1, z, q > 0.95 && Math.abs(x - 48) > 3 ? rim : STREET); v.set(x, i.y - 2, z, METAL); v.set(x, i.y - 3, z, CORE); if (q < 0.97) v.set(x, i.y - 4, z, METAL);
    if (x % 8 && z % 8 && q < 0.94) { const deep = Math.floor(hash(x >> 3, z >> 3, 5) * (i.y - 4) * (1.25 - q * 0.6)); for (let j = 0; j < deep && i.y - 5 - j > 0; j++) v.set(x, i.y - 5 - j, z, TOWER); }
  }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.box(i.x + Math.round(a * i.rx * 0.8), i.y, i.z + Math.round(b * i.rz * 0.8), i.x + Math.round(a * i.rx * 0.8), 47, i.z + Math.round(b * i.rz * 0.8), GIRDER);
}
function track(v: Voxels, y: number, z: number) { for (let x = 0; x < SX; x++) { v.box(x, y - 1, z - 1, x, y - 1, z + 1, RAIL); v.set(x, y - 1, z, x % 2 ? TIMBER : STREET); if (!v.get(x, y - 2, z)) v.box(x, y - 2, z - 1, x, y - 2, z + 1, METAL); v.box(x, y, z - 1, x, y + 4, z + 1, AIR); } }
/** A carriage left on the side: hollow, with a door to the north. */
function wagon(v: Voxels, x: number, z: number, y: number, long: number) { const x1 = x + long - 1; v.box(x, y, z, x1, y + 4, z + 3, METAL); v.box(x, y, z, x1, y, z + 3, RUST); v.box(x, y + 4, z + 1, x1, y + 4, z + 2, CLOTH); v.box(x + 1, y, z + 1, x1 - 1, y + 3, z + 2, AIR); for (let a = x + 1; a < x1; a++) if ((a - x) % 3) { v.set(a, y + 2, z, PANEL); v.set(a, y + 2, z + 3, PANEL); } v.box(x + 5, y, z, x + 6, y + 2, z, AIR); v.box(x, y + 4, z, x1, y + 4, z, NEON); v.box(x, y + 4, z + 3, x1, y + 4, z + 3, NEON); v.set(x + 2, y + 3, z + 1, LAMP); v.set(x1 - 2, y + 3, z + 2, LAMP); }
function stall(v: Voxels, x: number, z: number, y: number, rim: number, back: 1 | -1) { for (const [a, b] of [[0, 0], [4, 0], [0, 3], [4, 3]]) post(v, x + a, z + b, y, 4, 0.26, 0.6); v.box(x - 1, y + 4, z - 1, x + 5, y + 4, z + 4, CLOTH); v.box(x, y + 5, z + 1, x + 4, y + 5, z + 2, CLOTH); const front = back > 0 ? z : z + 3; v.box(x + 1, y, front, x + 3, y, front, PLANK); v.box(x, y + 3, front, x + 4, y + 3, front, rim); v.set(x + 2, y + 3, z + (back > 0 ? 2 : 1), LAMP); }
/** A house that stands on its roof. What was its floor is now a terrace. */
function flipped(v: Voxels, x: number, z: number, y: number) {
  for (let j = 0; j < 4; j++) { v.box(x, y + j, z + 3 - j, x + 8, y + j, z + 5 + j, ROOF); if (j) v.box(x, y + j, z + 4 - j, x + 8, y + j, z + 4 + j, SAND); } v.box(x, y + 4, z, x + 8, y + 7, z + 8, SAND); v.box(x + 1, y + 4, z + 1, x + 7, y + 7, z + 7, AIR); for (const [a, b] of [[0, 0], [8, 0], [0, 8], [8, 8]]) corner(v, x + a, z + b, y + 4, 4, a ? 1 : 0, b ? 1 : 0);
  for (const b of [0, 8]) { v.box(x + 1, y + 5, z + b, x + 2, y + 6, z + b, PANEL); v.box(x + 6, y + 5, z + b, x + 7, y + 6, z + b, PANEL); v.box(x + 4, y + 5, z + b, x + 4, y + 7, z + b, AIR); } v.box(x, y + 5, z + 3, x, y + 6, z + 5, PANEL); v.box(x + 8, y + 5, z + 3, x + 8, y + 6, z + 5, PANEL); v.box(x, y + 8, z, x + 8, y + 8, z + 8, PLANK); v.set(x + 4, y + 4, z + 4, LAMP); for (const [b, o] of [[0, -1], [8, 1]] as const) { frame(v, x + 1, y + 5, z + b, 'x', 2, 2, o); frame(v, x + 6, y + 5, z + b, 'x', 2, 2, o); frame(v, x + b, y + 5, z + 3, 'z', 3, 2, o); }
}
function build() {
  const v = new Voxels(), [stop, market, yard, central] = ISLANDS; plate(v, stop, NEON); plate(v, market, PANEL); plate(v, yard, NEON); plate(v, central, PANEL);
  for (const [x, z, w, d, low] of TOWERS) { v.box(x, low, z, x + w - 1, 47, z + d - 1, TOWER); v.box(x, low, z, x + w - 1, low, z + d - 1, hash(x, z, 3) > 0.5 ? NEON : PANEL); v.box(x + 1, low, z + 1, x + w - 2, low, z + d - 2, METAL); v.box(x + (w >> 1), low - 3, z + (d >> 1), x + (w >> 1), low - 1, z + (d >> 1), GIRDER); v.set(x + (w >> 1), low - 4, z + (d >> 1), LAMP); }
  // lights down the middle of the avenue
  for (const i of [stop, market, yard]) for (let z = i.z - i.rz + 1; z < i.z + i.rz; z++) if (z % 5 === 0) for (const x of [44, 52]) if (v.get(x, i.y - 1, z) === STREET) v.set(x, i.y - 1, z, PANEL);
  // ---- the last stop: a line that crosses, a shelter and a carriage nobody came back for
  track(v, 14, 171); wagon(v, 30, 175, 14, 12); v.box(43, 14, 176, 43, 15, 177, PLANK); v.box(44, 14, 176, 44, 14, 177, PLANK);
  for (const [x, z] of [[55, 174], [64, 174], [55, 181], [64, 181]]) v.box(x, 14, z, x, 17, z, GIRDER); v.box(54, 18, 173, 65, 18, 182, METAL); for (let x = 54; x <= 65; x++) { v.set(x, 18, 173, NEON); v.set(x, 18, 182, NEON); } v.box(57, 14, 180, 62, 14, 180, PLANK); v.set(60, 17, 178, LAMP); v.box(57, 15, 182, 62, 16, 182, PANEL);
  for (const [x, z, t, k] of [[30, 163, 7, 'parasol'], [66, 162, 6, 'wire'], [35, 183, 5, 'wire'], [33, 155, 6, 'parasol'], [63, 155, 7, 'parasol'], [39, 165, 4, 'wire']] as const) plant(v, k, x, z, 14, t); shrine(v, stop);
  // ---- the night market: houses on their roofs, stalls and one line through the middle
  track(v, 14, 121); for (const [x, z] of [[17, 106], [18, 126], [70, 126], [70, 104]]) flipped(v, x, z, 14); for (const [x, z, k, b] of [[34, 127, NEON, 1], [57, 127, PANEL, 1], [36, 112, PANEL, -1], [56, 107, NEON, -1], [38, 134, NEON, 1], [58, 135, NEON, 1]] as const) stall(v, x, z, 14, k, b);
  for (const [x, z, t, k] of [[42, 139, 6, 'wire'], [54, 139, 7, 'parasol'], [28, 118, 7, 'parasol'], [66, 117, 6, 'wire'], [31, 103, 5, 'wire'], [64, 99, 7, 'parasol'], [54, 113, 4, 'wire']] as const) plant(v, k, x, z, 14, t); shrine(v, market);
  // ---- the switchyard: two lines, carriages between them, a gantry and the signal tower
  track(v, 18, 79); track(v, 18, 69); wagon(v, 24, 73, 18, 12); wagon(v, 60, 73, 18, 12); v.box(37, 18, 74, 37, 19, 75, RUST); v.box(38, 18, 74, 38, 18, 75, RUST); v.box(56, 18, 73, 57, 19, 74, RUST);
  v.box(70, 18, 60, 72, 26, 62, TOWER); v.box(69, 27, 59, 73, 27, 63, METAL); v.set(71, 25, 63, NEON); v.set(71, 23, 63, PANEL); v.box(36, 25, 64, 60, 25, 65, METAL); for (const x of [36, 60]) v.box(x, 18, 65, x, 24, 65, GIRDER); for (let x = 38; x < 60; x += 5) v.set(x, 24, 64, x % 2 ? NEON : PANEL);
  for (const [x, z, t, k] of [[24, 63, 6, 'wire'], [33, 84, 6, 'parasol'], [64, 84, 6, 'wire'], [34, 57, 5, 'parasol']] as const) plant(v, k, x, z, 18, t); shrine(v, yard);
  // ---- grand central: its floor is a clock
  for (let x = 20; x < 77; x++) for (let z = 3; z < 49; z++) { if (v.get(x, 17, z) !== STREET) continue; const dx = (x - 48) / 1.15, dz = z - 26, r = Math.hypot(dx, dz), a = ((Math.atan2(dx, -dz) / 6.2832 * 12) % 12 + 12) % 12, off = Math.abs(a - Math.round(a)) * r; if (r < 3.2 || (r > 15.2 && r < 16.4)) v.set(x, 17, z, SHRINE); else if (r > 11.4 && r < 14.4 && off < 1.1) v.set(x, 17, z, Math.round(a) % 3 ? PANEL : NEON); }
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * 6.2832, x = Math.round(48 + Math.sin(a) * 21), z = Math.round(26 + Math.cos(a) * 17); if (Math.abs(x - 48) < 5 || !v.get(x, 17, z)) continue; v.box(x, 18, z, x + 1, 23, z + 1, TOWER); v.box(x, 24, z, x + 1, 24, z + 1, METAL); v.set(x, 25, z, LAMP); }
  for (const [x, z] of [[38, 18], [58, 18], [38, 35], [58, 35]]) v.box(x, 18, z, x + 1, 19, z, SHRINE); shrine(v, central); v.box(45, 18, 44, 51, 23, 50, AIR); layPads(v, PADS); return v;
}
export const NEONHOLLOW: Realm = {
  id: 'neonhollow', number: 4, name: 'Neon Hollow', place: 'A city hanging upside down from a cavern roof',
  intro: ['When the Stack broke, one city fell upwards. It stuck to the roof of a cavern, and the people hung new signs and got on with it.', 'It ran on time. Everybody was proud of that. Then someone was late, once, for the only train that mattered, and the station master stopped the clock.', 'Bit has told you everything it remembers. Now you have to walk next to it.'],
  islands: ISLANDS, start: { x: 48.5, y: 14, z: 180.5, yaw: 0 }, bridges: [{ x: 48, z0: 151, z1: 141, y0: 14, y1: 14 }, { x: 48, z0: 95, z1: 87, y0: 14, y1: 18 }, { x: 48, z0: 55, z1: 46, y0: 18, y1: 18 }], pads: PADS, rails: RAILS, build,
  forges: [{ x: 56.5, y: 14, z: 160.5 }, { x: 38.5, y: 14, z: 102.5 }, { x: 41.5, y: 18, z: 59.5 }],
  prisms: [{ x: 31.5, y: 19.9, z: 176.5 }, { x: 20.5, y: 23.9, z: 132.5 }, { x: 77.5, y: 23.9, z: 105.5 }, { x: 26.5, y: 23.9, z: 74.5 }, { x: 39.5, y: 26.9, z: 64.8 }],
  chests: [
    { id: 'lostcar', name: 'The carriage nobody came back for', zone: 0, x: 32.5, y: 14, z: 176.8, prize: { heart: 20 } }, { id: 'terrace', name: 'A floor that was a ceiling', zone: 1, x: 19.5, y: 23, z: 108.5, prize: { mana: 20 } },
    { id: 'mailcar', name: 'Mail, return to sender', zone: 2, x: 69.5, y: 18, z: 74.8, lock: 'ambush', prize: { heart: 20 } }, { id: 'signalbox', name: 'The five-lock chest', zone: 2, x: 72.5, y: 28, z: 61.5, lock: 'prisms', prize: { heart: 30 } },
  ],
  folk: [
    { id: 'ines', name: 'Ines', zone: 0, x: 43.5, y: 14, z: 166.5, yaw: -0.8, coat: 0xffb347, hair: 0x2d3448, job: 'signals', says: ['Mind your head. No. The other way up. You get used to it.', 'The signals went out and the trains did not notice. Could you give them a spark, before somebody crosses?'], after: 'Green all the way down the line. Look at that.' },
    { id: 'baz', name: 'Baz', zone: 1, x: 42.5, y: 14, z: 132.5, yaw: -0.6, coat: 0xd9584a, hair: 0x5b3a48, job: 'nine', says: ['Noodles! Hot noodles! ...Cold noodles. How long was I out?', 'That digging thing they call the Nine Fifteen is going through my cellar. Which is above us. It is complicated. Make it stop?'], after: 'Every tenth bowl is free. You look like a tenth bowl.' },
    { id: 'pim', name: 'Pim', zone: 1, x: 54.5, y: 14, z: 125.5, yaw: 0.6, coat: 0x5fe3ff, hair: 0xf0c35a, job: 'roofs', says: ['Everyone here walks on ceilings and nobody RUNS on them. What a waste.', 'East pad, then the terrace pad, over the trains, and down. Do not look up. I mean down.'], after: 'Told you. Best street in town, and it has no street.' },
    { id: 'odile', name: 'Odile', zone: 1, x: 44.5, y: 14, z: 108.5, yaw: -0.5, coat: 0x6d4bb0, hair: 0xe9edf5, says: ['I wound the big clock for thirty years. He used to bring me tea at ten past four.', 'His daughter was leaving on the four o\'clock. He was seeing to a stuck door. By the time he ran up the stairs there was only the platform.', 'She writes to him, you know. The letters are all in the mail car.'], after: 'Tell him the letters came. He never opened them.' },
    { id: 'tomas', name: 'Tomas', zone: 2, x: 52.5, y: 18, z: 84.5, yaw: 0.7, coat: 0x4a5f8a, hair: 0x9a6a4a, job: 'tickets', says: ['Tickets, please. Oh. It is you who has the light. Then I am the one without a ticket.', 'I dropped a whole book of them when it went grey. They count them here. They count everything.'], after: 'Returns. Nobody buys returns any more. Take one.' },
    { id: 'vesna', name: 'Vesna', zone: 2, x: 43.5, y: 18, z: 64.5, yaw: -1, coat: 0x37b596, hair: 0xb8468f, says: ['The lamplighter sat right there. She had no lantern with her. She kept reaching for it.', 'She told him nobody is late if the clock never moves. He cried. She held his hand till he stopped.', 'She was kind. That is what frightens me.'], after: 'Is that hers? ...Hello, little one. She missed you, if it helps.' },
  ],
  jobs: [
    { id: 'signals', name: 'Green lights', zone: 0, kind: 'light', time: 45, task: 'Light the signals with the wand', prize: { mana: 20 }, done: 'Four green lights. The trains still will not stop for you. Now you know when.', spots: [{ x: 40.5, y: 14, z: 173.5 }, { x: 57.5, y: 14, z: 168.5 }, { x: 37.5, y: 14, z: 161.5 }, { x: 61.5, y: 14, z: 165.5 }] },
    { id: 'nine', name: 'The Nine Fifteen', zone: 1, kind: 'hunt', task: 'Stop the Nine Fifteen', prize: { relic: 'cat' }, done: 'It is the first time it has ever been late.', spots: [{ x: 60.5, y: 14, z: 115.5 }], foe: { kind: 'borer', name: 'The Nine Fifteen', grow: 1.55, hp: 620 } },
    { id: 'roofs', name: 'The best street in town', zone: 1, kind: 'race', time: 32, task: 'Through the rings', prize: { relic: 'watch' }, done: 'Pim timed you with this, and says it stopped out of respect. You can have it.', spots: [{ x: 60.5, y: 15.3, z: 125 }, { x: 64.5, y: 15.3, z: 130.5 }, { x: 72.5, y: 24.3, z: 131.5 }, { x: 74.5, y: 24.3, z: 109.5 }, { x: 66.5, y: 15.3, z: 110.5 }, { x: 52.5, y: 15.3, z: 110.5 }] },
    { id: 'tickets', name: 'They count everything', zone: 2, kind: 'gather', look: 'ticket', task: 'Find the tickets', prize: { relic: 'ticket' }, done: 'A return ticket. It does not say where to. It says "always".', spots: [{ x: 33.5, y: 23, z: 74.5 }, { x: 66.5, y: 18, z: 65.5 }, { x: 28.5, y: 18, z: 84.5 }, { x: 57.5, y: 26, z: 65 }] },
  ],
  cast: ['collector', 'skitter', 'borer', 'lull'],
  guards: [
    [['skitter', 41, 162], ['collector', 48, 160], ['skitter', 54, 163]], [['collector', 40, 118], ['collector', 58, 118], ['skitter', 48, 124], ['skitter', 53, 112], ['lull', 48, 114], ['collector', 44, 112], ['skitter', 48, 108], ['lull', 48, 126]],
    [['borer', 48, 74], ['collector', 42, 66], ['collector', 54, 66], ['skitter', 45, 75], ['skitter', 52, 73], ['lull', 48, 66]], [],
  ],
  bands: [
    [{ after: 1, who: { skitter: 3 } }, { after: 8, who: { collector: 2, lull: 1 } }, { after: 15, who: { skitter: 3, collector: 1 } }],
    [{ after: 1, who: { collector: 2, skitter: 2 } }, { after: 10, who: { lull: 2, skitter: 2 } }, { after: 20, who: { borer: 1, collector: 1 } }, { after: 28, who: { skitter: 4, lull: 1 } }],
    [{ after: 1, who: { skitter: 4, lull: 1 } }, { after: 10, who: { collector: 3 } }, { after: 19, who: { borer: 1, lull: 2 } }, { after: 29, who: { skitter: 3, collector: 2 } }, { after: 36, who: { borer: 1, skitter: 2 } }], [],
  ],
  purpose: 'Get a stopped clock past four', plot: PLOTS.neonhollow, routes: ROUTES.neonhollow,
  trials: ['walk', { foe: 'borer', name: 'The Night Shift', grow: 1.35, hp: 560 }, 'sparks', 'hold'],
  lighting: [24, 38, 44, 6], reach: [33, 52, 40, 340], gifts: ['heft', null, null, null], boss: { kind: 'conductor', name: 'The Conductor', task: 'Break the clock in his chest', at: { x: 48.5, y: 18, z: 24.5 } }, spell: 'heft', tough: 2.15, harsh: 2.2, low: -8, next: 'longlibrary',
  page: 'Day 203. He was so afraid of being late. I told him nobody is late if the clock stops. He thanked me. There is nobody left to ask me if it hurts.',
  lines: {
    start: [say('n_start1', 'It is upside down. Or we are. Let us not find out.'), say('n_start2', 'Wick... thank you for not leaving me on a shelf somewhere warm.')], shoot: [say('n_shoot', 'Divers with hooks! If one gets you it reels you in. Step sideways. And listen for the horn: TRAINS.')], folk: [say('n_folk', 'Someone is waiting for a train that never left. Hold G.')],
    beacon: [say('n_beacon', 'They hung a sign on the beacon. "Out of service". Rude.')], lighting: [say('n_lighting', 'I am going to ask you something every single time now. Does it hurt? No? Good. Carry on.')],
    lit0: [say('n_lit0', 'Oh! NEON! Pink is a real colour! I had forgotten pink!'), say('n_lit0b', 'And the wand learnt something. Heft. Things go up. Hold right click and everything comes together.')],
    arrive1: [say('n_market', 'Houses on their roofs, soup in the ceiling. The line goes straight through. If the Hush is standing on it when the horn goes... just saying.')], lit1: [say('n_lit1', 'She used to say that. "Just saying." I got it from her. I do not know if I want to keep it.')],
    arrive2: [say('n_yard', 'The switchyard. Two lines. All these trains, and the timetable says every one of them leaves at four.')], lit2: [say('n_lit2', 'Grand Central. I can hear a clock that is not ticking. How can I hear that?')],
    boss: [say('n_boss1', 'ALL TRAINS ARE HELD. NOBODY IS LEAVING. NOBODY IS LATE.', 'The Conductor'), say('n_boss2', 'The clock in his chest! And get off the lines when they light up!')], half: [say('n_half', 'FOUR O\'CLOCK. IT IS ALWAYS FOUR O\'CLOCK. I CAN STILL MAKE IT.', 'The Conductor')],
    free: [say('n_free1', '...Ten past four. It is ten past four. She will be there by now.', 'The Conductor'), say('n_free2', 'She wrote to you. A whole carriage of letters. Go and read them. Wick, light it.')], end: [say('n_end1', '"There is nobody left to ask me if it hurts." That was my job. I was supposed to be there.'), say('n_end2', 'She is not a monster, Wick. She is somebody who stopped being asked. We are going to go and ask her.')], fallen: [say('n_fallen', 'Next departure: you. Up, up, up.')],
  },
};
