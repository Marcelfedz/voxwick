/** How Wick moves: run, double jump, slide and dash. Speed you earn is speed you keep in the air. */
import { ICE, KINDS, PAD } from './blocks.ts';
import type { Pad, Spot } from './realm.ts';
import type { Body, Voxels } from './voxels.ts';
export interface Input { mx: number; mz: number; yaw: number; pitch: number; jump: boolean; slide: boolean; dash: boolean; fire: boolean; alt: boolean; reload: boolean; use: boolean; wall: boolean; nova: boolean; /** 1 to 4 picks that weapon, 10 and -10 the next and the previous. */ swap: number }
export const idle = (): Input => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, slide: false, dash: false, fire: false, alt: false, reload: false, use: false, wall: false, nova: false, swap: 0 });
export const RUN = 7.6, JUMP = 8.6, GRAVITY = 22, EYE = 1.58, LOW = 0.85, TALL = 1.75, DASH = 2.4;
export interface Player extends Body { yaw: number; pitch: number; hp: number; max: number; jumps: number; extra: number; coyote: number; want: number; held: boolean; slide: number; slideWait: number; dash: number; dashWait: number; dx: number; dz: number; stride: number; /** Eye height, eased. */ eye: number; speed: number; safe: { x: number; y: number; z: number }; hurtAt: number; launched: number; /** Taught by treasure. */ glide: boolean; gliding: boolean; quick: number; skates: boolean; /** How much higher the first jump goes, 1 is as usual. */ spring: number; /** Both hands are busy: slower, and no dash. */ heavy: boolean }
export const newPlayer = (s: Spot & { yaw?: number } = { x: 48.5, y: 14, z: 179.5 }): Player => ({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, r: 0.34, h: TALL, ground: true, yaw: s.yaw ?? 0, pitch: 0, hp: 100, max: 100, jumps: 0, extra: 1, coyote: 0, want: 0, held: false, slide: 0, slideWait: 0, dash: 0, dashWait: 0, dx: 0, dz: 0, stride: 0, eye: EYE, speed: 1, safe: { x: s.x, y: s.y, z: s.z }, hurtAt: -99, launched: 0, glide: false, gliding: false, quick: 1, skates: false, spring: 1, heavy: false });
export type Moved = { t: 'step' | 'jump' | 'double' | 'land' | 'slide' | 'dash' | 'pad' | 'fell' | 'burn'; power?: number };

export function walk(p: Player, i: Input, v: Voxels, dt: number, say: (m: Moved) => void, pads: Pad[] = [], low = -8) {
  p.yaw -= i.yaw; p.pitch = Math.max(-1.52, Math.min(1.52, p.pitch - i.pitch));
  const n = Math.max(1, Math.hypot(i.mx, i.mz)), s = Math.sin(p.yaw), c = Math.cos(p.yaw), wx = (i.mx * c - i.mz * s) / n, wz = (-i.mx * s - i.mz * c) / n, wants = Math.hypot(wx, wz) > 0.1, top = RUN * p.speed * (p.heavy ? 0.74 : 1);
  const ice = p.ground && v.under(p) === ICE; p.dashWait = Math.max(0, p.dashWait - dt * p.quick); p.slideWait = Math.max(0, p.slideWait - dt); p.coyote = p.ground ? 0.1 : p.coyote - dt; p.launched = Math.max(0, p.launched - dt);
  p.want = i.jump && !p.held ? 0.12 : p.want - dt; p.held = i.jump;

  if (i.dash && !p.dashWait) { p.dash = 0.15; p.dashWait = DASH; p.slide = 0; [p.dx, p.dz] = wants ? [wx, wz] : [-s, -c]; say({ t: 'dash' }); }
  if (p.dash > 0) { p.dash -= dt; const q = p.dash > 0 ? 25 : top * 1.25; p.vx = p.dx * q; p.vz = p.dz * q; p.vy = 0; }
  else {
    const sp = Math.hypot(p.vx, p.vz);
    if (i.slide && p.ground && !p.slide && !p.slideWait && sp > top * 0.6) { p.slide = p.skates ? 1.15 : 0.75; const q = Math.min(Math.max(sp, top) * (p.skates ? 1.6 : 1.4), p.skates ? 16 : 13.5) / sp; p.vx *= q; p.vz *= q; say({ t: 'slide' }); }
    if (p.slide) { p.slide = Math.max(0, p.slide - dt); if (!i.slide) p.slide = 0; const q = Math.max(0, 1 - 0.75 * dt); p.vx = p.vx * q + wx * 5 * dt; p.vz = p.vz * q + wz * 5 * dt; if (!p.slide) p.slideWait = 0.35; }
    else if (p.ground) { // friction, then speed up towards where the keys point
      const q = sp > 0.01 ? Math.max(0, sp - Math.max(sp, 3) * (ice ? 1.6 : 9) * dt) / sp : 0; p.vx *= q; p.vz *= q; push(p, wx, wz, ice ? top * 1.12 : top, (ice ? 4 : 13) * top * dt);
    } else push(p, wx, wz, Math.max(top * 0.9, p.launched ? 0 : 3), (p.launched ? 8 : 26) * dt);
  }
  if (p.want > 0 && (p.coyote > 0 || p.jumps > 0) && p.dash <= 0) {
    const first = p.coyote > 0; if (!first) p.jumps--; else p.jumps = p.extra;
    p.vy = first ? JUMP * p.spring : JUMP * 0.94; p.ground = false; p.want = 0; p.coyote = 0; p.launched = 0; if (p.slide) { p.slide = 0; p.slideWait = 0.2; } say({ t: first ? 'jump' : 'double' });
    if (!first && wants) { const q = Math.max(Math.hypot(p.vx, p.vz), top * 0.9); p.vx = p.vx * 0.35 + wx * q * 0.65; p.vz = p.vz * 0.35 + wz * q * 0.65; } // a second jump may turn
  }
  const tall = p.slide || !v.free(p.x, p.y, p.z, p.r, TALL) ? 1 : TALL; p.h = tall;
  p.gliding = p.glide && i.jump && !p.ground && p.vy < -2.4 && p.dash <= 0; if (p.gliding) p.vy = Math.max(p.vy, -2.4);
  const { landed, stepped } = v.move(p, dt, p.dash > 0 || p.gliding ? 0 : GRAVITY);
  if (p.ground) p.jumps = p.extra;
  if (landed > 3) say({ t: 'land', power: Math.min(1, landed / 18) });
  p.eye -= stepped; p.eye += ((p.slide || tall < TALL ? LOW : EYE) - p.eye) * Math.min(1, dt * 14);
  const sp = Math.hypot(p.vx, p.vz);
  if (p.ground && !p.slide) { p.stride += sp * dt; if (p.stride > 2.5) { p.stride = 0; say({ t: 'step' }); } }

  const on = p.ground ? v.under(p) : 0;
  if (on === PAD) { const pad = pads.find((q) => Math.abs(q.x + 0.5 - p.x) < 2 && Math.abs(q.z + 0.5 - p.z) < 2 && Math.abs(q.y - p.y) < 1); if (pad) { p.vx = pad.vx; p.vy = pad.vy; p.vz = pad.vz; p.ground = false; p.coyote = 0; p.slide = 0; p.jumps = p.extra; p.launched = 1.2; say({ t: 'pad' }); } }
  if (KINDS[on].hurts) { p.vy = 9; p.ground = false; p.coyote = 0; say({ t: 'burn' }); }
  else if (p.ground && on !== PAD && v.free(p.x, p.y, p.z, 0.8, TALL) && [[-1, 0], [1, 0], [0, -1], [0, 1]].every(([a, b]) => v.solid(Math.floor(p.x + a), Math.floor(p.y - 0.5), Math.floor(p.z + b)))) p.safe = { x: p.x, y: p.y, z: p.z };
  if (p.y < low) { Object.assign(p, p.safe, { vx: 0, vy: 0, vz: 0, dash: 0, launched: 0 }); say({ t: 'fell' }); }
}
function push(p: Player, wx: number, wz: number, top: number, most: number) { const add = top - (p.vx * wx + p.vz * wz); if (add <= 0) return; const q = Math.min(add, most); p.vx += wx * q; p.vz += wz * q; }
