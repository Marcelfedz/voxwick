/** The kinds of block. `hard` ones never break, so nobody can dig the way forward out of the world. */
export interface Kind { name: string; hard?: boolean; /** How much light it gives, 0 to 1. */ glow?: number; hurts?: boolean; /** Colour of the pieces when it breaks. */ chip: number }
export const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, PLANK = 5, LOG = 6, LEAF = 7, METAL = 8, PANEL = 9, LAVA = 10, CRYSTAL = 11, PATH = 12, ROOF = 13, CLOTH = 14, CORE = 15, SHRINE = 16, PAD = 17, BLOSSOM = 18, LAMP = 19, LIGHT = 20, SPARK = 21, RUST = 22, TIMBER = 23, ICE = 24, WATER = 25, SNOW = 26, PINE = 27, BONE = 28, HULL = 29, SAIL = 30, GLACIER = 31;
export const KINDS: Kind[] = [
  { name: 'air', chip: 0 }, { name: 'grass', chip: 0x6fbf4a }, { name: 'dirt', chip: 0x8a5a3c }, { name: 'stone', chip: 0x8d8fa0 }, { name: 'sandstone', chip: 0xe8c98a },
  { name: 'plank', chip: 0xc08a50 }, { name: 'log', chip: 0x6d4a33 }, { name: 'leaf', chip: 0x2fae8e }, { name: 'metal', chip: 0x5d6b85 }, { name: 'panel', chip: 0x59e0ff, glow: 0.9 },
  { name: 'lava', chip: 0xff7a1f, glow: 1, hurts: true, hard: true }, { name: 'crystal', chip: 0xb06bff, glow: 0.8 }, { name: 'path', chip: 0xb9a68c }, { name: 'roof', chip: 0xd9533f }, { name: 'cloth', chip: 0xffc23d },
  { name: 'core', chip: 0x3a3550, hard: true }, { name: 'shrine', chip: 0xf4ead2, hard: true }, { name: 'pad', chip: 0x7dffb0, glow: 0.9, hard: true }, { name: 'blossom', chip: 0xff8fc0 }, { name: 'lamp', chip: 0xffe9a0, glow: 1 },
  { name: 'light', chip: 0xffe6a0, glow: 0.55, hard: true }, { name: 'spark', chip: 0xffb347, glow: 0.5 }, { name: 'rust', chip: 0xb5623c }, { name: 'timber', chip: 0x7a4a34 }, { name: 'ice', chip: 0xbdf3ff }, { name: 'water', chip: 0x2f8fb8, hurts: true, hard: true }, { name: 'snow', chip: 0xf2f7ff }, { name: 'pine', chip: 0x2d6f74 },
  { name: 'bone', chip: 0xf1e6cf }, { name: 'hull', chip: 0x5b3f4c }, { name: 'sail', chip: 0xf3d9ac }, { name: 'glacier', chip: 0x8fd6ea },
];
