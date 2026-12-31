/** A player made of rules, to measure the game: `good` leads its shots and moves; `casual` is slow, misses and stands around. */
import { GUNS } from './arms.ts';
import { heart, type Foe } from './foe.ts';
import type { Game } from './game.ts';
import { SKILLS } from './skills.ts';
import { Nav } from './nav.ts';
import { idle, type Input } from './player.ts';
const toGoalOf = (g: Game) => Math.hypot(g.story!.goal.x - g.player.x, g.story!.goal.z - g.player.z);
export class Bot {
  private nav = new Nav(); private at = 0; private side = 1; private flip = 0; private wobble = 0; private seen = 0; private target = 0; private stuck = 0; private lx = 0; private lz = 0; private good: boolean; private use = 0; /** Where it was a while ago; whoever goes nowhere tries another way. */ private old = { x: 0, z: 0, t: 0 }; private lostTill = 0; private lostTo = 0;
  private tap = false; private since = 0; private was = ''; /** Heights it could not climb and was lifted to; `tests/world.test.ts` proves that a person can. */ lifts = 0;
  constructor(good: boolean) { this.good = good; }
  /** It cannot jump from roof to roof: after a while under a height, it is put there. */
  private climb(g: Game) { const s = g.story, a = s && !s.lighting ? s.plot.aim(g) : null, p = g.player; if (!s || !a || s.entered < s.zone) { this.was = ''; return; } const k = `${s.zone}.${s.plot.n}.${s.plot.got.filter(Boolean).length}.${s.plot.held}`; if (k !== this.was) { this.was = k; this.since = g.time; } if (g.time - this.since > (a.y > p.y + 1.6 ? 9 : 25) && Math.hypot(a.x - p.x, a.z - p.z) > 1.5 && (g.voxels.floor(a.x, 47, a.z) === a.y || a.y > p.y + 1.6 || g.time - this.since > 40)) { Object.assign(p, { x: a.x, y: a.y, z: a.z + 0.6, vx: 0, vy: 0, vz: 0 }); if (!g.voxels.free(p.x, p.y, p.z, 0.34, 1.7)) p.z = a.z; this.since = g.time; this.lifts++; } }
  act(g: Game): Input {
    if (g.story?.chat) { this.tap = !this.tap; const c = g.story.chat; return { ...idle(), use: this.tap && !c.picks, swap: c.picks ? c.picks.length : 0 }; } // it listens, asks nothing and says goodbye
    const q0 = g.story?.plot.step, tune = q0?.do === 'tune' && !g.story!.lighting && !g.story!.plot.showing ? q0.spots[g.story!.plot.song[g.story!.plot.at]] : null; this.climb(g);
    const i = idle(), p = g.player, t = g.time, s = g.story, goal = tune ? { ...tune, y: tune.y + 2.4 } : s ? s.goal : { x: 48.5, y: 14, z: 118.5 }, v = g.voxels; if (g.points) { const can = SKILLS.filter((q) => g.canGrow(q)); if (can.length) g.grow(can[Math.floor(g.rand() * can.length)].id); } const ey = p.y + p.eye;
    if (t > this.at) { this.at = t + 0.5; this.nav.fill(v, goal.x + (s && !s.rite && goal.x === s.isle.beacon.x + 0.5 && goal.z === s.isle.beacon.z + 0.5 ? 2 : 0), goal.y - 0.4, goal.z + (s ? 0 : 0), 20000); } if (t > this.flip) { this.flip = t + 0.6 + g.rand() * 0.9; this.side *= -1; this.wobble = (g.rand() - 0.5) * 2; }
    let best: Foe | null = null, bd = 60; for (const f of g.foes) { if (f.kind === 'gardener' && !f.open && g.foes.length > 1) continue; const d = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z); if (d < bd && v.sees(p.x, ey, p.z, f.x, f.y + f.h * 0.6, f.z)) { bd = d; best = f; } }
    if (best && s?.rite?.way === 'sparks' && toGoalOf(g) < 7 && bd > 5) best = null;
    if (best && best.id !== this.target) { this.target = best.id; this.seen = t; }
    const toGoal = Math.hypot(goal.x - p.x, goal.z - p.z), w = this.nav.way(p.x, p.y, p.z); let wx = 0, wz = 0;
    const close = !s?.rite ? 8 : s.rite.way === 'sparks' ? 0.6 : s.rite.way === 'walk' ? 4 : best ? 9 : 2; if (s?.lighting ? toGoal > close : !best || bd > 24 || (s && s.zone < s.last && toGoal > 20 && this.good)) { if (w) { wx = w.x; wz = w.z; } else if (toGoal > (s?.rite ? 0.5 : 3)) { wx = (goal.x - p.x) / toGoal; wz = (goal.z - p.z) / toGoal; } }
    if (best) { const dx = (p.x - best.x) / bd, dz = (p.z - best.z) / bd, back = bd < (best.max > 1000 ? 10 : 6) ? 0.9 : 0, k = this.good ? 0.9 : 0.55; const mx = -dz * this.side * k + dx * back, mz = dx * this.side * k + dz * back; if (v.floor(p.x + mx * 1.6, p.y + 1, p.z + mz * 1.6) > p.y - 3) { wx += mx; wz += mz; } }
    // a careful person does not walk into lava or off the edge
    const n = Math.hypot(wx, wz); if (n > 0.1) { const fx = p.x + wx / n * 1.1, fz = p.z + wz / n * 1.1, fl = v.floor(fx, p.y + 1.2, fz); if ((fl < 0 && !v.solid(Math.floor(fx), Math.floor(p.y + 1.2), Math.floor(fz))) || v.get(Math.floor(fx), fl - 1, Math.floor(fz)) === 10) { if (w && !best) { wx = w.x; wz = w.z; } else { wx = -wx * 0.5; wz = -wz * 0.5; this.side *= -1; } } }
    if (!s && !best && g.foes.length) { const q = g.foes[0]; const n = Math.max(1, Math.hypot(q.x - p.x, q.z - p.z)); if (toGoal < 14) { wx = (q.x - p.x) / n; wz = (q.z - p.z) / n; } }
    if (t - this.old.t > 7) { if (!best && (!s?.lighting || s.rite) && Math.hypot(p.x - this.old.x, p.z - this.old.z) < 3) { this.lostTill = t + 1.6; this.lostTo = g.rand() * 6.283; } this.old = { x: p.x, z: p.z, t }; } if (t < this.lostTill) { wx = Math.sin(this.lostTo); wz = Math.cos(this.lostTo); }
    let yaw = Math.hypot(wx, wz) > 0.1 ? Math.atan2(-wx, -wz) : p.yaw, pitch = 0;
    if (best) {
      const a = g.arms, gun = GUNS[a.hand], speed = (a.hand === 'ember' ? g.magic.speed : gun.speed) || 1e4, c = best.kind === 'mortar' ? heart(best) : { x: best.x, y: best.y + best.h * (this.good ? 0.72 : 0.55), z: best.z }, lead = this.good ? bd / speed : bd / speed * 0.4, miss = this.good ? 0.016 : 0.055, x = c.x + best.vx * lead - p.x, z = c.z + best.vz * lead - p.z;
      yaw = Math.atan2(-x, -z) + this.wobble * miss; pitch = Math.atan2(c.y - ey + (a.hand === 'ember' ? bd / speed * bd / speed * g.magic.gravity / 2 : 0), Math.hypot(x, z)) + this.wobble * miss * 0.6;
      const ready = t - this.seen > (this.good ? 0.25 : 0.65); if (ready) { if (a.hand === 'ember' && this.good && a.mana > g.bigCost + 5 && bd > 5 && (best.max > 150 || a.charge)) i.alt = a.charge < 0.98; else i.fire = gun.auto || Math.floor(t * (this.good ? 9 : 5)) % 2 === 0; }
      const want = a.hand === 'ember' && a.mana < 12 ? (a.owned.includes('rattle') ? 3 : 2) : a.hand !== 'ember' && a.mana > 95 && a.reload > 0 ? 1 : 0; if (want) i.swap = want; i.nova = g.foes.length > 3 || best.max > 1000;
      const danger = g.bolts.some((b) => !b.mine && Math.hypot(b.x - p.x, b.z - p.z) < 4) || (best.kind === 'nib' && best.mood === 'warn' && bd < 3); i.dash = danger && (this.good || g.rand() < 0.01); i.wall = this.good && p.hp < 40 && bd > 8;
    }
    const eye = g.foes.find((f) => f.beam); if (eye && this.good) { const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - eye.yaw, side = Math.sin(a) > 0 ? 1 : -1; const mx = dz / d * side, mz = -dx / d * side; if (v.floor(p.x + mx * 2, p.y + 1, p.z + mz * 2) > p.y - 3) { wx = mx; wz = mz; } }
    // off the lines when something is coming: to the nearest place nothing will cross
    { const soon = g.trains.filter((q) => { const l = ((q.axis === 'x' ? p.x : p.z) - q.pos) * q.dir; return l > -q.long && Math.max(0, q.at - t) + Math.max(0, l) / q.speed < (this.good ? 1.7 : 1.1); }); for (const axis of ['x', 'z'] as const) { const all = soon.filter((q) => q.axis === axis), w = axis === 'x' ? p.z : p.x, hot = (c: number) => all.some((q) => Math.abs(c - q.lane) < q.half + 0.7); if (!all.length || !hot(w)) continue; for (let o = 0.5; o < 14; o += 0.5) { const s = !hot(w + o) ? 1 : !hot(w - o) ? -1 : 0; if (!s) continue; if (axis === 'x') { wz = s; wx = 0; } else { wx = s; wz = 0; } if (o > 3 && all[0].at < t) i.dash = true; break; } } }
    let dy = yaw - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; const quick = this.good ? 0.3 : 0.13; i.yaw = -dy * quick; i.pitch = -(pitch - p.pitch) * quick;
    const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw); i.mx = wx * cs - wz * sn; i.mz = -wx * sn - wz * cs;
    const ring = g.quakes.some((q) => { const d = Math.hypot(p.x - q.x, p.z - q.z) - q.r; return d > 0 && d < (this.good ? 2.4 : 1.2); }); this.stuck = Math.hypot(wx, wz) > 0.3 && Math.hypot(p.x - this.lx, p.z - this.lz) < 0.02 ? this.stuck + 1 : 0; this.lx = p.x; this.lz = p.z; const vine = g.sweeps.some((q) => { const x = p.x - q.x, z = p.z - q.z; let o = (Math.atan2(x, z) - q.a) * Math.sign(q.turn); o -= Math.floor(o / 6.28318) * 6.28318; return Math.hypot(x, z) < q.long + 1 && o < Math.abs(q.turn) * (this.good ? 0.3 : 0.17); }); i.jump = ((ring || vine) && (this.good || g.rand() < 0.5)) || this.stuck > 8 || (!p.ground && p.vy < -1 && p.jumps > 0 && v.floor(p.x, p.y, p.z) < 0);
    this.use = s && !s.lighting && toGoal < 4 && (!best || bd > 12) ? 1 : 0; i.use = s?.plot.held ? !!best && bd < 13 : !!this.use; if (Math.floor(t * 60) % 45 === 0) i.use = false; else if (i.use && !best && s?.near && !s.near.no && (s.near.t === 'plot' || s.near.t === 'folk')) { i.mx = i.mz = 0; i.jump = false; } return i;
  }
}
