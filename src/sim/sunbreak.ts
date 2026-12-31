/** World 1, Sunbreak: garden, market, foundry and the golem's court, each on its own floating island. North is -z. */
import { CLOTH, CRYSTAL, DIRT, GRASS, LAMP, LAVA, METAL, PANEL, PATH, PLANK, ROOF, RUST, SAND, STONE } from './blocks.ts';
import { hash, house, inland, island, noise, path, plant, post, shrine, stall } from './build.ts';
import { PLOTS } from './people.ts';
import { ROUTES } from './skyways.ts';
import { layPads, say, type Island, type Pad, type Realm } from './realm.ts';
import { Voxels } from './voxels.ts';

const ISLANDS: Island[] = [
  { name: 'The Garden', x: 48, z: 168, rx: 21, rz: 18, y: 14, beacon: { x: 48, z: 159 } },
  { name: 'The Market', x: 48, z: 118, rx: 35, rz: 24, y: 14, beacon: { x: 48, z: 103 } },
  { name: 'The Foundry', x: 48, z: 71, rx: 30, rz: 17, y: 18, beacon: { x: 48, z: 61 } },
  { name: "Mortar's Court", x: 48, z: 26, rx: 25, rz: 21, y: 18, beacon: { x: 48, z: 10 } },
];
const PADS: Pad[] = [
  { x: 27, z: 126, y: 14, vx: 0, vy: 18, vz: -6 }, { x: 70, z: 112, y: 14, vx: 0, vy: 17.5, vz: 4 }, { x: 80, z: 118, y: 14, vx: 5.5, vy: 17, vz: 0 },
  { x: 22, z: 71, y: 18, vx: 5, vy: 18.6, vz: 0 }, { x: 74, z: 71, y: 18, vx: -5, vy: 18.6, vz: 0 }, { x: 28, z: 26, y: 18, vx: 4, vy: 18, vz: 0 }, { x: 68, z: 26, y: 18, vx: -4, vy: 18, vz: 0 },
];
function buildSunbreak() {
  const v = new Voxels(), [garden, market, foundry, court] = ISLANDS;
  // ---- the garden: a hill on each side, blossom trees and the arch Wick arrives through
  island(v, garden, GRASS, DIRT);
  for (let x = 28; x < 69; x++) for (let z = 150; z < 187; z++) if (inland(garden, x, z) > 0.12) { const side = Math.abs(x - 48), up = Math.floor(Math.max(0, side - 8) * 0.42 * noise(x / 6, z / 6, 11) * 1.6); for (let j = 0; j < Math.min(4, up); j++) v.set(x, 14 + j, z, j === Math.min(4, up) - 1 ? GRASS : DIRT); }
  path(v, 14, 48, 181, 48, 152, 1);
  v.box(44, 14, 182, 45, 20, 183, SAND); v.box(51, 14, 182, 52, 18, 183, SAND); v.box(44, 20, 182, 50, 20, 183, SAND); v.box(54, 14, 182, 55, 15, 183, SAND); v.set(46, 19, 182, LAMP);
  for (const [x, z, t, l] of [[39, 176, 7, 'bell'], [58, 179, 8, 'clock'], [36, 165, 8, 'lotus'], [63, 167, 7, 'bell'], [57, 157, 6, 'lotus'], [38, 156, 7, 'clock'], [33, 171, 6, 'clock'], [60, 173, 5, 'lotus'], [43, 184, 5, 'lotus'], [64, 161, 6, 'clock']] as const) plant(v, l, x, z, Math.max(14, v.floor(x + 0.5, 30, z + 0.5)), t);
  v.box(43, 14, 170, 44, 14, 171, STONE); v.box(52, 14, 166, 54, 15, 166, SAND); v.box(41, 14, 163, 43, 15, 163, SAND); shrine(v, garden);
  // ---- the market: three streets, houses with open windows, stalls and a tower
  island(v, market, GRASS, DIRT);
  path(v, 14, 48, 142, 48, 96, 2); path(v, 14, 20, 120, 76, 120, 1); path(v, 14, 30, 108, 66, 108, 1); v.box(43, 13, 115, 53, 13, 125, PATH);
  house(v, 32, 126, 14, 8, 7, 4, SAND, 'e'); house(v, 56, 127, 14, 9, 7, 5, SAND, 'w'); house(v, 21, 112, 14, 8, 7, 5, PLANK, 'e'); house(v, 62, 111, 14, 8, 8, 4, SAND, 'w'); house(v, 33, 99, 14, 7, 6, 4, PLANK, 'e'); house(v, 57, 99, 14, 7, 6, 4, SAND, 'w');
  for (const [x, z, c] of [[40, 116, CLOTH], [54, 116, ROOF], [40, 123, ROOF], [54, 123, CLOTH]]) stall(v, x, z, 14, c);
  v.box(46, 14, 118, 50, 14, 122, STONE); v.box(47, 14, 119, 49, 14, 121, CRYSTAL); v.box(48, 15, 120, 48, 17, 120, CRYSTAL); // the fountain
  for (const [x, z] of [[45, 134], [51, 134], [45, 111], [51, 111], [32, 122], [64, 122]]) { post(v, x, z, 14, 3, 0.3, 0.15); v.set(x, 17, z, LAMP); }
  for (const [x, z, t, l] of [[75, 127, 8, 'bell'], [21, 125, 7, 'lotus'], [42, 138, 7, 'clock'], [71, 103, 7, 'lotus'], [27, 104, 8, 'bell'], [54, 138, 6, 'bell'], [78, 122, 6, 'clock'], [18, 117, 6, 'clock'], [76, 107, 6, 'bell']] as const) plant(v, l, x, z, 14, t);
  for (let x = 86; x <= 95; x++) for (let z = 113; z <= 123; z++) { const t = 1 - Math.hypot(x - 91, z - 118) / 4.6; if (t > 0) for (let d = 1; d <= 2 + t * 5; d++) v.set(x, 14 - d, z, d === 1 ? GRASS : STONE); }
  shrine(v, market);
  // ---- the foundry: metal floor, two rivers of lava, a walkway over everything
  island(v, foundry, METAL, STONE);
  for (let x = 20; x < 78; x++) for (let z = 54; z < 90; z++) if (v.get(x, 17, z) === METAL && ((x % 7 === 0) !== (z % 7 === 0))) v.set(x, 17, z, RUST);
  for (const x of [35, 60]) for (let z = 62; z <= 81; z++) for (let a = 0; a < 3; a++) if (v.get(x + a, 17, z) && (z < 70 || z > 73)) v.set(x + a, 17, z, LAVA);
  for (const [x, z] of [[27, 64], [27, 78], [69, 64], [69, 78]]) { v.box(x - 2, 18, z - 2, x + 2, 23, z + 2, METAL); v.box(x - 2, 21, z - 2, x + 2, 21, z + 2, PANEL); v.box(x - 1, 24, z - 1, x + 1, 27, z + 1, RUST); v.box(x, 28, z, x, 29, z, LAVA); }
  v.box(29, 24, 70, 67, 24, 72, METAL); for (let x = 29; x <= 67; x += 6) { v.set(x, 24, 70, PANEL); v.set(x, 24, 72, PANEL); }
  for (const x of [42, 54]) v.box(x, 18, 71, x, 23, 71, RUST);
  v.box(46, 25, 70, 50, 26, 72, METAL); v.box(47, 27, 71, 49, 27, 71, PANEL);
  for (const [x, z] of [[44, 80], [52, 80], [41, 68], [55, 68], [31, 71], [65, 71]]) { v.box(x - 1, 18, z, x + 1, 19, z, RUST); v.set(x, 20, z, PANEL); }
  shrine(v, foundry);
  // ---- the court: a ring of broken columns round an open floor
  island(v, court, SAND, STONE);
  for (let x = 24; x < 74; x++) for (let z = 6; z < 47; z++) { const r = Math.hypot(x - 48, z - 26); if (v.get(x, 17, z) === SAND && (Math.floor(r) % 6 === 0)) v.set(x, 17, z, PATH); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = Math.round(48 + Math.cos(a) * 17), z = Math.round(26 + Math.sin(a) * 14), t = 3 + Math.floor(hash(x, z) * 5); v.box(x, 18, z, x + 1, 17 + t, z + 1, SAND); if (t > 5) v.box(x - 1, 18 + t, z - 1, x + 2, 18 + t, z + 2, SAND); }
  v.box(45, 23, 37, 51, 23, 39, SAND); v.box(45, 18, 38, 45, 22, 38, SAND); v.box(51, 18, 38, 51, 22, 38, SAND); v.box(42, 18, 38, 43, 19, 39, SAND); v.box(44, 18, 37, 44, 21, 39, SAND); shrine(v, court);
  layPads(v, PADS);
  return v;
}

export const SUNBREAK: Realm = {
  id: 'sunbreak', number: 1, name: 'Sunbreak', place: 'Gardens, a market and a foundry on floating islands',
  intro: ['The Stack was one world: thousands of islands, built by two schools that loved each other. The Wands dreamed the blocks. The Engines held them up. Every island had a beacon, and its light gave things their colour.', 'Then the Hush came. First the colour goes, then the sound, then the blocks.', 'You are a Wick, an apprentice lamplighter. The last one. Sunbreak is where you wake up.'],
  islands: ISLANDS, start: { x: 48.5, y: 14, z: 179.5, yaw: 0 }, bridges: [{ x: 48, z0: 151, z1: 141, y0: 14, y1: 14 }, { x: 48, z0: 95, z1: 87, y0: 14, y1: 18 }, { x: 48, z0: 55, z1: 46, y0: 18, y1: 18 }], pads: PADS,
  forges: [{ x: 42.5, y: 14, z: 159.5 }, { x: 42.5, y: 14, z: 103.5 }, { x: 37.5, y: 18, z: 62.5 }],
  prisms: [{ x: 48.5, y: 21.9, z: 182.9 }, { x: 91.5, y: 14.9, z: 116.5 }, { x: 24.5, y: 24.9, z: 115.5 }, { x: 48.5, y: 28.9, z: 71.5 }, { x: 48.5, y: 24.9, z: 38.5 }], build: buildSunbreak,
  chests: [
    { id: 'islet', name: 'The chest that floated off', zone: 1, x: 91.5, y: 14, z: 119.5, prize: { mana: 15 } }, { id: 'cellar', name: "The mayor's savings", zone: 1, x: 24.5, y: 14, z: 114.5, lock: 'ambush', prize: { heart: 20 } },
    { id: 'chimney', name: 'The smith\'s hiding place', zone: 2, x: 30.5, y: 25, z: 71.5, prize: { relic: 'compass' } }, { id: 'vault', name: 'The five-lock chest', zone: 3, x: 34.5, y: 18, z: 38.5, lock: 'prisms', prize: { heart: 30 } },
  ],
  folk: [
    { id: 'fennel', name: 'Fennel', zone: 0, x: 57.5, y: 14, z: 172.5, yaw: 0.9, coat: 0x4fae7c, hair: 0xf0c35a, job: 'seeds', says: ['Oh! I was watering the... how long was I watering?', 'My star seeds are all over the hill. Bring me the five and I will tie you a kite tail.'], after: 'Look at them go. Hold jump on the way down, dear.' },
    { id: 'wim', name: 'Wim', zone: 1, x: 45.5, y: 14, z: 124.5, yaw: -0.4, coat: 0x5f7fd0, hair: 0xe9edf5, says: ['The fountain! Mortar built it for his little island. Pink water, because a child asked him to.', 'He is not cruel, you know. He is tired. Remember that when you meet him.'], after: 'Pink. I always said it was pink.' },
    { id: 'oona', name: 'Oona', zone: 1, x: 38.5, y: 14, z: 117.5, yaw: -1.4, coat: 0xe0705a, hair: 0x5b3a48, job: 'till', says: ['My oven is cold and my till is GONE.', 'A nib ate it. The whole till. He has got very big and he is very proud of himself.'], after: 'Flat as a pancake! I would know.' },
    { id: 'tobias', name: 'Tobias', zone: 1, x: 60.5, y: 14, z: 108.5, yaw: 1.2, coat: 0x8a6bc8, hair: 0x9a6a4a, job: 'lanterns', says: ['Shh. Listen. There is a storm up there. A good one, stuck behind the grey.', 'It comes when it is called. See the four stalls round the fountain? There is an old lantern on top of each one.', 'Hit all four with your wand before the first one goes cold. Do that, and the storm will teach you lightning.'], after: 'It likes you. Press 1 again to change what the wand is made of.' },
    { id: 'pia', name: 'Pia', zone: 1, x: 51.5, y: 14, z: 131.5, yaw: 2.8, coat: 0xffc745, hair: 0xd9584a, job: 'post', says: ['I run the post! I AM the post!', 'Nobody has ever beaten my round. Through every ring before the bell stops. Go go go!'], after: 'Beginner luck. Here, the ferry bell. It makes your feet hurry.' },
    { id: 'bram', name: 'Bram', zone: 2, x: 38.5, y: 18, z: 80.5, yaw: -0.8, coat: 0xb5623c, hair: 0x2d3448, job: 'cogs', says: ['Mind your sleeves. This engine kept nine islands in the sky.', 'Three of its cogs are up on the walkway and the towers. Fetch them and I will build you something that does not stop.'], after: 'Tick. Tick. Hear it? That one is yours.' },
  ],
  jobs: [
    { id: 'seeds', name: 'Star seeds', zone: 0, kind: 'gather', look: 'seed', task: 'Find the star seeds', prize: { relic: 'kite' }, done: 'All five! Fennel is tying the kite tail to your coat.', spots: [{ x: 36.5, y: 0, z: 171.5 }, { x: 61.5, y: 0, z: 160.5 }, { x: 62.5, y: 0, z: 174.5 }, { x: 37.5, y: 0, z: 160.5 }, { x: 53.5, y: 0, z: 183.5 }] },
    { id: 'till', name: 'The nib that ate the till', zone: 1, kind: 'hunt', task: 'Catch the Grand Nib', prize: { relic: 'mitt' }, done: 'It burped up forty coins and a spoon. Oona says keep the mitt.', spots: [{ x: 70.5, y: 14, z: 122.5 }], foe: { kind: 'nib', name: 'The Grand Nib', grow: 2.6, hp: 260 } },
    { id: 'lanterns', name: 'Four cold lanterns', zone: 1, kind: 'light', time: 40, task: 'Hit the four lanterns by the fountain with the wand', prize: { spell: 'volt' }, done: 'The storm heard! The wand learned Volt.', spots: [{ x: 43.5, y: 0, z: 117.5 }, { x: 54.5, y: 0, z: 117.5 }, { x: 54.5, y: 0, z: 124.5 }, { x: 43.5, y: 0, z: 124.5 }] },
    { id: 'post', name: 'Faster than the post', zone: 1, kind: 'race', time: 34, task: 'Through the rings', prize: { relic: 'bell' }, done: 'You beat the post! Pia pretends not to mind.', spots: [{ x: 48.5, y: 15.3, z: 129.5 }, { x: 56.5, y: 15.3, z: 120.5 }, { x: 70.5, y: 15.3, z: 120.5 }, { x: 70.5, y: 15.3, z: 108.5 }, { x: 55.5, y: 15.3, z: 109.5 }, { x: 40.5, y: 15.3, z: 109.5 }, { x: 30.5, y: 15.3, z: 109.5 }, { x: 30.5, y: 15.3, z: 120.5 }, { x: 42.5, y: 15.3, z: 120.5 }, { x: 48.5, y: 15.3, z: 133.5 }] },
    { id: 'cogs', name: 'Three lost cogs', zone: 2, kind: 'gather', look: 'cog', task: 'Find the cogs', prize: { relic: 'heartwork' }, done: 'Three cogs, and Bram has already used them all on you.', spots: [{ x: 64.5, y: 25, z: 71.5 }, { x: 36.5, y: 25, z: 71.5 }, { x: 57.5, y: 18, z: 84.5 }] },
  ],
  cast: ['husk', 'nib', 'brute', 'seer'],
  guards: [
    [['nib', 42, 164], ['nib', 54, 163], ['husk', 48, 156]],
    [['husk', 44, 128], ['husk', 53, 126], ['nib', 38, 122], ['nib', 58, 121], ['nib', 48, 114], ['husk', 30, 121], ['husk', 66, 120], ['seer', 48, 110]],
    [['husk', 44, 82], ['husk', 53, 82], ['brute', 48, 76], ['seer', 38, 74], ['seer', 58, 74], ['nib', 42, 66], ['nib', 54, 66], ['husk', 48, 64]], [],
  ],
  bands: [
    [{ after: 1, who: { nib: 2 } }, { after: 7, who: { husk: 2 } }, { after: 13, who: { nib: 3 } }],
    [{ after: 1, who: { husk: 2, nib: 2 } }, { after: 9, who: { brute: 1, nib: 2 } }, { after: 18, who: { seer: 2, husk: 1 } }, { after: 26, who: { nib: 4, husk: 1 } }],
    [{ after: 1, who: { husk: 3 } }, { after: 9, who: { nib: 4, seer: 1 } }, { after: 18, who: { brute: 1, husk: 2 } }, { after: 28, who: { seer: 2, nib: 3 } }, { after: 35, who: { brute: 1 } }], [],
  ],
  purpose: 'Bring a sleeping town back for the feast of lamps', plot: PLOTS.sunbreak, routes: ROUTES.sunbreak,
  trials: ['hold', 'knots', { foe: 'brute', name: 'The Lamp Eater', grow: 1.35, hp: 560 }, 'hold'],
  lighting: [20, 34, 42, 6], reach: [33, 52, 40, 340], gifts: ['rattle', 'longlight', null, null], boss: { kind: 'mortar', name: 'Mortar', task: "Break the Hush in Mortar's heart", at: { x: 48.5, y: 18, z: 22.5 } }, spell: 'rime', tough: 1, harsh: 1, low: -8, next: 'glasswater',
  page: 'Day 1. I will keep them safe. I will keep them still.',
  lines: {
    start: [say('start1', 'You are awake! Good. Look: everything is grey. The Hush got here first.'), say('start2', 'Wherever you stand, the colour holds. You carry the last Spark, Wick.')],
    shoot: [say('shoot', 'Something is moving. Point the Spark at it and think of fire.')], folk: [say('folk', 'That is not a statue. That is a person! Hold G next to them. Gently.')],
    beacon: [say('beacon1', 'There, the beacon! Stand next to it and hold G. I will be right here. Behind you.')], lighting: [say('lighting1', 'It is catching! Stay close, they hate this part.')],
    lit0: [say('lit1', 'Did you SEE that? Green! I had forgotten green!'), say('lit1b', 'The Spark learned a new shape. Press 3. A machine gun, and it is rude.')],
    arrive1: [say('market', 'This was the market. On feast days you could not hear yourself think. There are people asleep here, Wick.')], lit1: [say('lit2', 'The awnings are red. I would have bet on blue.'), say('lit2b', 'Another shape, press 4. A sniper rifle. Breathe, then one straight answer.')],
    arrive2: [say('foundry', 'The Foundry. The Engines held the islands up from here. Mind the floor, it is lava.')], lit2: [say('lit3', 'One more and Sunbreak is awake. Wick... the last bridge goes to the Court.')],
    boss: [say('court1', 'WHO LIT MY LAMPS?', 'Mortar'), say('court2', 'That is Mortar. He built all this. The Hush is inside his heart. Aim for the light in his chest!')], half: [say('half', 'QUIET. I HAD FINALLY MADE IT QUIET.', 'Mortar')],
    free: [say('free1', '...I built a fountain once. Is it still pink?', 'Mortar'), say('free2', 'It is, Mortar. Go and see. Wick, light the last one.')],
    end: [say('end', 'He dropped a page. "Day 1. I will keep them safe. I will keep them still." Wick, this is a lamplighter\'s handwriting.')], fallen: [say('fallen', 'Up, up, up! The last beacon still remembers you.')],
  },
};
