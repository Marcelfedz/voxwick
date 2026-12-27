import * as THREE from 'three';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './style.css';
import { Sound } from './audio.ts';
import { Foes } from './render/foes.ts';
import { Fx } from './render/fx.ts';
import { Props } from './render/props.ts';
import { Hands } from './render/hands.ts';
import { Picture } from './render/picture.ts';
import { hue, World } from './render/world.ts';
import { GUNS } from './sim/arms.ts';
import { DT, Game, type Event } from './sim/game.ts';
import { idle, type Input } from './sim/player.ts';
import { best, clock, keep, Menu, settings } from './menu.ts';
import { PRISMS } from './sim/sunbreak.ts';
import { Hud } from './ui.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
let game = new Game('story'), FOV = settings.fov; const camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 700), world = new World(game.voxels), hands = new Hands(), fx = new Fx(game.voxels), foes = new Foes(), props = new Props(), sound = new Sound(), hud = new Hud(), picture = new Picture(renderer, world.scene, camera, hands.scene, hands.camera); world.scene.add(fx.group, foes.group, props.group); camera.rotation.order = 'YXZ';
const size = () => { camera.aspect = hands.camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); hands.camera.updateProjectionMatrix(); picture.size(); }; addEventListener('resize', size); size();

// ---- keys and mouse; a press between two steps must not be lost
const keys = new Set<string>(), taps = new Set<string>(); let bot: import('./sim/bot.ts').Bot | null = null, yaw = 0, pitch = 0, swap = 0, last = 0, left = 0, time = 0, manual = false, tilt = 0, punch = 0, fov = FOV;
addEventListener('keydown', (e) => { if (e.repeat) return; keys.add(e.code); taps.add(e.code); if (/^Digit[1-4]$/.test(e.code)) swap = +e.code[5]; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
canvas.addEventListener('mousedown', (e) => { if (!document.pointerLockElement) { if (menu.screen === 'play') void lock(); return; } keys.add('m' + e.button); taps.add('m' + e.button); }); addEventListener('mouseup', (e) => keys.delete('m' + e.button)); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { swap = e.deltaY > 0 ? 10 : -10; }, { passive: true });
addEventListener('mousemove', (e) => { if (!document.pointerLockElement) return; const k = 0.0021 * settings.sense * fov / FOV; yaw += e.movementX * k; pitch += e.movementY * k; });
const read = (): Input => { const k = (c: string) => keys.has(c) || taps.has(c), n = (c: string) => k(c) ? 1 : 0, i = { mx: n('KeyD') - n('KeyA'), mz: n('KeyW') - n('KeyS'), yaw, pitch, jump: k('Space'), slide: k('ShiftLeft') || k('KeyC'), dash: k('KeyE'), fire: k('m0'), alt: k('m2'), reload: k('KeyR'), use: k('KeyG'), wall: k('KeyF'), nova: k('KeyQ'), swap }; yaw = pitch = swap = 0; taps.clear(); return i; };

const v3 = (o: { x: number; y: number; z: number }) => new THREE.Vector3(o.x, o.y, o.z), lock = async () => { try { await canvas.requestPointerLock(); } catch { /* the browser asks for a short wait after Escape; the next click gets it */ } };

// ---- screens
const menu = new Menu((what) => { if (what === 'story' || what === 'survival') start(what); if (what === 'resume') { menu.open('play'); hud.show(true); void lock(); } if (what === 'again') { game.story!.again(game); hud.says('', ''); menu.open('play'); hud.show(true); void lock(); } if (what === 'title') title(); if (what === 'settings') { FOV = settings.fov; sound.volume(settings.volume); } });
addEventListener('pointerdown', () => sound.wake(settings.volume)); document.addEventListener('visibilitychange', () => sound.quiet(document.hidden));
function fresh(mode: 'story' | 'survival' = 'story') { game = new Game(mode); bot = null; world.use(game.voxels); world.refresh(999); fx.voxels = game.voxels; props.reset(); hud.says('', ''); keys.clear(); taps.clear(); }
function start(mode: 'story' | 'survival' = 'story') { fresh(mode); menu.open('play'); hud.show(true); if (mode === 'story') hud.banner('World 1: Sunbreak', 'Light the four beacons', 4); else { props.all(); hud.banner('Last light', 'Hold the market as long as you can', 3); } void lock(); }
function title() { document.exitPointerLock(); fresh(); props.all(); hud.show(false); menu.open('title', `<button class="quiet" data-go="survival">Survival</button>${best.wave ? `<p class="best">Best: wave ${best.wave}, ${best.score} points</p>` : ''}`); }
let downAt = 0, endAt = 0;
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && menu.screen === 'play' && !manual) { menu.open('pause'); keys.clear(); } });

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
    case 'line': hud.says(e.line.who, e.line.text); if (e.line.who === 'Bit') props.speaks(e.line.text.length * 0.045); break;
    case 'hush': hud.says('', ''); break;
    case 'enter': hud.banner(e.name); break;
    case 'plank': fx.spark(e.x + 0.5, e.y + 1, e.z + 0.5, 0xffd98a, 0, 4); break;
    case 'kindle': fx.ring(p.x, p.y + 0.2, p.z, 13, 0xffb347, 0.9); hud.banner('Hold the light', 'Stay inside the ring', 3); break;
    case 'lit': props.spread(e.n); fx.nova(e.x, e.y + 3, e.z); fx.ring(e.x, e.y + 0.5, e.z, 26, 0xffd98a, 1.2); hud.banner('Beacon lit', `${e.n + 1} of 4`, 3.5); break;
    case 'learn': hud.banner(`New shape: ${GUNS[e.hand].name}`, GUNS[e.hand].about, 5); break;
    case 'prism': fx.boom(p.x, p.y + 1, p.z, 1, 0xb673ff); hud.banner(`Prism ${e.n} of ${PRISMS.length}`, '', 2.5); break;
    case 'heart': if (e.taken) fx.spark(p.x, p.y + 0.8, p.z, 0xff4a6a, 0, 8); break;
    case 'down': downAt = time; if (game.survival) { const q = game.survival; best.wave = Math.max(best.wave, q.wave); best.score = Math.max(best.score, q.score); keep(); } break;
    case 'took': hud.banner(e.perk.name, e.perk.about, 2.4); fx.ring(p.x, p.y + 0.2, p.z, 3, 0xffd98a, 0.5); break;
    case 'wave': hud.banner(`Wave ${e.n}`, '', 2.6); break;
    case 'cleared': hud.banner('The market holds', 'It mends itself while you breathe', 3); break;
    case 'won': endAt = time; { const t = game.story!.seconds; if (!best.story || t < best.story) best.story = t; keep(); } break;
  }
}
function step(i: Input) { game.step(i); const now = game.events; game.events = []; for (const e of now) { show(e); sound.hear(e, game); } }
function draw(dt: number, dyaw = 0, dpitch = 0, paint = true) {
  time += dt; const p = game.player, a = game.arms, off = menu.screen === 'title'; world.refresh(); punch *= Math.max(0, 1 - dt * 9); tilt += ((p.slide ? 0.05 : 0) - tilt) * Math.min(1, dt * 9); const s = settings.shake ? fx.shake * fx.shake * 0.09 : 0, fallen = game.down ? Math.min(1, (time - downAt) * 2.2) : 0, gun = GUNS[a.hand];
  if (off) { const t = time * 0.05 + 2.2; camera.position.set(48 + Math.sin(t) * 47, 33 + Math.sin(time * 0.11) * 4, 122 + Math.cos(t) * 40); camera.lookAt(48, 13, 116); }
  else { camera.position.set(p.x, p.y + p.eye - fallen * 1.1, p.z); camera.rotation.set(p.pitch + punch + Math.sin(time * 61) * s, p.yaw + Math.sin(time * 53) * s, tilt + fallen * 0.7 + Math.sin(time * 47) * s); }
  fov += ((off ? 55 : FOV / (1 + (gun.zoom - 1) * a.aim) + (p.dash > 0 ? 12 : p.slide ? 6 : 0)) - fov) * Math.min(1, dt * 16); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); hands.scene.visible = !off && !game.down;
  props.update(game, camera, time, dt, off); world.update(camera, time, hue.sky.value); hands.update(dt, p, a, time, dyaw, dpitch); foes.update(game.foes, game.quakes, game.time, dt, p); fx.update(dt, game.bolts, game.time, camera.position); if (!off) hud.update(game, camera, dt); if (paint && !manual) sound.play(game, off ? 0.7 : props.colourAt(p.x, p.z), dt, off); if (paint) picture.draw();
}
function watch() {
  if (menu.screen !== 'play') return;
  if (game.down && time - downAt > 1.5) { document.exitPointerLock(); hud.show(false); const q = game.survival; if (q) menu.open('down', `<h2>The market fell at wave ${q.wave}</h2><dl class="score"><dt>Points</dt><dd>${q.score}</dd><dt>Best</dt><dd>${best.score}</dd><dt>Hush sent home</dt><dd>${game.kills}</dd><dt>Time</dt><dd>${clock(q.seconds)}</dd></dl><div class="acts"><button data-go="survival">Try again</button><button class="quiet" data-go="title">Leave to title</button></div>`); else menu.open('down', `<h2>The light went out</h2><p>${game.story!.boss ? `Mortar has ${Math.round(game.story!.left * 100)}% of the Hush left in him.` : 'The last beacon still remembers you.'}</p><div class="acts"><button data-go="again">Get up</button><button class="quiet" data-go="title">Leave to title</button></div>`); }
  if (game.story?.won && time - endAt > 11) { const s = game.story; document.exitPointerLock(); hud.show(false); menu.open('end', `<h2>Sunbreak is awake</h2><p>World 1 of 6. Next comes Glasswater, a frozen sea with ships in the ice.</p><dl class="score"><dt>Time</dt><dd>${clock(s.seconds)}</dd><dt>Falls</dt><dd>${s.falls}</dd><dt>Hush sent home</dt><dd>${game.kills}</dd><dt>Prisms</dt><dd>${s.prisms.size} of ${PRISMS.length}</dd></dl><div class="acts"><button data-go="story">Play again</button><button class="quiet" data-go="title">Leave to title</button></div>`); }
}
title();
renderer.setAnimationLoop((now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (manual) return; picture.pace(dt); const y = yaw, x = pitch; if (menu.screen === 'play') { left += dt; while (left >= DT) { step(read()); left -= DT; } watch(); } else { left = 0; yaw = pitch = 0; taps.clear(); if (menu.screen === 'pause') { picture.draw(); return; } } draw(dt, y, x); });

Object.assign(window, { __vox: {
  game: () => game, place: (x: number, y: number, z: number, yaw = 0, pitch = 0) => { manual = true; if (menu.screen !== 'play') { fresh(); menu.open('play'); hud.show(true); } Object.assign(game.player, { x, y, z, yaw, pitch, vx: 0, vy: 0, vz: 0 }); draw(0.016); draw(0.016); }, manual: (m: boolean) => { manual = m; }, menu, start, title,
  run: (n: number, i: Partial<Input> = {}) => { manual = true; for (let k = 0; k < n; k++) { step({ ...idle(), ...i, swap: k ? 0 : i.swap ?? 0 }); draw(DT, 0, 0, k === n - 1); } }, colour: () => props.all(), level: () => sound.level(), parts: { picture, world, renderer, hands, fx, props }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scale: picture.scale, bolts: game.bolts.length }),
  /** The bot plays n steps without drawing. */ bot: async (n: number, good = true) => { const { Bot } = await import('./sim/bot.ts'); manual = true; bot ??= new Bot(good); for (let k = 0; k < n && !game.down; k++) { step(bot.act(game)); if (k % 2) draw(DT * 2, 0, 0, k >= n - 2); } },
} });
