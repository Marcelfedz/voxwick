/** Bots play the first world: node tools/runs.ts good|casual first last [story|survival] [world] */
import { Bot } from '../src/sim/bot.ts';
import { Game, type Hero } from '../src/sim/game.ts';
import { realm } from '../src/sim/realms.ts';
const [who = 'good', a = '1', b = '4', mode = 'story', at = 'sunbreak'] = process.argv.slice(2);
/** Someone who comes from the worlds before this one, with half of what they hide. */
const no = realm(at).number, hero: Hero | undefined = no === 1 ? undefined : { xp: 0, level: 6 * (no - 1), taken: [['hot', no], ['river', 1], ['tuned', no - 1], ['heart', no - 1], ['coat', no - 1], ['kiss', no - 1]], hands: ['rattle', 'longlight', ...(no > 2 ? ['drum' as const] : [])], spells: ['volt', 'rime', ...(no > 2 ? ['thorn' as const] : []), ...(no > 4 ? ['heft' as const] : [])], spell: 'ember', relics: ['kite', 'mitt'], hearts: 20 * (no - 1), mana: 15 };
let falls = 0, time = 0, done = 0;
if (mode === 'survival') { let sum = 0; for (let n = +a; n <= +b; n++) { const g = new Game('survival'), bot = new Bot(who === 'good'); for (let k = 0; k < n * 13; k++) g.rand(); for (let k = 0; k < 60 * 900 && !g.down; k++) { g.step(bot.act(g)); g.events = []; } const s = g.survival!; sum += s.wave; console.log(`${who} ${n}: wave ${s.wave}, ${s.score} points, ${g.kills} kills, level ${g.level}, ${Math.round(s.seconds)}s`); } console.log(`${who}: wave ${(sum / (+b - +a + 1)).toFixed(1)} on average`); process.exit(); }
for (let n = +a; n <= +b; n++) {
  const g = new Game('story', at, hero), bot = new Bot(who === 'good'), s = g.story!, marks: string[] = []; let was = 0, gone = 0; for (let k = 0; k < n * 13; k++) g.rand();
  for (let k = 0; k < 60 * 900 && !s.won; k++) { g.step(bot.act(g)); g.events = []; if (s.zone !== was) { marks.push(`${Math.round(s.seconds)}s`); was = s.zone; } if (g.down) { gone++; marks.push(`x${s.zone + 1}`); if (gone > 14) break; s.again(g); } }
  console.log(`${who} ${n}: ${s.won ? 'finished' : `STUCK at ${s.zone} (${g.player.x.toFixed(0)}, ${g.player.y.toFixed(0)}, ${g.player.z.toFixed(0)}) ${s.task}`} ${Math.round(s.seconds)}s, ${s.falls} falls, ${g.kills} kills, level ${g.level}  ${marks.join(' ')}`); falls += s.falls; time += s.seconds; done += +s.won;
}
const m = +b - +a + 1; console.log(`${who}: ${done}/${m} finished, ${(time / m).toFixed(0)}s, ${(falls / m).toFixed(1)} falls each`);
