import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/sim/bot.ts';
import { Game } from '../src/sim/game.ts';
import { idle } from '../src/sim/player.ts';
import { bridgeBlocks, ISLANDS, PRISMS } from '../src/sim/sunbreak.ts';
const steps = (g: Game, n: number, use = false) => { for (let k = 0; k < n; k++) g.step({ ...idle(), use, swap: g.offer ? 1 : 0 }); };

test('a good player can finish the world', () => { const g = new Game('story'), b = new Bot(true), s = g.story!; for (let k = 0; k < 60 * 600 && !s.won; k++) { g.step(b.act(g)); g.events = []; if (g.down) s.again(g); } assert.ok(s.won, s.task); assert.equal(s.lit, 4); assert.ok(s.falls <= 4, String(s.falls)); });
test('lighting a beacon needs Wick near, then builds the bridge and teaches a shape', () => {
  const g = new Game('story'), s = g.story!; steps(g, 5); Object.assign(g.player, { x: 48.5, z: 162, y: 14 }); g.player.hp = g.player.max = 1e6; steps(g, 60, true); assert.ok(s.lighting); const at = s.charge; Object.assign(g.player, { x: 48.5, z: 180, y: 14 }); steps(g, 60); assert.equal(s.charge, at); Object.assign(g.player, { x: 48.5, z: 162, y: 14 }); g.foes = []; steps(g, 60 * 22); assert.equal(s.lit, 1); assert.ok(g.arms.owned.includes('rattle')); steps(g, 300); for (const b of bridgeBlocks(0)) assert.ok(g.voxels.solid(b.x, b.y, b.z)); });
test('getting up returns to the last beacon and Mortar keeps most of his wounds', () => { const g = new Game('story'), s = g.story!; s.zone = 3; s.entered = 2; Object.assign(g.player, { x: 48.5, y: 18, z: 42 }); steps(g, 2); const m = g.foes.find((f) => f.kind === 'mortar')!; m.hp = m.max * 0.4; steps(g, 1); g.player.hp = 1; g.hurt(50, 0, 0); assert.ok(g.down); s.again(g); assert.ok(!g.down && g.player.hp === 100 && Math.abs(g.player.z - ISLANDS[2].beacon.z) < 4); assert.ok(g.voxels.free(g.player.x, g.player.y, g.player.z, 0.34, 1.7)); Object.assign(g.player, { x: 48.5, y: 18, z: 42 }); steps(g, 2); const again = g.foes.find((f) => f.kind === 'mortar')!; assert.ok(Math.abs(again.hp / again.max - 0.52) < 0.01); });
test('walking into a prism takes it once', () => { const g = new Game('story'); const q = PRISMS[1]; Object.assign(g.player, { x: q.x, y: q.y - 0.8, z: q.z }); steps(g, 10); assert.equal(g.story!.prisms.size, 1); assert.equal(g.events.filter((e) => e.t === 'prism').length, 1); });
