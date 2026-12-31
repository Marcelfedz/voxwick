/** Treasure. Each one changes a rule for good. */
import type { Mods } from './game.ts';
export interface Relic { id: string; name: string; about: string; colour: number; take: (m: Mods) => void }
export const RELICS: Relic[] = [
  { id: 'kite', name: 'Kite tail', about: 'Hold jump while falling to glide', colour: 0xff8fc0, take: (m) => { m.glide = 1; } },
  { id: 'mitt', name: "Baker's mitt", about: 'The big spells cost a third less', colour: 0xffb347, take: (m) => { m.thrift = 0.34; } },
  { id: 'bell', name: 'Ferry bell', about: 'The dash comes back twice as fast', colour: 0xf0c35a, take: (m) => { m.dash = 1; } },
  { id: 'heartwork', name: 'Clockwork heart', about: 'Once per beacon, falling is not the end', colour: 0xff5a6a, take: (m) => { m.revive = 1; } },
  { id: 'compass', name: "Captain's compass", about: 'Marks chests, prisms and sleepers nearby', colour: 0x5fe3ff, take: (m) => { m.compass = 1; } },
  { id: 'skates', name: 'Bone skates', about: 'Slides go further, and hurt whoever is in the way', colour: 0xeafcff, take: (m) => { m.skates = 1; } },
  { id: 'lodestone', name: 'Lodestone', about: 'Hearts fly to you from afar and heal half as much again', colour: 0x7d8bff, take: (m) => { m.magnet = 1; } },
  { id: 'mainsail', name: 'Mainsail', about: 'The wall is wider and stands twice as long', colour: 0xfff1d0, take: (m) => { m.sail = 1; } },
  { id: 'sap', name: 'Sap vial', about: 'Rest heals you all the way', colour: 0x9be84a, take: (m) => { m.regen = 1; } },
  { id: 'blackbox', name: 'Black box', about: 'The nova fills half as fast again', colour: 0xb673ff, take: (m) => { m.nova = 0.5; } },
  { id: 'crown', name: 'Thorn crown', about: 'Dashing through someone hurts them', colour: 0x37b596, take: (m) => { m.thorns = 45; } },
  { id: 'propeller', name: 'Spare propeller', about: 'One more jump in the air', colour: 0xc57a4e, take: (m) => { m.hop = 1; } },
  { id: 'cat', name: 'Lucky cat', about: 'They drop half as many coins again', colour: 0xffd34d, take: (m) => { m.luck = 0.5; } },
  { id: 'watch', name: 'Stopped watch', about: 'Your dash slows everyone nearby for a moment', colour: 0x8fd0ff, take: (m) => { m.stop = 1; } },
  { id: 'ticket', name: 'Return ticket', about: 'Falling into the void costs you nothing', colour: 0xff6ad5, take: (m) => { m.ticket = 1; } },
  { id: 'heels', name: 'Spring heels', about: 'You jump a little higher', colour: 0xff9ac4, take: (m) => { m.spring = 0.12; } },
  { id: 'breath', name: 'Bottled breath', about: 'Mana comes back a third faster', colour: 0x9fe9ff, take: (m) => { m.mana += 0.33; } },
  { id: 'bark', name: 'Bark charm', about: 'Everything hurts a tenth less', colour: 0xb58a5a, take: (m) => { m.guard += 0.1; } },
  { id: 'gears', name: 'Night shift gears', about: 'You reload a third faster', colour: 0xff6ad5, take: (m) => { m.reload += 0.33; } },
];
export interface Hat { id: string; name: string; about: string; colour: number }
export const HATS: Hat[] = [{ id: 'party', name: 'Party hat', about: 'Bit has never been to a party', colour: 0xffd34d }, { id: 'captain', name: 'Captain\'s cap', about: 'Bit would like to be saluted', colour: 0x5f9be8 }, { id: 'flower', name: 'One flower', about: 'It was hers', colour: 0xff8fc0 }, { id: 'tophat', name: 'Top hat', about: 'For arriving on time', colour: 0xb673ff }];
export const hat = (id: string) => HATS.find((q) => q.id === id)!;
export const relic = (id: string) => RELICS.find((r) => r.id === id)!;
