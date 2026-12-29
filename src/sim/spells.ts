/** What the wand can be made of. A quick cast, and something bigger when the right button is held. */
export type Spell = 'ember' | 'volt' | 'rime' | 'thorn' | 'heft';
export interface Magic { name: string; about: string; big: string; dmg: number; every: number; speed: number; splash: number; gravity: number; cost: number; bigCost: number; bigDmg: number; colour: number; pale: number }
export const BOOK: Spell[] = ['ember', 'volt', 'rime', 'thorn', 'heft'];
export const SPELLS: Record<Spell, Magic> = {
  ember: { name: 'Ember', about: 'Fire that splashes', big: 'Fireball: breaks blocks and throws you up', dmg: 24, every: 0.3, speed: 46, splash: 1.5, gravity: 2, cost: 5, bigCost: 32, bigDmg: 85, colour: 0xff8a2a, pale: 0xffe07a },
  volt: { name: 'Volt', about: 'Lightning that jumps to two more', big: 'Thunderhead: strikes where you look', dmg: 15, every: 0.2, speed: 120, splash: 0, gravity: 0, cost: 4, bigCost: 38, bigDmg: 105, colour: 0x7db4ff, pale: 0xe6f2ff },
  rime: { name: 'Rime', about: 'Four hits freeze; frozen things take half as much again', big: 'Whiteout: freezes everyone near, and lava and water too', dmg: 16, every: 0.24, speed: 62, splash: 0, gravity: 0, cost: 4, bigCost: 34, bigDmg: 42, colour: 0x5fe8f0, pale: 0xeafcff },
  thorn: { name: 'Thorn', about: 'Seeds that find their own way', big: 'Garden: heals you and holds them', dmg: 21, every: 0.32, speed: 30, splash: 0, gravity: 0, cost: 5, bigCost: 40, bigDmg: 30, colour: 0x9be84a, pale: 0xffd3ea },
  heft: { name: 'Heft', about: 'Throws them in the air, where everything hurts a third more', big: 'Well: pulls everyone in, swallows shots, and drops the lot', dmg: 20, every: 0.32, speed: 42, splash: 0, gravity: 0, cost: 5, bigCost: 40, bigDmg: 80, colour: 0xc06bff, pale: 0xf3dcff },
};
