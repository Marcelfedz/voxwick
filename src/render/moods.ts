/** The light and the sky of each world. */
export interface Mood { /** Sky from below the horizon to straight up. */ sky: [number, number, number, number]; fog: number; near: number; far: number; sun: number; bright: number; at: [number, number, number]; above: number; below: number; fill: number; cloud: number; /** Top and side of the islands in the distance. */ isle: [number, number, number]; planet: [number, number, number, number]; aurora: number; stars: number; /** Height and colours of the sea, when there is one. */ sea?: [number, number, number]; motes: number }
export const MOODS: Record<string, Mood> = {
  sunbreak: { sky: [0xe06a74, 0xffb27a, 0x5fb4e8, 0x2a4fb0], fog: 0xf7b592, near: 70, far: 400, sun: 0xffdfae, bright: 3.2, at: [-0.56, 0.62, 0.42], above: 0xc9e2ff, below: 0xd39a8f, fill: 1.55, cloud: 0xfff0e2, isle: [0x86c95a, 0x8a86b4, 0xff97c4], planet: [0x9a5bb8, 0xe08bb0, 0x6d4bb0, 0xffe3b8], aurora: 0, stars: 0.4, motes: 0xffe6a0 },
};
