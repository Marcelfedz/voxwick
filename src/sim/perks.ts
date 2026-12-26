/** What Wick can learn. Each level offers three; most can be taken more than once. */
import type { Game } from './game.ts';
export interface Perk { id: string; name: string; about: string; most: number; take: (g: Game) => void }
export const PERKS: Perk[] = [
  { id: 'hot', name: 'Hot hands', about: 'The wand hits 20% harder', most: 5, take: (g) => { g.mods.fire += 0.2; } },
  { id: 'tuned', name: 'Fine tuning', about: 'Every gun hits 20% harder', most: 5, take: (g) => { g.mods.gun += 0.2; } },
  { id: 'pockets', name: 'Deep pockets', about: 'Magazines hold a third more', most: 3, take: (g) => { g.mods.mag += 0.34; } },
  { id: 'quick', name: 'Quick fingers', about: 'Reload 30% faster', most: 3, take: (g) => { g.mods.reload += 0.3; } },
  { id: 'river', name: 'Wide river', about: 'Mana comes back 40% faster', most: 3, take: (g) => { g.mods.mana += 0.4; } },
  { id: 'heart', name: 'Big heart', about: '25 more health, now and always', most: 4, take: (g) => { g.player.max += 25; g.player.hp += 25; } },
  { id: 'legs', name: 'Long legs', about: 'Run 8% faster', most: 3, take: (g) => { g.player.speed += 0.08; } },
  { id: 'feather', name: 'Feather', about: 'One more jump in the air', most: 1, take: (g) => { g.player.extra++; } },
  { id: 'kiss', name: 'Ember kiss', about: 'What the wand touches keeps burning', most: 3, take: (g) => { g.mods.burn += 24; } },
  { id: 'cracker', name: 'Firecracker', about: 'A head shot that finishes someone goes off', most: 3, take: (g) => { g.mods.pop += 42; } },
  { id: 'thanks', name: 'Warm thanks', about: 'Each one sent home gives you 4 health', most: 3, take: (g) => { g.mods.leech += 4; } },
  { id: 'coat', name: 'Thick coat', about: 'Everything hurts 12% less', most: 3, take: (g) => { g.mods.guard += 0.12; } },
];
/** Experience from one level to the next. */
export const need = (level: number) => 45 + level * 30;
