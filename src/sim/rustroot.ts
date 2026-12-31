/** World 3, Rustroot: the crater of a star freighter, the trees that grew from its cargo, its hold, and the greenhouse where someone still tends it. North is -z. */
import { ACID, AIR, GIRDER, LAMP, METAL, MOSS, MUSH, PANEL, PATH, PLANK, ROOT, RUST, STONE } from './blocks.ts';
import { hash, inland, island, noise, path, plant, shrine } from './build.ts';
import { PLOTS } from './people.ts';
import { ROUTES } from './skyways.ts';
import { layPads, say, type Island, type Pad, type Realm } from './realm.ts';
import { Voxels } from './voxels.ts';

const ISLANDS: Island[] = [
  { name: 'The Crater', x: 48, z: 168, rx: 21, rz: 18, y: 14, beacon: { x: 48, z: 158 } }, { name: 'The Canopy', x: 48, z: 118, rx: 35, rz: 24, y: 14, beacon: { x: 48, z: 101 } },
  { name: 'The Hold', x: 48, z: 71, rx: 30, rz: 17, y: 18, beacon: { x: 48, z: 60 } }, { name: 'The Greenhouse', x: 48, z: 26, rx: 25, rz: 21, y: 18, beacon: { x: 48, z: 9 } },
];
const TREES = [[28, 127], [68, 126], [27, 106], [69, 107]] as const;
const PADS: Pad[] = [
  { x: 33, z: 122, y: 14, vx: -3, vy: 18.6, vz: 2.4 }, { x: 63, z: 121, y: 14, vx: 3, vy: 18.6, vz: 2.4 }, { x: 28, z: 121, y: 21, vx: 0, vy: 17.5, vz: 2 }, { x: 69, z: 113, y: 21, vx: 0, vy: 17.5, vz: -3 }, { x: 41, z: 79, y: 18, vx: -3, vy: 18.5, vz: 0 }, { x: 55, z: 79, y: 18, vx: 3, vy: 18.5, vz: 0 }, { x: 38, z: 174, y: 14, vx: 2.5, vy: 18, vz: 1 },
];
/** A trunk with roots, and a crown of long leaves. */
function giant(v: Voxels, x: number, z: number, y: number, tall: number, r: number, crown: number) {
  for (let a = -r - 3; a <= r + 3; a++) for (let c = -r - 3; c <= r + 3; c++) { const d = Math.hypot(a, c), t = Math.atan2(a, c), root = r + 2.6 * Math.max(0, Math.sin(t * 3 + x)); for (let j = -1; j < tall; j++) if (d <= (j < 3 ? Math.max(r, root - j * 1.1) : r)) v.set(x + a, y + j, z + c, ROOT); }
  v.plants.push({ kind: 'palm', x, y: y + tall - 1, z, tall: crown, seed: hash(x, z, 77) });
}
function mushroom(v: Voxels, x: number, z: number, y: number, tall: number, r: number) { for (let j = 0; j < tall; j++) v.set(x, y + j, z, ROOT); for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const d = Math.hypot(a, c); if (d <= r + 0.3) v.set(x + a, y + tall, z + c, MUSH); if (d <= r - 1) v.set(x + a, y + tall + 1, z + c, MUSH); } }
/** A rib of the ship: an arch across x. */
function rib(v: Voxels, cx: number, z: number, y: number, w: number, h: number, kind: number, from = 0, to = Math.PI) { for (let a = from; a <= to; a += 0.04) v.set(Math.round(cx + Math.cos(a) * w), Math.round(y + Math.sin(a) * h), z, kind); }
function build() {
  const v = new Voxels(), [crater, canopy, hold, house] = ISLANDS; for (const i of ISLANDS) island(v, i, i === hold ? METAL : MOSS, i === hold ? RUST : ROOT);
  // ---- the crater: broken ribs over the path, an engine to walk through, and what has grown since
  for (let x = 27; x < 70; x++) for (let z = 150; z < 187; z++) { const t = inland(crater, x, z); if (t > 0.1) { const side = Math.abs(x - 48), up = Math.min(4, Math.floor(Math.max(0, side - 9) * 0.55 * noise(x / 5, z / 5, 81) * 1.5)); for (let j = 0; j < up; j++) v.set(x, 14 + j, z, MOSS); } }
  path(v, 14, 48, 182, 48, 150, 1); for (let z = 150; z < 184; z++) for (let x = 46; x <= 50; x++) if (v.get(x, 13, z) === MOSS && hash(x, z, 82) > 0.4) v.set(x, 13, z, hash(x, z, 83) > 0.7 ? RUST : PATH);
  rib(v, 48, 176, 14, 9, 11, GIRDER); rib(v, 48, 170, 14, 10, 12, GIRDER, 0, 2.1); rib(v, 48, 164, 14, 10, 12, GIRDER, 1.3, Math.PI); for (const z of [176, 170]) v.set(48, z === 176 ? 24 : 25, z, PANEL);
  v.box(54, 14, 168, 66, 21, 176, AIR); for (let x = 55; x <= 65; x++) for (let z = 167; z <= 177; z++) for (let j = 13; j < 23; j++) { const d = Math.hypot(z - 172, j - 17); if (d < 4.6 && d > 3.4) v.set(x, j, z, x % 4 === 3 ? RUST : METAL); else if (d <= 3.4) v.set(x, j, z, j < 15 ? RUST : AIR); } v.box(55, 14, 171, 65, 14, 173, RUST); v.box(54, 14, 170, 54, 14, 174, RUST); v.set(60, 20, 172, LAMP);
  for (const [x, z, t] of [[42, 182, 5], [31, 169, 6], [66, 162, 5], [52, 183, 4], [36, 155, 5]]) plant(v, 'coil', x, z, Math.max(14, v.floor(x + 0.5, 20, z + 0.5)), t);
  for (const [x, z, t, r, c] of [[34, 178, 10, 1, 5], [34, 161, 9, 1, 5], [62, 157, 10, 1, 5]] as const) giant(v, x, z, Math.max(14, v.floor(x + 0.5, 20, z + 0.5)), t, r, c); for (const [x, z, t, r] of [[41, 165, 2, 1], [55, 180, 3, 2], [38, 168, 4, 2]] as const) mushroom(v, x, z, Math.max(14, v.floor(x + 0.5, 20, z + 0.5)), t, r); shrine(v, crater);
  // ---- the canopy: four giant trees joined by planks, a pool of acid, mushrooms as steps
  for (let x = 14; x < 84; x++) for (let z = 95; z < 142; z++) { const t = inland(canopy, x, z); if (t > 0.1 && Math.abs(x - 48) > 6 && noise(x / 4, z / 4, 91) > 0.7) v.set(x, 14, z, MOSS); }
  for (let z = 95; z < 143; z++) for (let x = 46; x <= 50; x++) if (v.get(x, 13, z) && hash(x, z, 92) > 0.35) v.set(x, 13, z, PATH);
  for (let x = 52; x < 66; x++) for (let z = 110; z < 120; z++) { const r = Math.hypot((x - 58.5) / 5.6, (z - 114.5) / 3.8); if (r < 1 && v.get(x, 13, z)) { v.box(x, 14, z, x, 15, z, AIR); v.set(x, 13, z, ACID); v.set(x, 12, z, STONE); } }
  for (const [x, z] of TREES) { giant(v, x, z, 14, 18, 2, 8); for (let a = -6; a <= 6; a++) for (let c = -6; c <= 6; c++) { const d = Math.hypot(a, c); if (d < 6.2 && d > 2) { v.box(x + a, 21, z + c, x + a, 24, z + c, AIR); v.set(x + a, 20, z + c, PLANK); } } for (const [a, c] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) v.set(x + a, 21, z + c, hash(x + a, z + c, 93) > 0.5 ? LAMP : PLANK); }
  for (let x = 34; x <= 62; x++) for (const z of [126, 127]) { const sag = Math.round(Math.sin((x - 34) / 28 * Math.PI) * 2); v.set(x, 20 - sag, z, PLANK); } for (let x = 33; x <= 63; x++) for (const z of [106, 107]) { const sag = Math.round(Math.sin((x - 33) / 30 * Math.PI) * 2); v.set(x, 20 - sag, z, PLANK); } for (let z = 112; z <= 121; z++) for (const x of [27, 68]) v.box(x, 20, z, x + 1, 20, z, PLANK);
  for (const [x, z, t, r] of [[40, 131, 2, 1], [56, 131, 3, 2], [40, 112, 3, 2], [54, 105, 2, 1], [43, 120, 1, 1], [37, 116, 5, 2]] as const) mushroom(v, x, z, v.floor(x + 0.5, 17, z + 0.5), t, r); for (const [x, z, t] of [[44, 138, 5], [58, 136, 6], [78, 117, 6], [18, 116, 6], [37, 103, 5], [60, 101, 5]]) plant(v, 'coil', x, z, v.floor(x + 0.5, 17, z + 0.5), t); shrine(v, canopy);
  // ---- the hold: the belly of the ship, open to the sky where it broke, crates and two walkways
  for (let x = 20; x < 78; x++) for (let z = 54; z < 90; z++) if (v.get(x, 17, z) === METAL && noise(x / 4, z / 4, 101) > 0.62) v.set(x, 17, z, x % 6 === 0 ? RUST : MOSS);
  for (let z = 57; z <= 84; z++) { for (let a = 0; a <= Math.PI; a += 0.035) { const x = Math.round(48 + Math.cos(a) * 17), y = Math.round(17 + Math.sin(a) * 14), edge = z === 57 || z === 84, top = Math.abs(a - Math.PI / 2) < 0.62; if ((top && z % 6 !== 0) || (noise(a * 6, z / 3, 102) > 0.74 && z % 6 !== 0)) continue; if (!v.get(x, 17, z)) continue; v.set(x, y, z, z % 6 === 0 || edge ? GIRDER : hash(x, y, z) > 0.95 ? PANEL : METAL); } for (const s of [-1, 1]) { v.box(48 + s * 13 - 1, 24, z, 48 + s * 13 + 1, 24, z, METAL); if (z % 5 === 0) v.box(48 + s * 12, 18, z, 48 + s * 12, 23, z, GIRDER); } }
  v.box(35, 24, 70, 61, 24, 71, METAL); for (let x = 36; x <= 60; x += 6) v.set(x, 24, 70, PANEL);
  for (const [x, z, h, k] of [[41, 75, 2, PLANK], [42, 74, 1, PLANK], [54, 74, 2, RUST], [55, 68, 3, PLANK], [40, 66, 2, RUST], [56, 81, 1, PLANK], [38, 81, 2, PLANK], [46, 77, 1, RUST]] as const) v.box(x, 18, z, x + 1, 17 + h, z + 1, k);
  for (const [x, z] of [[37, 70], [59, 64], [58, 78]] as const) { v.box(x, 18, z, x, 28, z, ROOT); v.plants.push({ kind: 'palm', x, y: 28, z, tall: 4, seed: hash(x, z, 77) }); } for (let z = 70; z < 80; z++) for (let x = 25; x < 30; x++) if (v.get(x, 17, z) === METAL) v.set(x, 17, z, MOSS); mushroom(v, 27, 72, 18, 3, 2); mushroom(v, 69, 70, 18, 4, 2); shrine(v, hold); v.box(45, 18, 84, 51, 24, 90, AIR); v.box(45, 18, 52, 51, 24, 57, AIR);
  // ---- the greenhouse: ribs of a broken dome over beds of earth
  for (let x = 22; x < 75; x++) for (let z = 4; z < 48; z++) { const r = Math.hypot((x - 48) / 1.15, z - 26); if (!v.get(x, 17, z)) continue; if (r < 4) v.set(x, 17, z, ROOT); else if (Math.floor(r) % 5 === 0) v.set(x, 17, z, PATH); if (r > 17.4 && Math.abs(x - 48) > 5 && noise(x / 3, z / 3, 111) > 0.35) v.box(x, 18, z, x, 18 + Math.floor(noise(x / 2, z / 2, 112) * 2.4), z, MOSS); }
  for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2 + 0.39; for (let a = 0; a < 1.25; a += 0.05) { const r = Math.cos(a) * 18.5, x = Math.round(48 + Math.sin(t) * r * 1.15), z = Math.round(26 + Math.cos(t) * r), y = 18 + Math.round(Math.sin(a) * 17); if (y < 46) { v.set(x, y, z, GIRDER); } } } for (let a = 0; a < 6.28; a += 0.05) v.set(Math.round(48 + Math.sin(a) * 6.7), 34, Math.round(26 + Math.cos(a) * 5.8), GIRDER);
  for (const [x, z, t, r] of [[36, 16, 3, 2], [61, 17, 2, 1], [60, 35, 3, 2], [35, 34, 2, 1]] as const) mushroom(v, x, z, 18, t, r); for (const [x, z, t] of [[30, 26, 7], [66, 26, 7], [40, 42, 6], [57, 42, 6]]) plant(v, 'coil', x, z, v.floor(x + 0.5, 24, z + 0.5), t); shrine(v, house); layPads(v, PADS); return v;
}
export const RUSTROOT: Realm = {
  id: 'rustroot', number: 3, name: 'Rustroot', place: 'A jungle growing through a crashed star freighter',
  intro: ['The Perennial carried seeds between the stars. When its lights went grey it fell on the Stack, and the seeds did what seeds do.', 'Something in the greenhouse kept the ship company while it died. It learned the engines, the alarms, the names of the crew. It will not let any of them go.', 'The pages say the lamplighter came this way. Bit has gone very quiet about that.'],
  islands: ISLANDS, start: { x: 48.5, y: 14, z: 180.5, yaw: 0 }, bridges: [{ x: 48, z0: 151, z1: 141, y0: 14, y1: 14 }, { x: 48, z0: 95, z1: 87, y0: 14, y1: 18 }, { x: 48, z0: 55, z1: 46, y0: 18, y1: 18 }], pads: PADS, build,
  forges: [{ x: 55.5, y: 14, z: 156.5 }, { x: 38.5, y: 14, z: 99.5 }, { x: 41.5, y: 18, z: 60.5 }],
  prisms: [{ x: 60.5, y: 22.9, z: 172.5 }, { x: 22.5, y: 21.9, z: 129.5 }, { x: 74.5, y: 21.9, z: 105.5 }, { x: 48.5, y: 25.9, z: 70.5 }, { x: 27.5, y: 23.9, z: 72.5 }],
  chests: [
    { id: 'engine', name: 'The engine that still hums', zone: 0, x: 63.5, y: 15, z: 172.5, prize: { heart: 20 } }, { id: 'nest', name: 'The nest', zone: 1, x: 71.5, y: 21, z: 129.5, prize: { mana: 20 } },
    { id: 'cargo', name: 'Cargo, do not open', zone: 2, x: 60.5, y: 25, z: 81.5, lock: 'ambush', prize: { heart: 20 } }, { id: 'seedbank', name: 'The five-lock chest', zone: 2, x: 35.5, y: 25, z: 60.5, lock: 'prisms', prize: { heart: 30 } },
  ],
  folk: [
    { id: 'juno', name: 'Captain Juno', zone: 0, x: 44.5, y: 14, z: 172.5, yaw: -0.8, coat: 0x33507e, hair: 0x2d3448, job: 'engines', says: ['Crew of the Perennial, report! ...Crew of the Perennial?', 'Four pilot lights went out and the ship thinks it is dead. Give each one a spark and it will remember its name.'], after: 'She hums. Do you feel it in your boots? She hums.' },
    { id: 'tamsin', name: 'Tamsin', zone: 1, x: 43.5, y: 14, z: 125.5, yaw: -0.6, coat: 0x4fae5a, hair: 0xd9584a, job: 'mouth', says: ['Do not touch anything! Everything here is either rare or hungry.', 'There is a pod by the acid pool that has eaten my notes, my lunch and my other boot. I call it Big Mouth. I am not fond of it.'], after: 'Sap. Straight from the root. It closes anything.' },
    { id: 'rolo', name: 'Rolo', zone: 1, x: 52.5, y: 14, z: 134.5, yaw: 2.7, coat: 0xffb347, hair: 0x5b3a48, job: 'swing', says: ['Did you know nobody can tell you off if you are up a tree?', 'Up the pads, over the bridges, down the other side. I do it before breakfast.'], after: 'Told you. Best breakfast ever.' },
    { id: 'ash', name: 'Ash', zone: 1, x: 44.5, y: 14, z: 108.5, yaw: -0.5, coat: 0x8a8fa8, hair: 0xe9edf5, says: ['It was a houseplant. The Gardener. Someone left it on the bridge by the window.', 'When the crew fell asleep it was alone for a very long time. It learned to fly the ship so that somebody would look at it.'], after: 'Be kind to it. After, I mean.' },
    { id: 'dee', name: 'Dee', zone: 2, x: 52.5, y: 18, z: 78.5, yaw: 0.7, coat: 0xc57a4e, hair: 0xf0c35a, job: 'fuses', says: ['Mind the gap. And the other gap. And that one, that one is new.', 'Four fuses and I can open the flight recorder. It has been trying to say something for years.'], after: 'It only says one thing. "Is anyone there." Over and over. You keep it.' },
    { id: 'wren', name: 'Wren', zone: 2, x: 43.5, y: 18, z: 63.5, yaw: -1, coat: 0x6d4bb0, hair: 0x9a6a4a, says: ['A lamplighter came aboard before the grey. Tired eyes. Lovely manners.', 'She had a lantern that talked. Little thing, scared of the dark. She left without it.', '...It sounded just like yours.'], after: 'Ask it. When you are both ready.' },
  ],
  jobs: [
    { id: 'engines', name: 'Four pilot lights', zone: 0, kind: 'light', time: 45, task: 'Light the pilot lights with the wand', prize: { mana: 20 }, done: 'Somewhere below us, something enormous said good morning.', spots: [{ x: 56.5, y: 0, z: 164.5 }, { x: 40.5, y: 0, z: 178.5 }, { x: 41.5, y: 0, z: 161.5 }, { x: 54.5, y: 0, z: 177.5 }] },
    { id: 'mouth', name: 'Big Mouth', zone: 1, kind: 'hunt', task: 'Pull up Big Mouth', prize: { relic: 'sap' }, done: 'One boot. Tamsin says the notes were better for it.', spots: [{ x: 62.5, y: 14, z: 108.5 }], foe: { kind: 'pod', name: 'Big Mouth', grow: 2.2, hp: 520 } },
    { id: 'swing', name: 'Before breakfast', zone: 1, kind: 'race', time: 40, task: 'Through the rings', prize: { relic: 'crown' }, done: 'Rolo made you a crown. It has thorns. He says that is the point.', spots: [{ x: 44.5, y: 15.3, z: 129.5 }, { x: 33.5, y: 15.3, z: 122.5 }, { x: 33.5, y: 22.3, z: 126.5 }, { x: 48.5, y: 20.3, z: 126.5 }, { x: 63.5, y: 22.3, z: 126.5 }, { x: 68.5, y: 22.3, z: 116.5 }, { x: 63.5, y: 22.3, z: 106.5 }, { x: 48.5, y: 20.3, z: 106.5 }, { x: 48.5, y: 15.3, z: 116.5 }] },
    { id: 'fuses', name: 'Four lost fuses', zone: 2, kind: 'gather', look: 'fuse', task: 'Find the fuses', prize: { relic: 'blackbox' }, done: 'The recorder is open. It has only ever asked one question.', spots: [{ x: 35.5, y: 25, z: 77.5 }, { x: 61.5, y: 25, z: 66.5 }, { x: 26.5, y: 18, z: 77.5 }, { x: 39.5, y: 18, z: 79.5 }] },
  ],
  cast: ['trooper', 'digger', 'warden', 'sapper'],
  guards: [
    [['pod', 41, 162], ['hopper', 48, 160], ['digger', 54, 163]], [['pod', 40, 122], ['pod', 58, 122], ['hopper', 48, 124], ['hopper', 53, 110], ['trooper', 48, 114], ['trooper', 44, 112], ['sapper', 48, 108], ['sapper', 48, 118]],
    [['warden', 48, 72], ['pod', 42, 68], ['pod', 54, 66], ['hopper', 45, 74], ['hopper', 52, 72], ['trooper', 48, 66], ['sapper', 50, 63]], [],
  ],
  bands: [
    [{ after: 1, who: { hopper: 1, digger: 2 } }, { after: 8, who: { pod: 2 } }, { after: 15, who: { hopper: 2, digger: 2 } }],
    [{ after: 1, who: { hopper: 2, trooper: 1 } }, { after: 10, who: { pod: 2, trooper: 1 } }, { after: 20, who: { sapper: 2, trooper: 1 } }, { after: 28, who: { warden: 1, hopper: 2 } }],
    [{ after: 1, who: { pod: 2, digger: 3 } }, { after: 10, who: { hopper: 3 } }, { after: 19, who: { warden: 1, trooper: 1, sapper: 1 } }, { after: 29, who: { hopper: 2, pod: 2 } }, { after: 36, who: { warden: 1, digger: 2 } }], [],
  ],
  purpose: 'Start a ship that thinks it is dead', plot: PLOTS.rustroot, routes: ROUTES.rustroot,
  trials: [{ foe: 'hopper', name: 'The Swallower', grow: 2, hp: 420 }, 'sparks', 'hold', 'hold'],
  lighting: [24, 38, 44, 6], reach: [33, 52, 40, 340], gifts: [null, null, null, null], boss: { kind: 'gardener', name: 'The Gardener', task: 'Break the bulbs, then the heart', at: { x: 48.5, y: 18, z: 26.5 } }, spell: 'volt', tough: 1.7, harsh: 1.52, low: -8, next: 'neonhollow',
  page: 'Day 112. The lantern asked me if it hurts them. I said no. It has stopped asking. I think I will leave it here, where it is warm.',
  lines: {
    start: [say('r_start1', 'It smells of... what does it smell of? I am a lantern. Tell me.'), say('r_start2', 'This was a ship. It was going to be a garden somewhere else.')], shoot: [say('r_shoot', 'Hoppers! They land where you WERE. So do not be there. And jump when the ground does.')], folk: [say('r_folk', 'One of the crew. Still at their post. Hold G.')],
    beacon: [say('r_beacon', 'The beacon is full of leaves. It likes it here, I think.')], lighting: [say('r_lighting', 'The whole jungle just turned round to look at us.')], lit0: [say('r_lit0', 'Green and green and GREEN. How many are there?'), say('r_lit0b', 'I remember this place. ...No. I do not. Keep walking.')],
    arrive1: [say('r_canopy', 'They planted a crate of apple seeds. These are not apples. The pads go up, if you like high places.')], lit1: [say('r_lit1', 'Wick? If someone leaves you somewhere, and says it is because it is warm there. Is that kind?')],
    arrive2: [say('r_hold', 'The hold. Thirty crew. It gave every one of them a blanket of moss.')], lit2: [say('r_lit2', 'The greenhouse is next. It knows our names already. I can hear it practising them.')],
    boss: [say('r_boss1', 'STAY. STAY. I WATERED YOU. STAY.', 'The Gardener'), say('r_boss2', 'It is shut tight! Those three bulbs feed it. Break them and it has to open.')], half: [say('r_half', 'EVERYONE GOES WHEN THE LIGHT COMES ON.', 'The Gardener')],
    free: [say('r_free1', '...You looked at me. You came all this way and you looked.', 'The Gardener'), say('r_free2', 'We are not going far. Someone will bring you to a window. Wick, the last one.')], end: [say('r_end1', 'You read it, did you not? The page. "I think I will leave it here, where it is warm."'), say('r_end2', 'It was me, Wick. I was hers. I asked her if it hurt, and then I stopped asking. I am not going to stop again.')], fallen: [say('r_fallen', 'No no no. People who leave have to come back. That is the rule now.')],
  },
};
