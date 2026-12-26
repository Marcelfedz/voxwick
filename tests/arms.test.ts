import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPARK } from '../src/sim/blocks.ts';
import { Game, NOVA_FULL } from '../src/sim/game.ts';
import { idle, type Input } from '../src/sim/player.ts';
const fresh = () => { const g = new Game(); g.voxels.box(40, 14, 160, 56, 22, 182, 0); Object.assign(g.player, { x: 48.5, y: 14, z: 178.5 }); return g; };
const run = (g: Game, i: Partial<Input>, n: number) => { for (let k = 0; k < n; k++) g.step({ ...idle(), ...i }); };
const kinds = (g: Game, t: string) => g.events.filter((e) => e.t === t).length;

test('the wand burns a target in front and spends mana that comes back', () => { const g = fresh(), f = g.spawn('dummy', 48.5, 14, 168.5); run(g, { fire: true }, 40); assert.ok(f.hp < 100); assert.ok(g.arms.mana < 100); run(g, {}, 200); assert.equal(g.arms.mana, 100); });
test('the pistol needs a press for each shot; the repeater does not', () => { const g = fresh(); run(g, { swap: 2 }, 1); run(g, {}, 20); run(g, { fire: true }, 60); assert.equal(kinds(g, 'fire'), 1); g.arms.owned.push('rattle'); run(g, { swap: 3 }, 1); run(g, {}, 20); run(g, { fire: true }, 60); assert.ok(kinds(g, 'fire') > 10); });
test('an empty magazine reloads by itself', () => { const g = fresh(); g.arms.owned.push('rattle'); run(g, { swap: 3 }, 1); run(g, {}, 20); run(g, { fire: true }, 260); assert.equal(kinds(g, 'reload'), 1); run(g, {}, 100); assert.equal(g.arms.ammo.rattle, 42); });
test('the long rifle hits hard, harder on the head, and passes through', () => { const g = fresh(); g.arms.owned.push('longlight'); const a = g.spawn('dummy', 48.5, 14, 172.5), b = g.spawn('dummy', 48.5, 14, 169.5); a.hp = b.hp = 500; run(g, { swap: 4 }, 1); run(g, { alt: true }, 60); run(g, { alt: true, fire: true }, 2); assert.equal(500 - a.hp, 190); assert.equal(500 - b.hp, 190); });
test('a full fireball breaks a wall and throws Wick up when aimed at the floor', () => { const g = fresh(); g.voxels.box(44, 14, 170, 52, 18, 170, 4); run(g, { alt: true }, 60); run(g, {}, 40); assert.ok(kinds(g, 'broke') >= 1); const h = fresh(); h.player.pitch = -1.5; run(h, { alt: true }, 60); let top = 0; for (let k = 0; k < 60; k++) { run(h, {}, 1); top = Math.max(top, h.player.y); } assert.ok(top > 15.5, String(top)); assert.equal(h.player.hp, 100); });
test('the wall stops bolts, then goes away', () => { const g = fresh(), f = g.spawn('dummy', 48.5, 14, 168.5); run(g, { wall: true }, 1); const n = () => g.voxels.data.filter((k) => k === SPARK).length; assert.equal(n(), 15); run(g, { fire: true }, 60); assert.equal(f.hp, 100); run(g, {}, 480); assert.equal(n(), 0); });
test('the nova needs a full charge and hits all around', () => { const g = fresh(); const a = g.spawn('dummy', 50.5, 14, 172.5), b = g.spawn('dummy', 46.5, 14, 181.5); run(g, { nova: true }, 1); assert.equal(a.hp, 100); g.nova = NOVA_FULL; run(g, { nova: true }, 1); assert.ok(a.hp <= 0 && b.hp <= 0); assert.equal(g.nova, 0); });
test('dashing avoids harm; running out of health ends it', () => { const g = fresh(); g.player.dash = 0.1; g.hurt(50, 0, 0); assert.equal(g.player.hp, 100); g.player.dash = 0; g.hurt(150, 0, 0); assert.ok(g.down); });
