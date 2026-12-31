/** Achievements: things worth being told about. The rules do not know them; they only listen to what happens. */
import type { Event, Game } from './sim/game.ts';
import { REALMS } from './sim/realms.ts';
import { TOP } from './sim/forge.ts';
import { BOOK } from './sim/spells.ts';
import { journey, keep } from './save.ts';
export interface Feat { id: string; name: string; about: string; /** How many times, when it takes more than one. */ of?: number }
export const FEATS: Feat[] = [
  { id: 'lit', name: 'Let there be colour', about: 'Light a beacon' }, { id: 'asks', name: 'A good listener', about: 'Ask people twenty questions', of: 20 }, { id: 'town', name: 'Nobody left asleep', about: 'Wake everyone in a world' }, { id: 'hands', name: 'Helping hands', about: 'Do every job in a world' }, { id: 'prisms', name: 'Five of a kind', about: 'Find every prism in a world' }, { id: 'ear', name: 'Perfect ear', about: 'Answer a melody without one wrong note' },
  { id: 'world1', name: 'Pink water', about: 'Wake Sunbreak' }, { id: 'world2', name: 'The sea is loud', about: 'Wake Glasswater' }, { id: 'world3', name: 'A window seat', about: 'Wake Rustroot' }, { id: 'world4', name: 'Ten past four', about: 'Wake Neon Hollow' }, { id: 'clean', name: 'On your feet', about: 'Wake a world without falling once' },
  { id: 'route1', name: 'Head for heights', about: 'Finish a sky route' }, { id: 'route8', name: 'Nothing but air', about: 'Finish all eight sky routes', of: 8 }, { id: 'steady', name: 'Did not look down', about: 'Finish a sky route without one fall' }, { id: 'gold1', name: 'Faster than the wind', about: 'Finish a sky route in gold time' }, { id: 'gold8', name: 'Made of gold', about: 'Gold on all eight sky routes', of: 8 },
  { id: 'heads', name: 'Between the eyes', about: 'A hundred finishing head shots', of: 100 }, { id: 'kills', name: 'Lamplighter', about: 'Send a thousand of the Hush home', of: 1000 }, { id: 'burst', name: 'Everybody out', about: 'Beat five with one Nova' }, { id: 'spells', name: 'The whole book', about: 'Teach the wand all five spells', of: BOOK.length }, { id: 'forge', name: 'As good as it gets', about: 'Take something to level five at the forge' }, { id: 'rich', name: 'Heavy pockets', about: 'Carry a thousand coins', of: 1000 }, { id: 'level', name: 'Double figures', about: 'Reach level ten' }, { id: 'wave', name: 'Last light', about: 'Reach wave ten in survival' },
];
export class Feats {
  private wrong = false; private novaAt = -9; private novaKills = 0; private won: (f: Feat) => void;
  constructor(won: (f: Feat) => void) { this.won = won; }
  has(id: string) { return journey.feats.includes(id); }
  count(f: Feat) { return this.has(f.id) ? f.of ?? 1 : Math.min(f.of ?? 1, journey.tally[f.id] ?? 0); }
  private give(id: string) { if (this.has(id)) return; journey.feats.push(id); keep(); this.won(FEATS.find((f) => f.id === id)!); }
  /** Counts up to what a feat asks for; `to` sets it instead. */
  private add(id: string, to?: number) { const f = FEATS.find((q) => q.id === id)!, n = to ?? (journey.tally[id] ?? 0) + 1; if (this.has(id)) return; journey.tally[id] = n; if (n >= (f.of ?? 1)) this.give(id); }
  /** One thing that happened, in a game that counts. */
  hear(e: Event, g: Game) {
    const s = g.story, r = g.realm; switch (e.t) {
      case 'lit': this.give('lit'); break; case 'ask': this.add('asks'); break; case 'wake': if (s && s.woken.size === r.folk.length) this.give('town'); break; case 'done': if (s && s.jobs.size === r.jobs.length) this.give('hands'); break; case 'prism': if (e.n === r.prisms.length) this.give('prisms'); break;
      case 'note': if (e.by === 'bad') this.wrong = true; break; case 'errand': if (s && s.realm.plot[s.zone]?.steps[s.plot.n - 1]?.do === 'tune') { if (!this.wrong) this.give('ear'); this.wrong = false; } break;
      case 'won': this.give(`world${r.number}`); if (s && !s.falls) this.give('clean'); break;
      case 'finish': { this.give('route1'); if (!e.slips) this.give('steady'); if (e.gold) this.give('gold1'); const all = REALMS.flatMap((q) => { const t = q.id === r.id ? s!.routes.best : journey.pasts[q.id]?.routes ?? {}; return q.routes.map((o) => ({ t: t[o.id] ?? 0, gold: o.gold })); }); this.add('route8', all.filter((q) => q.t).length); this.add('gold8', all.filter((q) => q.t && q.t <= q.gold).length); break; }
      case 'nova': this.novaAt = g.time; this.novaKills = 0; break; case 'kill': this.add('kills'); if (e.head) this.add('heads'); if (g.time - this.novaAt < 0.5 && ++this.novaKills >= 5) this.give('burst'); break;
      case 'study': this.add('spells', g.arms.spells.length); break; case 'forged': if (e.mk >= TOP) this.give('forge'); break; case 'coin': if (g.purse > (journey.tally.rich ?? 0)) this.add('rich', g.purse); break; case 'level': if (e.n >= 9) this.give('level'); break; case 'wave': if (e.n >= 10) this.give('wave'); break;
    }
  }
}
