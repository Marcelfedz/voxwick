/** World 2, Glasswater: a landing with a lighthouse, a fleet caught in the ice, the bones of a whale and the frozen eye of the sea. North is -z. */
import { AIR, BONE, CLOTH, CRYSTAL, GLACIER, HULL, ICE, LAMP, LOG, PATH, PLANK, ROOF, SAIL, SAND, SNOW, STONE, TIMBER, WATER } from './blocks.ts';
import { hash, house, inland, island, noise, path, plant, post, shrine } from './build.ts';
import { PLOTS } from './people.ts';
import { ROUTES } from './skyways.ts';
import { layPads, say, type Island, type Pad, type Realm } from './realm.ts';
import { Voxels } from './voxels.ts';

const ISLANDS: Island[] = [
  { name: 'The Landing', x: 48, z: 168, rx: 21, rz: 18, y: 12, beacon: { x: 48, z: 158 } }, { name: 'The Fleet', x: 48, z: 118, rx: 35, rz: 24, y: 12, beacon: { x: 48, z: 101 } },
  { name: 'The Whale', x: 48, z: 71, rx: 30, rz: 17, y: 15, beacon: { x: 48, z: 60 } }, { name: 'The Eye', x: 48, z: 26, rx: 25, rz: 21, y: 15, beacon: { x: 48, z: 9 } },
];
const PADS: Pad[] = [
  { x: 41, z: 128, y: 12, vx: -4.5, vy: 19, vz: 0 }, { x: 56, z: 114, y: 12, vx: 5, vy: 19, vz: 2 }, { x: 36, z: 77, y: 15, vx: 0, vy: 23, vz: -3.4 }, { x: 57, z: 77, y: 15, vx: 0, vy: 23, vz: -3.4 }, { x: 57, z: 173, y: 12, vx: 3, vy: 19.5, vz: -1 },
  { x: 30, z: 123, y: 17, vx: 0, vy: 22.8, vz: -2.6 }, { x: 68, z: 127, y: 17, vx: 0, vy: 23.8, vz: -2.6 },
];
/** A ship along z, bow to the north, with a hold one can enter and a gangway up to the deck. */
function ship(v: Voxels, cx: number, cz: number, y: number, long: number, half: number, deck: number, side: 1 | -1, mast: number) {
  const z0 = cz - (long >> 1), z1 = z0 + long, wide = (z: number) => { const t = (z - z0) / long; return half * Math.min(1, Math.sqrt(Math.min(1, t * 2.6 + 0.05)) * (t > 0.85 ? 0.9 : 1)); };
  for (let z = z0; z <= z1; z++) for (let j = -2; j < deck; j++) { const w = wide(z) * (0.72 + 0.28 * (j + 2) / (deck + 1)); for (let a = -half; a <= half; a++) { if (Math.abs(a) > w) continue; const shell = Math.abs(a) > w - 1 || z === z0 || z === z1; v.set(cx + a, y + j, z, j === deck - 1 ? PLANK : shell ? HULL : j < 0 ? PLANK : AIR); } if (j === deck - 1) for (const s of [-1, 1]) { const e = Math.floor(w); if (z % 3) v.set(cx + s * e, y + deck, z, HULL); } }
  const door = cz + 3, e = half; v.box(cx + side * (e - 1), y, door, cx + side * e, y + 2, door + 1, AIR); v.box(cx - side * (e - 1), y + 1, cz - 2, cx - side * e, y + 2, cz - 1, AIR); // a broken plank on the far side for light
  for (let s = 0; s < deck; s++) for (let c = 0; c < 3; c++) { const x = cx + side * (e + deck - s); for (let j = 0; j <= s; j++) if (j === s || c === 1) v.set(x, y + j, cz - 3 + c, PLANK); } v.box(cx + side * (e - 1), y + deck, cz - 3, cx + side * e, y + deck, cz - 1, AIR); // the gangway
  v.box(cx, y + deck, cz - 1, cx, y + deck + mast, cz - 1, LOG); v.box(cx - half, y + deck + mast - 2, cz - 1, cx + half, y + deck + mast - 2, cz - 1, LOG); for (let a = -half; a <= half; a++) for (let j = 3; j < mast - 2; j++) if (hash(cx + a, j, 5) > 0.16) v.set(cx + a, y + deck + j, cz - 2 + (j > 4 ? 0 : 1), SAIL);
  v.box(cx - 1, y + deck + mast + 1, cz - 2, cx + 1, y + deck + mast + 1, cz, PLANK); v.set(cx, y + deck, z0 + 2, LAMP); v.box(cx - 1, y + deck, z1 - 4, cx + 1, y + deck + 2, z1 - 2, HULL); v.box(cx - 2, y + deck + 3, z1 - 5, cx + 2, y + deck + 3, z1 - 1, PLANK); v.set(cx, y + deck - 2, cz + 5, LAMP);
}
function build() {
  const v = new Voxels(), [landing, fleet, whale, eye] = ISLANDS; for (const i of ISLANDS) island(v, i, SNOW, GLACIER);
  // ---- the landing: drifts, pines and a lighthouse with its steps outside
  for (let x = 27; x < 70; x++) for (let z = 150; z < 187; z++) if (inland(landing, x, z) > 0.1) { const side = Math.abs(x - 48), up = Math.min(3, Math.floor(Math.max(0, side - 9) * 0.5 * noise(x / 5, z / 5, 21) * 1.5)); for (let j = 0; j < up; j++) v.set(x, 12 + j, z, SNOW); }
  path(v, 12, 48, 182, 48, 150, 1); for (let z = 150; z < 184; z++) for (let x = 46; x <= 50; x++) if (v.get(x, 11, z) === SNOW && hash(x, z, 31) > 0.35 + Math.abs(x - 48) * 0.2) v.set(x, 11, z, PATH);
  for (const [x, z, t, l] of [[38, 178, 7, 'reed'], [33, 170, 5, 'frost'], [59, 178, 6, 'reed'], [37, 158, 5, 'frost'], [59, 157, 6, 'reed'], [42, 184, 4, 'frost'], [31, 163, 7, 'reed'], [65, 158, 4, 'frost']] as const) plant(v, l, x, z, Math.max(12, v.floor(x + 0.5, 30, z + 0.5)), t);
  const lx = 62, lz = 168; for (let x = lx - 6; x <= lx + 6; x++) for (let z = lz - 6; z <= lz + 6; z++) { const r = Math.hypot(x - lx, z - lz); if (r < 5.6) { v.box(x, 12, z, x, 30, z, AIR); v.set(x, 11, z, STONE); v.set(x, 10, z, STONE); } if (r < 2.6) for (let j = 12; j < 26; j++) v.set(x, j, z, Math.floor((j - 12) / 3) % 2 ? ROOF : SAND); if (r < 3.6) v.set(x, 26, z, PLANK); }
  for (let s = 0; s < 14; s++) { const a = s * 0.47 + 0.6; for (const q of [3, 4]) for (const b of [0, 0.2]) { const x = Math.round(lx + Math.cos(a + b) * q), z = Math.round(lz + Math.sin(a + b) * q); v.set(x, 12 + s, z, PLANK); for (let j = 1; j < 4; j++) if (v.get(x, 12 + s + j, z) === PLANK) v.set(x, 12 + s + j, z, AIR); } } { const a = 13.6 * 0.47 + 0.6; v.set(Math.round(lx + Math.cos(a) * 3), 26, Math.round(lz + Math.sin(a) * 3), AIR); }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.box(lx + a, 27, lz + b, lx + a, 29, lz + b, TIMBER); v.box(lx, 27, lz, lx, 28, lz, LAMP); for (let j = 0; j < 3; j++) v.box(lx - 2 + j, 30 + j, lz - 2 + j, lx + 2 - j, 30 + j, lz + 2 - j, ROOF);
  house(v, 35, 160, 12, 7, 6, 4, PLANK, 'e'); shrine(v, landing);
  // ---- the fleet: two big ships, a small one, crates and fires on the ice between them
  for (let x = 14; x < 84; x++) for (let z = 95; z < 142; z++) { const t = inland(fleet, x, z); if (t > 0.06 && noise(x / 7, z / 7, 41) > 0.5) v.set(x, 11, z, ICE); if (t > 0.02 && t < 0.2 && noise(x / 3, z / 3, 42) > 0.55) v.box(x, 12, z, x, 12 + Math.floor(hash(x, z, 43) * 3), z, GLACIER); }
  for (let z = 96; z < 143; z++) for (let x = 46; x <= 50; x++) { v.box(x, 12, z, x, 16, z, AIR); if (v.get(x, 11, z)) v.set(x, 11, z, hash(x, z, 44) > 0.3 ? PATH : SNOW); }
  v.box(24, 12, 104, 40, 24, 134, AIR); v.box(56, 12, 106, 78, 24, 137, AIR); ship(v, 30, 118, 12, 26, 4, 5, 1, 9); ship(v, 68, 122, 12, 23, 4, 5, -1, 10); v.box(33, 12, 95, 46, 20, 108, AIR); ship(v, 38, 102, 12, 12, 3, 3, 1, 6);
  for (const [x, z, h] of [[43, 122, 1], [44, 123, 2], [53, 126, 2], [54, 108, 1], [42, 112, 2], [58, 131, 1], [40, 134, 1]]) v.box(x, 12, z, x + 1, 11 + h, z + 1, PLANK); for (const [x, z] of [[45, 130], [51, 130], [45, 110], [51, 110]]) { post(v, x, z, 12, 3, 0.3, 0.15); v.set(x, 15, z, LAMP); }
  post(v, 53, 117, 12, 3, 0.3, 0.4); post(v, 57, 117, 12, 3, 0.3, 0.4); v.box(52, 15, 115, 58, 15, 119, SAIL); shrine(v, fleet);
  for (const [x, z, t, l] of [[20, 124, 6, 'reed'], [44, 138, 5, 'frost'], [78, 112, 6, 'reed'], [60, 103, 5, 'frost'], [22, 108, 5, 'frost']] as const) plant(v, l, x, z, 12, t);
  // ---- the whale: a spine and ribs one walks under, a skull with a room in it, a pool that never froze
  for (let x = 20; x < 78; x++) for (let z = 54; z < 90; z++) { const t = inland(whale, x, z); if (t > 0.05 && t < 0.24 && Math.abs(x - 48) > 5) v.box(x, 15, z, x, 15 + Math.floor(noise(x / 3, z / 3, 51) * 3), z, GLACIER); }
  for (let x = 28; x <= 64; x++) { const y = 25 + Math.round(Math.sin((x - 28) / 36 * Math.PI) * 2); v.box(x, y, 70, x, y, 72, BONE); if (x % 5 === 4) for (let a = 0; a <= 26; a++) { const t = a / 26 * Math.PI, w = 9.5 - Math.abs(x - 46) * 0.12, z = 71 + Math.cos(t) * w, j = 14 + Math.sin(t) * (y - 14); v.set(x, Math.round(j), Math.round(z), BONE); v.set(x, Math.round(j) - 1, Math.round(z), BONE); } }
  v.box(20, 15, 64, 29, 21, 78, AIR); for (let x = 20; x <= 29; x++) for (let z = 65; z <= 77; z++) for (let j = 15; j < 22; j++) { const q = Math.hypot((x - 26) / 6.4, (z - 71) / 5.6, (j - 15) / 6.4); if (q < 1 && q > 0.74) v.set(x, j, z, BONE); } v.box(28, 15, 70, 33, 17, 72, AIR); for (const z of [67, 75]) v.box(24, 18, z - 1, 26, 19, z + 1, AIR); v.box(21, 14, 68, 28, 14, 74, STONE);
  for (let x = 58; x <= 70; x++) for (let z = 75; z <= 85; z++) { const r = Math.hypot((x - 64) / 5.4, (z - 80) / 4.4); if (r < 1 && v.get(x, 14, z)) { v.box(x, 15, z, x, 18, z, AIR); v.set(x, 14, z, r < 0.32 ? SNOW : WATER); v.set(x, 13, z, STONE); } }
  for (const [x, z] of [[40, 82], [56, 64], [36, 64]]) { v.box(x, 15, z, x + 1, 16, z + 1, CRYSTAL); v.set(x, 17, z, CRYSTAL); } shrine(v, whale);
  for (const [x, z, t, l] of [[33, 84, 6, 'reed'], [71, 66, 5, 'frost'], [66, 62, 6, 'reed']] as const) plant(v, l, x, z, 15, t);
  // ---- the eye: a round lake of clear ice, with pillars to hide behind
  for (let x = 22; x < 75; x++) for (let z = 4; z < 48; z++) { const r = Math.hypot((x - 48) / 18.5, (z - 26) / 15.5); if (r < 1 && v.get(x, 14, z)) v.set(x, 14, z, r < 0.16 || (r > 0.52 && r < 0.6) ? GLACIER : ICE); else if (inland(eye, x, z) > 0.03 && Math.abs(x - 48) > 4 && r > 1.12 && Math.hypot(x - 48, z - 9) > 9) v.box(x, 15, z, x, 15 + Math.floor(noise(x / 2.5, z / 2.5, 61) * 4), z, GLACIER); }
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + 0.35, x = Math.round(48 + Math.sin(a) * 12.5), z = Math.round(26 + Math.cos(a) * 10.5), t = 3 + Math.floor(hash(x, z, 62) * 4); v.box(x, 15, z, x + 1, 14 + t, z + 1, GLACIER); v.set(x, 15 + t, z, GLACIER); }
  v.box(47, 15, 38, 49, 17, 38, CLOTH); v.box(47, 15, 38, 49, 17, 38, AIR); shrine(v, eye); layPads(v, PADS); return v;
}
export const GLASSWATER: Realm = {
  id: 'glasswater', number: 2, name: 'Glasswater', place: 'A frozen sea under an aurora, ships caught in the ice',
  intro: ['Every island in the Stack traded with Glasswater. Forty ships a day, singing.', 'One night the sea stopped. Not a storm: the waves stood still, with the ships still on them, and nobody aboard finished their song.', "Mortar's page was written by a lamplighter. Someone here may remember who."],
  islands: ISLANDS, start: { x: 48.5, y: 12, z: 180.5, yaw: 0 }, bridges: [{ x: 48, z0: 151, z1: 141, y0: 12, y1: 12 }, { x: 48, z0: 95, z1: 87, y0: 12, y1: 15 }, { x: 48, z0: 55, z1: 46, y0: 15, y1: 15 }], pads: PADS, build,
  forges: [{ x: 42.5, y: 12, z: 156.5 }, { x: 55.5, y: 12, z: 100.5 }, { x: 41.5, y: 15, z: 68.5 }],
  prisms: [{ x: 62.5, y: 27.9, z: 166.2 }, { x: 30.5, y: 28.9, z: 117.5 }, { x: 68.5, y: 29.9, z: 121.5 }, { x: 46.5, y: 28.9, z: 71.5 }, { x: 64.5, y: 15.9, z: 82.5 }],
  chests: [
    { id: 'lens', name: 'The keeper\'s chest', zone: 0, x: 60.5, y: 27, z: 168.5, prize: { heart: 20 } }, { id: 'hold', name: 'What the hold was hiding', zone: 1, x: 30.5, y: 12, z: 111.5, lock: 'ambush', prize: { mana: 20 } },
    { id: 'pool', name: 'The chest on the warm pool', zone: 2, x: 64.5, y: 15, z: 80.5, prize: { relic: 'propeller' } }, { id: 'skull', name: 'The five-lock chest', zone: 2, x: 23.5, y: 15, z: 71.5, lock: 'prisms', prize: { heart: 30 } },
  ],
  folk: [
    { id: 'ingrid', name: 'Ingrid', zone: 0, x: 55.5, y: 12, z: 164.5, yaw: 1, coat: 0xd9584a, hair: 0xf0c35a, job: 'fires', says: ['My lighthouse! Is it lit? It has never been out, not once in...', 'Four signal fires bring the ships home. Set them burning with that wand, all at once, before the wind takes them.'], after: 'They will see it now. They will all see it.' },
    { id: 'odd', name: 'Skipper Odd', zone: 1, x: 43.5, y: 12, z: 119.5, yaw: -0.9, coat: 0x33507e, hair: 0xe9edf5, job: 'old', says: ['Every winter the same skimmer. Took my mast. Took my hat.', 'Old Gnash, I call him. He cannot turn, mind. Stand in front of something hard and let him come.'], after: 'Bone skates. Made them myself. Slide INTO things, that is the trick.' },
    { id: 'nils', name: 'Nils', zone: 1, x: 54.5, y: 12, z: 116.5, yaw: 0.4, coat: 0xe8a04a, hair: 0x5b3a48, job: 'bells', says: ['Soup? It is frozen soup, but it is soup.', 'Each ship had a bell and none of them ring. Bring me the four and I will cut you a proper sail.'], after: 'Hear that? That is dinner.' },
    { id: 'mika', name: 'Mika', zone: 1, x: 52.5, y: 12, z: 134.5, yaw: 2.6, coat: 0x7dcfb6, hair: 0x2d3448, job: 'glide', says: ['The ice is the best bit! Do not tell the grown-ups.', 'Bet you cannot do my loop. Round both ships. Slide, jump, slide, jump!'], after: 'You are nearly as fast as me. Nearly.' },
    { id: 'berit', name: 'Old Berit', zone: 2, x: 52.5, y: 15, z: 80.5, yaw: 0.3, coat: 0x8a6bc8, hair: 0xe9edf5, says: ['He was our pilot. The Tidewright. No ship was ever lost while he steered.', 'Then one was. One small boat. He asked a lamplighter how to make sure it never happened again, and she told him: hold everything still.', 'She was kind about it. That is what frightens me.'], after: 'She had a lantern like yours.' },
    { id: 'sund', name: 'Doctor Sund', zone: 2, x: 42.5, y: 15, z: 76.5, yaw: -1, coat: 0x5fa8d0, hair: 0x9a6a4a, job: 'song', says: ['Do not step on the vertebrae! Sorry. Hello.', 'It died of old age, singing. Three pieces of its song are still in the bones, up high. Bring them and you will feel how strongly it pulled at things.'], after: 'Hearts come to you now. Of course they do.' },
  ],
  jobs: [
    { id: 'fires', name: 'Bring the ships home', zone: 0, kind: 'light', time: 40, task: 'Light the signal fires with the wand', prize: { heart: 20 }, done: 'Four fires. Out on the ice, something creaked and turned towards us.', spots: [{ x: 33.5, y: 0, z: 174.5 }, { x: 44.5, y: 0, z: 163.5 }, { x: 57.5, y: 0, z: 178.5 }, { x: 54.5, y: 0, z: 157.5 }] },
    { id: 'old', name: 'Old Gnash', zone: 1, kind: 'hunt', task: 'Catch Old Gnash', prize: { relic: 'skates' }, done: 'He was wearing the hat.', spots: [{ x: 49.5, y: 12, z: 108.5 }], foe: { kind: 'skimmer', name: 'Old Gnash', grow: 1.9, hp: 420 } },
    { id: 'bells', name: 'Four quiet bells', zone: 1, kind: 'gather', look: 'bell', task: 'Find the ship bells', prize: { relic: 'mainsail' }, done: 'Four bells. Nils is already ringing them.', spots: [{ x: 30.5, y: 17, z: 126.5 }, { x: 68.5, y: 17, z: 114.5 }, { x: 39.5, y: 15, z: 99.5 }, { x: 70.5, y: 12, z: 121.5 }] },
    { id: 'glide', name: "Mika's loop", zone: 1, kind: 'race', time: 32, task: 'Through the rings', prize: { mana: 20 }, done: 'The grown-ups will never know.', spots: [{ x: 57.5, y: 13.3, z: 133.5 }, { x: 60.5, y: 13.3, z: 126.5 }, { x: 60.5, y: 13.3, z: 109.5 }, { x: 53.5, y: 13.3, z: 106.5 }, { x: 45.5, y: 13.3, z: 108.5 }, { x: 40.5, y: 13.3, z: 110.5 }, { x: 40.5, y: 13.3, z: 124.5 }, { x: 40.5, y: 13.3, z: 131.5 }, { x: 48.5, y: 13.3, z: 134.5 }] },
    { id: 'song', name: 'Three pieces of a song', zone: 2, kind: 'gather', look: 'seed', task: 'Find the song in the bones', prize: { relic: 'lodestone' }, done: 'Listen. It goes down, and down, and then up.', spots: [{ x: 34.5, y: 0, z: 71.5 }, { x: 58.5, y: 0, z: 71.5 }, { x: 26.5, y: 0, z: 71.5 }] },
  ],
  cast: ['corsair', 'rimewing', 'drowned', 'skimmer'],
  guards: [
    [['rimewing', 44, 164], ['skimmer', 48, 160], ['corsair', 53, 162]], [['skimmer', 48, 126], ['skimmer', 44, 114], ['corsair', 53, 122], ['corsair', 42, 126], ['chime', 48, 116], ['rimewing', 54, 110], ['rimewing', 44, 108], ['rimewing', 48, 106]],
    [['drowned', 48, 70], ['chime', 48, 66], ['skimmer', 40, 72], ['skimmer', 56, 72], ['corsair', 38, 66], ['corsair', 58, 66], ['rimewing', 52, 62]], [],
  ],
  bands: [
    [{ after: 1, who: { skimmer: 1, rimewing: 2 } }, { after: 8, who: { corsair: 2, skimmer: 1 } }, { after: 15, who: { rimewing: 4 } }],
    [{ after: 1, who: { skimmer: 2, corsair: 1 } }, { after: 10, who: { chime: 1, corsair: 3 } }, { after: 20, who: { skimmer: 2, rimewing: 2 } }, { after: 28, who: { drowned: 1, rimewing: 3 } }],
    [{ after: 1, who: { chime: 1, rimewing: 4 } }, { after: 10, who: { skimmer: 3 } }, { after: 19, who: { drowned: 1, chime: 1, corsair: 1 } }, { after: 29, who: { rimewing: 2, skimmer: 2 } }, { after: 36, who: { drowned: 1 } }], [],
  ],
  purpose: 'Make a frozen sea let go of its ships', plot: PLOTS.glasswater, routes: ROUTES.glasswater,
  trials: ['sparks', 'walk', 'knots', 'hold'],
  lighting: [22, 36, 42, 6], reach: [33, 52, 40, 340], gifts: ['drum', null, null, null], boss: { kind: 'tidewright', name: 'The Tidewright', task: "Break the Hush behind the Tidewright's lamp", at: { x: 48.5, y: 15, z: 20.5 } }, spell: 'thorn', tough: 1.35, harsh: 1.18, low: 7, next: 'rustroot',
  page: 'Day 40. The sea took a boat today. I asked it to hold its breath, and it did.',
  lines: {
    start: [say('g_start1', 'Brrr. I do not even have skin and I am cold.'), say('g_start2', 'The sea is not frozen, Wick. It is holding still. That is worse.')], shoot: [say('g_shoot', 'New ones! Skimmers. They run straight and they cannot stop. Be somewhere else.')], folk: [say('g_folk', 'Somebody fell asleep out here. Hold G. Quick, before I do too.')],
    beacon: [say('g_beacon', 'There it is. Someone wrapped it in blankets. That is the saddest thing I have ever seen.')], lighting: [say('g_lighting', 'Come on, come on, catch!')],
    lit0: [say('g_lit0', 'Look UP. That is the aurora. I thought it was a story.'), say('g_lit0b', 'And a new gun, press 5. A shotgun! It is no good from afar. Walk right up to them, and knock.')],
    arrive1: [say('g_fleet', 'Forty ships. That floating one is a Chime: while it sings, nothing near it can be hurt much. Pop it first.')], lit1: [say('g_lit1', 'They are moving! Only a bit. Only a creak. But they are moving.')],
    arrive2: [say('g_whale', 'Oh, it is a whale. It was. Whales sang the ships home, before lighthouses.')], lit2: [say('g_lit2', 'The last bridge goes to the Eye. He is under the ice, Wick. I can feel him turning.')],
    boss: [say('g_boss1', 'NO WAVES. NO WRECKS. NO ONE LOST.', 'The Tidewright'), say('g_boss2', 'The lamp in his face, that is where the Hush lives. And when he dives, do not stand still!')], half: [say('g_half', 'ONE BOAT. I ONLY LOST ONE BOAT.', 'The Tidewright')],
    free: [say('g_free1', '...It is so loud. I had forgotten the sea is loud.', 'The Tidewright'), say('g_free2', 'Steer them home, pilot. Wick, the beacon!')], end: [say('g_end', 'Another page. "I asked it to hold its breath, and it did." The same hand. And look, she drew a lantern in the corner. It looks like me.')], fallen: [say('g_fallen', 'Up! You are not allowed to freeze, I would have nobody to be scared behind.')],
  },
};
