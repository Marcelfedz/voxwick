/** Bots play the first world: node tools/runs.ts good|casual first last [survival] */
import { Bot } from '../src/sim/bot.ts';
import { Game } from '../src/sim/game.ts';
const [who = 'good', a = '1', b = '4'] = process.argv.slice(2); let falls = 0, time = 0, done = 0;
for (let n = +a; n <= +b; n++) {
  const g = new Game(true), bot = new Bot(who === 'good'), s = g.story!, marks: string[] = []; let was = 0, gone = 0; for (let k = 0; k < n * 13; k++) g.rand();
  for (let k = 0; k < 60 * 900 && !s.won; k++) { g.step(bot.act(g)); g.events = []; if (s.zone !== was) { marks.push(`${Math.round(s.seconds)}s`); was = s.zone; } if (g.down) { gone++; marks.push(`x${s.zone + 1}`); if (gone > 14) break; s.again(g); } }
  console.log(`${who} ${n}: ${s.won ? 'finished' : `STUCK at ${s.zone} (${g.player.x.toFixed(0)}, ${g.player.y.toFixed(0)}, ${g.player.z.toFixed(0)}) ${s.task}`} ${Math.round(s.seconds)}s, ${s.falls} falls, ${g.kills} kills  ${marks.join(' ')}`); falls += s.falls; time += s.seconds; done += +s.won;
}
const m = +b - +a + 1; console.log(`${who}: ${done}/${m} finished, ${(time / m).toFixed(0)}s, ${(falls / m).toFixed(1)} falls each`);
