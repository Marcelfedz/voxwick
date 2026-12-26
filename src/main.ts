import * as THREE from 'three';
import '@fontsource/pixelify-sans/latin-500.css'; import '@fontsource/pixelify-sans/latin-600.css';
import './style.css';
import { Foes } from './render/foes.ts';
import { Fx } from './render/fx.ts';
import { Hands } from './render/hands.ts';
import { Picture } from './render/picture.ts';
import { hue, World } from './render/world.ts';
import { GUNS } from './sim/arms.ts';
import { DT, Game, type Event } from './sim/game.ts';
import { idle, type Input } from './sim/player.ts';
import { Hud } from './ui.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
let game = new Game(); const FOV = 82, camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 700), world = new World(game.voxels), hands = new Hands(), fx = new Fx(game.voxels), foes = new Foes(), hud = new Hud(), picture = new Picture(renderer, world.scene, camera, hands.scene, hands.camera); world.scene.add(fx.group, foes.group); camera.rotation.order = 'YXZ';
const size = () => { camera.aspect = hands.camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); hands.camera.updateProjectionMatrix(); picture.size(); }; addEventListener('resize', size); size();

// ---- keys and mouse; a press between two steps must not be lost
const keys = new Set<string>(), taps = new Set<string>(); let yaw = 0, pitch = 0, swap = 0, last = 0, left = 0, time = 0, manual = false, tilt = 0, punch = 0, fov = FOV;
addEventListener('keydown', (e) => { if (e.repeat) return; keys.add(e.code); taps.add(e.code); if (/^Digit[1-4]$/.test(e.code)) swap = +e.code[5]; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
canvas.addEventListener('mousedown', (e) => { if (!document.pointerLockElement) { void canvas.requestPointerLock(); return; } keys.add('m' + e.button); taps.add('m' + e.button); }); addEventListener('mouseup', (e) => keys.delete('m' + e.button)); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { swap = e.deltaY > 0 ? 10 : -10; }, { passive: true });
addEventListener('mousemove', (e) => { if (!document.pointerLockElement) return; const k = 0.0021 * fov / FOV; yaw += e.movementX * k; pitch += e.movementY * k; });
const read = (): Input => { const k = (c: string) => keys.has(c) || taps.has(c), n = (c: string) => k(c) ? 1 : 0, i = { mx: n('KeyD') - n('KeyA'), mz: n('KeyW') - n('KeyS'), yaw, pitch, jump: k('Space'), slide: k('ShiftLeft') || k('KeyC'), dash: k('KeyE'), fire: k('m0'), alt: k('m2'), reload: k('KeyR'), use: k('KeyG'), wall: k('KeyF'), nova: k('KeyQ'), swap }; yaw = pitch = swap = 0; taps.clear(); return i; };

const v3 = (o: { x: number; y: number; z: number }) => new THREE.Vector3(o.x, o.y, o.z);
function show(e: Event) {
  const p = game.player;
  switch (e.t) {
    case 'fire': { hands.shot(e.hand); const tip = hands.tip(camera), g = GUNS[e.hand]; punch += g.kick * 0.008; if (e.hand !== 'longlight') { const b = game.bolts.at(-1); if (b) fx.leaves(b, tip); } fx.spark(tip.x, tip.y, tip.z, g.colour, 0, 3); fx.light(tip.x, tip.y, tip.z, g.colour, 7, 0.07); break; }
    case 'fireball': { hands.fireball(); const b = game.bolts.at(-1); if (b) fx.leaves(b, hands.tip(camera, true)); punch += 0.03; break; }
    case 'beam': fx.beam(hands.tip(camera), new THREE.Vector3(e.tx, e.ty, e.tz), GUNS.longlight.colour); break;
    case 'spark': fx.spark(e.x, e.y, e.z, e.colour, e.kind); break;
    case 'boom': fx.boom(e.x, e.y, e.z, e.r, e.colour); break;
    case 'broke': fx.broke(e.blocks, e.x, e.y, e.z); break;
    case 'hit': hud.hit(v3(e), e.dmg, e.head, false); fx.spark(e.x, e.y, e.z, e.head ? 0xffd23d : 0xffffff, 0, 5); break;
    case 'kill': hud.hit(v3(e.foe), 0, e.head, true); fx.shatter(e.foe.x, e.foe.y, e.foe.z, e.foe.r, e.foe.h, e.foe.kind === 'mortar'); fx.light(e.foe.x, e.foe.y + 1, e.foe.z, 0xffd9a0, 12, 0.25); break;
    case 'spawn': fx.ring(e.foe.x, e.foe.y + 0.1, e.foe.z, e.foe.r * 3.5, 0xff3b5c, 0.8); break;
    case 'shoot': foes.get(e.foe.id)?.kicked(); break;
    case 'bite': fx.spark(e.foe.x, e.foe.y + 0.5, e.foe.z, 0xff3b5c); break;
    case 'quake': fx.boom(e.x, e.y + 0.3, e.z, Math.min(3, e.r / 5), 0xffa04a); fx.shake = Math.max(fx.shake, e.r > 10 ? 1 : 0.5); break;
    case 'hurt': hud.hurt(e.x, e.z); fx.shake = Math.max(fx.shake, Math.min(0.6, e.dmg / 40)); break;
    case 'land': hands.landed(e.power ?? 0); break;
    case 'double': fx.ring(p.x, p.y, p.z, 1.1, 0xffd9a0, 0.3); break;
    case 'pad': fx.ring(p.x, p.y + 0.1, p.z, 2.2, 0x7dffb0, 0.5); break;
    case 'nova': fx.ring(p.x, p.y + 0.6, p.z, 17, 0xffd23d, 0.8); fx.ring(p.x, p.y + 1.4, p.z, 15, 0xff6ad5, 0.6); fx.nova(p.x, p.y + 1, p.z); break;
    case 'wall': fx.ring(e.x, e.y + 0.2, e.z, 3, 0xffb347, 0.4); break;
  }
}
function step(i: Input) { game.step(i); const now = game.events; game.events = []; for (const e of now) show(e); }
function draw(dt: number, dyaw = 0, dpitch = 0, paint = true) {
  time += dt; const p = game.player, a = game.arms; world.refresh(); punch *= Math.max(0, 1 - dt * 9); tilt += ((p.slide ? 0.05 : 0) - tilt) * Math.min(1, dt * 9); const s = fx.shake * fx.shake * 0.09;
  camera.position.set(p.x, p.y + p.eye, p.z); camera.rotation.set(p.pitch + punch + Math.sin(time * 61) * s, p.yaw + Math.sin(time * 53) * s, tilt + Math.sin(time * 47) * s); fov += (FOV / (1 + (GUNS[a.hand].zoom - 1) * a.aim) + (p.dash > 0 ? 12 : p.slide ? 6 : 0) - fov) * Math.min(1, dt * 16); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  world.update(camera, time, hue.sky.value); hands.update(dt, p, a, time, dyaw, dpitch); foes.update(game.foes, game.quakes, game.time, dt, p); fx.update(dt, game.bolts, game.time, camera.position); hud.update(game, camera, dt); if (paint) picture.draw();
}
world.refresh(999);
renderer.setAnimationLoop((now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (manual) return; picture.pace(dt); left += dt; const y = yaw, x = pitch; while (left >= DT) { step(read()); left -= DT; } draw(dt, y, x); });

Object.assign(window, { __vox: {
  game: () => game, place: (x: number, y: number, z: number, yaw = 0, pitch = 0) => { manual = true; Object.assign(game.player, { x, y, z, yaw, pitch, vx: 0, vy: 0, vz: 0 }); draw(0.016); draw(0.016); }, manual: (m: boolean) => { manual = m; },
  run: (n: number, i: Partial<Input> = {}) => { manual = true; for (let k = 0; k < n; k++) { step({ ...idle(), ...i, swap: k ? 0 : i.swap ?? 0 }); draw(DT, 0, 0, k === n - 1); } }, colour: (r: number, k: number) => { hue.waves.value[0].set(48, 100, r, 0); hue.sky.value = k; }, parts: { picture, world, renderer, hands, fx }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scale: picture.scale, bolts: game.bolts.length }),
} });
