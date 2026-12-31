import * as THREE from 'three';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './style.css';
import { Sound } from './audio.ts';
import { loadCast } from './render/cast.ts';
import { Foes } from './render/foes.ts';
import { Flora } from './render/flora.ts';
import { Fx } from './render/fx.ts';
import { Scenery } from './render/scenery.ts';
import { shoot } from './render/film.ts';
import { Rails } from './render/rails.ts';
import { Props } from './render/props.ts';
import { Hands } from './render/hands.ts';
import { Picture } from './render/picture.ts';
import { hue, World } from './render/world.ts';
import { GUNS, ORDER } from './sim/arms.ts';
import { DT, Game, type Event } from './sim/game.ts';
import { idle, type Input } from './sim/player.ts';
import { clock, Menu } from './menu.ts';
import { best, journey, keep, settings, wipe } from './save.ts';
import { BOSSES } from './sim/game.ts';
import { SORTS, type Kind } from './sim/foe.ts';
import { AHEAD, realm, REALMS } from './sim/realms.ts';
import { SPELLS } from './sim/spells.ts';
import type { Tool } from './sim/forge.ts';
import type { Past } from './sim/story.ts';
import { Feats } from './feats.ts';
import { hat } from './sim/relics.ts';
import { TONES } from './sim/plot.ts';
import { SAYS } from './sim/trials.ts';
import { missing, speak, type Lang } from './lang.ts';
import { Hud } from './ui.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
let game = new Game('story'), FOV = settings.fov; const camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 700), world = new World(game.voxels), hands = new Hands(), fx = new Fx(game.voxels), flora = new Flora(), scenery = new Scenery(), foes = new Foes(), rails = new Rails(), props = new Props(), sound = new Sound(), hud = new Hud(), picture = new Picture(renderer, world.scene, camera, hands.scene, hands.camera); flora.use(game.voxels); scenery.use(game.voxels, game.realm); world.scene.add(flora.group, scenery.group, fx.group, foes.group, rails.group, props.group); camera.rotation.order = 'YXZ';
const size = () => { camera.aspect = hands.camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); hands.camera.updateProjectionMatrix(); picture.size(); }; addEventListener('resize', size); size();

// ---- keys and mouse; a press between two steps must not be lost
const keys = new Set<string>(), taps = new Set<string>(); let bot: import('./sim/bot.ts').Bot | null = null, yaw = 0, pitch = 0, swap = 0, last = 0, left = 0, time = 0, manual = false, tilt = 0, punch = 0, fov = FOV;
addEventListener('keydown', (e) => { if (e.repeat) return; keys.add(e.code); taps.add(e.code); if (/^Digit[1-5]$/.test(e.code)) swap = +e.code[5]; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); const board = menu.screen === 'forge' || menu.screen === 'skills'; if (menu.screen === 'pause' && e.code === 'Escape' && performance.now() - pausedAt > 300) menu.press('resume'); if (board && (e.code === 'Escape' || (e.code === 'Tab' && menu.screen === 'skills'))) document.querySelector<HTMLElement>('#menu > header button')?.click(); else if (e.code === 'Tab' && menu.screen === 'play' && !game.down && !manual) ways(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
canvas.addEventListener('mousedown', (e) => { if (!document.pointerLockElement) { if (menu.screen === 'play') void lock(); return; } keys.add('m' + e.button); taps.add('m' + e.button); }); addEventListener('mouseup', (e) => keys.delete('m' + e.button)); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { swap = e.deltaY > 0 ? 10 : -10; }, { passive: true });
addEventListener('mousemove', (e) => { if (!document.pointerLockElement) return; const k = 0.0021 * settings.sense * fov / FOV; yaw += e.movementX * k; pitch += e.movementY * k; });
const read = (): Input => { const k = (c: string) => keys.has(c) || taps.has(c), n = (c: string) => k(c) ? 1 : 0, i = { mx: n('KeyD') - n('KeyA'), mz: n('KeyW') - n('KeyS'), yaw, pitch, jump: k('Space'), slide: k('ShiftLeft') || k('KeyC'), dash: k('KeyE'), fire: k('m0'), alt: k('m2'), reload: k('KeyR'), use: k('KeyG'), wall: k('KeyF'), nova: k('KeyQ'), swap }; yaw = pitch = swap = 0; taps.clear(); return i; };

const v3 = (o: { x: number; y: number; z: number }) => new THREE.Vector3(o.x, o.y, o.z), lock = async () => { try { await canvas.requestPointerLock(); } catch { /* the browser asks for a short wait after Escape; the next click gets it */ } };

// ---- screens
const menu = new Menu((what) => {
  const [verb, id] = what.split(':'), back = () => { menu.play(); hud.show(true); void lock(); };
  if (verb === 'play') start('story', id); if (verb === 'survival') start('survival'); if (verb === 'intro') { look(id); menu.intro(realm(id)); } if (verb === 'worlds') { look(journey.at); menu.worlds(); } if (verb === 'title') title(); if (verb === 'lang' || verb === 'tongue') { settings.lang = id as Lang; keep(); speak(settings.lang); hud.words(); if (verb === 'lang') title(); else menu.pause(game, 'settings'); } if (verb === 'leave') { save(); title(); }
  if (verb === 'resume') back(); if (verb === 'page') menu.pause(game, id as 'now'); if (verb === 'tab') ways(); if (verb === 'feats') { look(journey.at); menu.feats(); } if (verb === 'hat') { game.hat = game.hat === id ? '' : id; stow(); menu.pause(game, 'treasure'); } if (verb === 'bench') { look(journey.at); menu.forge(game, 'worlds'); } if (verb === 'ways') { look(journey.at); menu.skills(game, 'worlds'); }
  if (verb === 'skills' || verb === 'reskill') { const n = game.events.length, did = verb === 'reskill' ? (game.forget(), true) : game.grow(id); for (const e of game.events.splice(n)) sound.hear(e, game); if (did) stow(); menu.skills(game, playing() ? 'resume' : 'worlds'); }
  if (verb === 'forge') { const n = game.events.length; if (game.forge(id as Tool)) { const now = game.events.splice(n); for (const e of now) sound.hear(e, game); stow(); } menu.forge(game, playing() ? 'resume' : 'worlds'); } if (verb === 'again') { game.story!.again(game); hud.says('', ''); back(); } if (verb === 'wipe') menu.sure(); if (verb === 'forget') { wipe(); title(); } if (verb === 'settings') { FOV = settings.fov; sound.volume(settings.volume); }
});
/** Whether there is a game behind the board, or only the map of worlds. */ const playing = () => real || !!game.survival;
/** Keeps what was bought or learnt. */ function stow() { if (real) save(); else if (!game.survival) { journey.hero = game.hero(); keep(); } }
function ways() { menu.skills(game, 'resume'); hud.show(false); keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
/** Remembers the journey: at every beacon, treasure, waking and way out. */
function save() { const s = game.story; if (!s || !real) return; journey.hero = game.hero(); journey.pasts[game.realm.id] = s.keep(); journey.at = s.won && game.realm.next && REALMS.some((r) => r.id === game.realm.next) ? game.realm.next : game.realm.id; keep(); }
addEventListener('pointerdown', () => sound.wake(settings.volume)); document.addEventListener('visibilitychange', () => sound.quiet(document.hidden));
/** Whether this game is a person's, to be saved, or only scenery. */ let real = false;
function fresh(mode: 'story' | 'survival' = 'story', id = 'sunbreak', past?: Past) { const was = game.realm; game = new Game(mode, id, mode === 'story' ? journey.hero ?? undefined : undefined, past); bot = null; real = false; world.use(game.voxels); flora.use(game.voxels); scenery.use(game.voxels, game.realm); if (game.realm !== was) { world.dress(id); props.dress(game.realm); } world.refresh(999); fx.voxels = game.voxels; props.reset(); hud.says('', ''); keys.clear(); taps.clear(); }
function start(mode: 'story' | 'survival' = 'story', id = 'sunbreak') {
  fresh(mode, id, journey.pasts[id]); menu.play(); hud.show(true); const r = game.realm; if (mode === 'story') { real = !manual; props.resume(game.story!.zone); hud.banner(`World ${r.number}: ${r.name}`, game.story!.zone ? 'The beacon kept your place' : r.purpose, 5); save(); } else { props.all(); hud.banner('Last light', 'Hold the market as long as you can', 3); } void lock();
}
function look(id: string) { if (game.realm.id !== id || real || game.survival) { fresh('story', id); } props.all(); hud.show(false); }
function title() { document.exitPointerLock(); fresh('story', journey.at); props.all(); hud.show(false); if (settings.lang) menu.title(); else menu.language(); }
const feats = new Feats((f) => { hud.toast(f.name, f.about); sound.feat(); }); let downAt = 0, endAt = 0;
let pausedAt = 0; document.addEventListener('pointerlockchange', () => { pausedAt = performance.now(); if (!document.pointerLockElement && menu.screen === 'play' && !manual) { menu.pause(game); hud.show(false); save(); keys.clear(); } });

/** What a guardian learns half way through, said on the screen. */
const SECOND: Partial<Record<Kind, [string, string]>> = { mortar: ['Mortar curls up', 'He rolls three times. Step aside, then hit him while he is dizzy'], tidewright: ['The lake stands up', 'Every wave has a gap. Run for it'], gardener: ['The Gardener flowers', 'Its seeds come in spirals. Walk between them'], conductor: ['The clock starts', 'Jump over its hands. The trains now come both ways'] };
function show(e: Event) {
  const p = game.player;
  switch (e.t) {
    case 'film': { const k = e.foe.kind; if (e.kind === 'enter') hud.film(SORTS[k].name === 'Tidewright' ? 'The Tidewright' : SORTS[k].name, SORTS[k].about); else hud.film(...(SECOND[k] ?? [SORTS[k].name, ''])); if (e.kind === 'turn') { fx.nova(e.foe.x, e.foe.y + e.foe.h / 2, e.foe.z); fx.ring(e.foe.x, e.foe.y + 0.3, e.foe.z, 16, 0xff3b5c, 1); } break; }
    case 'well': fx.ring(e.x, e.y, e.z, 7, 0xc06bff, 0.5); fx.light(e.x, e.y, e.z, 0xc06bff, 20, 0.6); break;
    case 'cut': hud.cut(); yaw = pitch = 0; break;
    case 'fire': { hands.shot(e.hand); const tip = hands.tip(camera), g = GUNS[e.hand]; punch += g.kick * 0.008; const tone = e.hand === 'ember' ? game.magic.colour : g.colour; if (e.hand !== 'longlight') { const b = game.bolts.at(-1); if (b) fx.leaves(b, tip); } fx.spark(tip.x, tip.y, tip.z, tone, 0, 3); fx.light(tip.x, tip.y, tip.z, tone, 7, 0.07); break; }
    case 'fireball': { hands.fireball(); const b = game.bolts.at(-1); if (b?.big) fx.leaves(b, hands.tip(camera, true)); punch += 0.03; break; }
    case 'beam': fx.beam(hands.tip(camera), new THREE.Vector3(e.tx, e.ty, e.tz), GUNS.longlight.colour); break;
    case 'spark': fx.spark(e.x, e.y, e.z, e.colour, e.kind); break;
    case 'boom': fx.boom(e.x, e.y, e.z, e.r, e.colour); break;
    case 'broke': fx.broke(e.blocks, e.x, e.y, e.z); break;
    case 'hit': hud.hit(v3(e), e.dmg, e.head, false, e.foe.id); fx.spark(e.x, e.y, e.z, e.head ? 0xffd23d : 0xffffff, 0, 5); break;
    case 'kill': hud.hit(v3(e.foe), 0, e.head, true); fx.shatter(e.foe.x, e.foe.y, e.foe.z, e.foe.r, e.foe.h, BOSSES.has(e.foe.kind)); fx.light(e.foe.x, e.foe.y + 1, e.foe.z, 0xffd9a0, 12, 0.25); break;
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
    case 'line': hud.says(e.line.who, e.line.text); props.speaks(e.line.text.length * 0.045, e.line.who); break;
    case 'hush': hud.says('', ''); break;
    case 'enter': hud.banner(e.name); break;
    case 'plank': fx.spark(e.x + 0.5, e.y + 1, e.z + 0.5, 0xffd98a, 0, 4); break;
    case 'kindle': fx.ring(p.x, p.y + 0.2, p.z, 13, 0xffb347, 0.9); hud.banner(SAYS[e.way].title, SAYS[e.way].how, 4); break;
    case 'caught': fx.burst(e.x, e.y + 1, e.z, [0xffd34d, 0xfff6d0, 0xff8a2a], 46, 1.4); fx.ring(e.x, e.y + 0.3, e.z, 6, 0xffd98a, 0.5); fx.light(e.x, e.y + 1.5, e.z, 0xffd98a, 16, 0.4); break;
    case 'lit': props.spread(e.n); fx.nova(e.x, e.y + 3, e.z); fx.ring(e.x, e.y + 0.5, e.z, 26, 0xffd98a, 1.2); hud.banner('Beacon lit', `${e.n + 1} of 4`, 3.5); break;
    case 'learn': hud.banner(`${GUNS[e.hand].name}: press ${ORDER.indexOf(e.hand) + 1}`, GUNS[e.hand].about, 5); break;
    case 'prism': fx.boom(p.x, p.y + 1, p.z, 1, 0xb673ff); hud.banner(`Prism ${e.n} of ${game.realm.prisms.length}`, e.n === game.realm.prisms.length ? 'All of them. Somewhere a five-lock chest just clicked' : '', 2.5); break;
    case 'heart': if (e.taken) fx.spark(p.x, p.y + 0.8, p.z, 0xff4a6a, 0, 8); break;
    case 'down': downAt = time; if (game.survival) { const q = game.survival; best.wave = Math.max(best.wave, q.wave); best.score = Math.max(best.score, q.score); keep(); } break;
    case 'level': fx.ring(p.x, p.y + 0.2, p.z, 3, 0xffd98a, 0.5); fx.burst(p.x, p.y + 0.4, p.z, [0xffd34d, 0xfff6d0], 24, 1); hud.banner(`Level ${e.n + 1}`, 'You have a point to spend. Press Tab', 2.6); break;
    case 'wave': hud.banner(`Wave ${e.n}`, '', 2.6); break;
    case 'cleared': hud.banner('The market holds', 'It mends itself while you breathe', 3); break;
    case 'won': endAt = time; break;
    case 'save': save(); break;
    case 'clang': fx.spark(e.x, e.y, e.z, 0xffe0a0, 0, 10); break;
    case 'dig': fx.boom(e.foe.x, e.foe.y + 0.2, e.foe.z, 0.9, 0x8a6a4a); break;
    case 'forge': menu.forge(game, 'resume'); hud.show(false); keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); break;
    case 'route': { const r = e.route; if (e.what === 'start') hud.banner(r.name, `${r.about}. ${r.gold} seconds for gold`, 3.6); if (e.what === 'flag') { fx.burst(p.x, p.y + 1, p.z, [0x7dffb0, 0xffffff], 26, 1); fx.ring(p.x, p.y + 0.1, p.z, 2.4, 0x7dffb0, 0.4); } if (e.what === 'slip') { yaw = pitch = 0; fx.burst(p.x, p.y + 0.4, p.z, [0xffffff, 0x9fe9ff], 16, 0.8); } break; }
    case 'finish': fx.burst(e.x, e.y + 1.4, e.z, [0xffd34d, 0xfff6d0, 0xff8fc0, 0x5fe3ff], 80, 1.8); fx.ring(e.x, e.y + 0.2, e.z, 6, 0xffd34d, 0.8); hud.banner(e.gold ? 'Gold!' : e.route.name, `${e.time.toFixed(1)} seconds${e.gold ? '' : `. Gold is ${e.route.gold}`}${e.record && !e.first ? '. Your best yet' : ''}`, 4.5); break;
    case 'crack': fx.burst(e.x, e.y, e.z, [0xffffff, 0xffd0e0], 8, 0.6); break;
    case 'hat': hud.banner(hat(e.hat).name, `${hat(e.hat).about}. Change hats in the treasure page`, 5); break;
    case 'chat': props.speaks(e.text.length * 0.04, e.who); break;
    case 'bye': hud.bye(); break;
    case 'errand': fx.burst(p.x, p.y + 1.6, p.z, [0xffd98a, 0xfff6d0], 30, 1.4); if (e.done) hud.banner('The beacon is ready', 'Hold G beside it', 3.4); break;
    case 'did': fx.burst(e.x, e.y + 1.2, e.z, [0xffd98a, 0x8ff0ff, 0xffffff], 34, 1.2); fx.ring(e.x, e.y + 0.2, e.z, 4, 0xffd98a, 0.5); break;
    case 'slip': hud.banner('They slipped back', 'All of them, close together', 2.8); break;
    case 'note': { const c = e.by === 'bad' ? 0xff4a3d : TONES[e.k]; fx.ring(e.x, e.y + 0.3, e.z, e.by === 'bad' ? 2 : 4, c, 0.5); fx.light(e.x, e.y + 1.6, e.z, c, 22, 0.4); fx.burst(e.x, e.y + 1.8, e.z, [c, 0xffffff], 14, 0.8); break; }
    case 'wake': fx.burst(e.x, e.y + 0.6, e.z, [0xffb347, 0x5fe3ff, 0xff8fc0, 0x9be84a, 0xffe07a], 60, 1.4); fx.ring(e.x, e.y + 0.1, e.z, 4, 0xffd98a, 0.8); hud.banner(`${e.name} is awake`, '', 2.6); break;
    case 'job': hud.banner(e.job.name, e.job.time ? `${e.job.task}. ${e.job.time} seconds` : e.job.task, 3.6); break;
    case 'item': fx.burst(e.x, e.y + 0.7, e.z, [0x8ff0ff, 0xffffff], 18); break;
    case 'cold': game.story!.speak('Bit', ['Not with the gun! It only wakes with magic. Press 1.']); break;
    case 'late': hud.banner('Too slow', 'Ask again whenever you like', 3); break;
    case 'done': fx.burst(p.x, p.y + 1, p.z, [0xffd34d, 0xfff6d0], 40, 1.6); break;
    case 'ambush': hud.banner('It was a trap', e.name, 2.8); fx.shake = 0.6; break;
    case 'chest': fx.burst(e.x, e.y + 0.6, e.z, [0xffd34d, 0xfff6d0, 0xb673ff], 60, 1.2); fx.light(e.x, e.y + 1, e.z, 0xffd98a, 18, 0.5); break;
    case 'treasure': hud.banner(e.relic.name, e.relic.about, 5); break;
    case 'study': hud.banner(`The wand learned ${SPELLS[e.spell].name}`, `${SPELLS[e.spell].about}. Press 1 again to change`, 6); break;
    case 'more': hud.banner(e.what === 'heart' ? `${e.n} more health` : `${e.n} more mana`, 'For good', 4); break;
    case 'revive': hud.banner('The clockwork heart ticks on', 'Not this time', 3); fx.nova(p.x, p.y + 1, p.z); break;
    case 'spell': hud.banner(SPELLS[e.spell].name, SPELLS[e.spell].about, 1.6); break;
    case 'zap': fx.zap(v3(e), new THREE.Vector3(e.tx, e.ty, e.tz), SPELLS.volt.colour); break;
    case 'freeze': fx.burst(e.foe.x, e.foe.y + e.foe.h / 2, e.foe.z, [0xeafcff, 0x5fe8f0], 26, 0.8); break;
    case 'bloom': fx.burst(e.x, e.y + 0.3, e.z, [0xffa3cb, 0xffe07a, 0x9be84a], 70, 3); break;
  }
}
function step(i: Input) { game.step(i); const now = game.events; game.events = []; for (const e of now) { show(e); sound.hear(e, game); if (real || game.survival) feats.hear(e, game); } }
function draw(dt: number, dyaw = 0, dpitch = 0, paint = true) {
  time += dt; const p = game.player, a = game.arms, off = ['lang', 'title', 'feats', 'worlds', 'intro', 'forge', 'skills'].includes(menu.screen) && !((menu.screen === 'forge' || menu.screen === 'skills') && playing()); world.refresh(); punch *= Math.max(0, 1 - dt * 9); tilt += ((p.slide ? 0.05 : 0) - tilt) * Math.min(1, dt * 9); const s = settings.shake ? fx.shake * fx.shake * 0.09 : 0, fallen = game.down ? Math.min(1, (time - downAt) * 2.2) : 0, gun = GUNS[a.hand];
  if (off) { const t = time * 0.05 + 2.2, i = game.realm.islands[1]; camera.position.set(i.x + Math.sin(t) * 47, i.y + 19 + Math.sin(time * 0.11) * 4, i.z + 4 + Math.cos(t) * 40); camera.lookAt(i.x, i.y - 1, i.z - 2); }
  else if (game.film) shoot(camera, game.film, game, s); else { camera.position.set(p.x, p.y + p.eye - fallen * 1.1, p.z); camera.rotation.set(p.pitch + punch + Math.sin(time * 61) * s, p.yaw + Math.sin(time * 53) * s, tilt + fallen * 0.7 + Math.sin(time * 47) * s); }
  if (game.film && game.film.t > game.film.long - 0.5) fov += (FOV - fov) * Math.min(1, dt * 6); else fov += ((off || game.film ? 55 : game.story?.chat ? 50 : FOV / (1 + (gun.zoom - 1) * a.aim) + (p.dash > 0 ? 12 : p.slide ? 6 : 0)) - fov) * Math.min(1, dt * 16); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); hands.scene.visible = !off && !game.down && !game.film && !game.story?.chat && !p.heavy;
  scenery.update(game, time, dt, off || !!game.survival); props.update(game, camera, time, dt, off); world.update(camera, time, hue.sky.value); hands.update(dt, p, a, time, dyaw, dpitch); foes.update(game.foes, game.quakes, game.time, dt, p); foes.sweep(game.sweeps, game.time); rails.update(game.trains, game.time); fx.wells(game.wells, game.time, dt); for (const f of game.foes) if (f.second && Math.random() < dt * 26) { const a = Math.random() * 6.28; fx.bit({ x: f.x + Math.cos(a) * f.r, y: f.y + Math.random() * f.h, z: f.z + Math.sin(a) * f.r, vy: 1.5 + Math.random() * 2, size: 0.1 + Math.random() * 0.1, life: 0.9, from: new THREE.Color(0xff5a4a), to: new THREE.Color(0xffc25a), fall: -2, hot: 2 }); } for (const f of game.foes) if (f.under && f.kind === 'digger' && Math.random() < dt * 30) fx.bit({ x: f.x + (Math.random() - 0.5) * 0.8, y: f.y + 0.1, z: f.z + (Math.random() - 0.5) * 0.8, vy: 2 + Math.random() * 2, size: 0.16 + Math.random() * 0.14, life: 0.5, from: new THREE.Color(0x8a6a4a), to: new THREE.Color(0x5a4030), fall: 9 }); for (const q of flora.fallen()) for (let k = 0; k < 4; k++) fx.burst(q.x + 0.5, q.y + 0.5 + q.tall * k / 4, q.z + 0.5, [0x6fcf7a, 0xffb3d1, 0xfff3b0, 0x7ff4ff], 16, 1.4); fx.update(dt, game.bolts, game.time, camera.position); if (!off) hud.update(game, camera, dt); if (paint && !manual) sound.play(game, off ? 0.7 : props.colourAt(p.x, p.z), dt, off); if (paint) picture.draw();
}

function watch() {
  if (menu.screen !== 'play') return;
  if (game.down && time - downAt > 1.5) { document.exitPointerLock(); hud.show(false); const q = game.survival, s = game.story; if (q) menu.card('down', `<h2>The market fell at wave ${q.wave}</h2><dl class="score"><dt>Points</dt><dd>${q.score}</dd><dt>Best</dt><dd>${best.score}</dd><dt>Hush sent home</dt><dd>${game.kills}</dd><dt>Time</dt><dd>${clock(q.seconds)}</dd></dl><div class="acts"><button data-go="survival">Try again</button><button class="quiet" data-go="title">Leave to title</button></div>`); else if (s) { save(); menu.card('down', `<h2>The light went out</h2><p>${s.boss ? `${game.realm.boss.name} has ${Math.round(s.left * 100)}% of the Hush left inside.` : 'The last beacon still remembers you.'}</p><div class="acts"><button data-go="again">Get up</button><button class="quiet" data-go="title">Leave to title</button></div>`); } }
  if (game.story?.won && time - endAt > 11) { const s = game.story, r = game.realm, next = REALMS.find((q) => q.id === r.next), left = r.jobs.filter((j) => !s.jobs.has(j.id)).length + r.chests.length - s.chests.size; save(); document.exitPointerLock(); hud.show(false); menu.card('end', `<h2>${r.name} is awake</h2><p>“${r.page}”</p><dl class="score"><dt>Time</dt><dd>${clock(s.seconds)}</dd><dt>Falls</dt><dd>${s.falls}</dd><dt>People awake</dt><dd>${s.woken.size} of ${r.folk.length}</dd><dt>Prisms</dt><dd>${s.prisms.size} of ${r.prisms.length}</dd></dl>${left ? `<p>There are still ${left} jobs and chests here. You can come back whenever you like.</p>` : ''}${next ? '' : `<p>The road goes on to ${AHEAD[r.number - 1]?.[0] ?? 'the end'}. It is not built yet.</p>`}<div class="acts">${next ? `<button data-go="intro:${next.id}">On to ${next.name}</button>` : ''}<button class="quiet" data-go="ways">Skills</button><button class="quiet" data-go="bench">Forge</button><button class="${next ? 'quiet' : ''}" data-go="worlds">Worlds</button></div>`); }
}
if (settings.lang) { speak(settings.lang); hud.words(); } await loadCast(); document.querySelector('#wait')?.remove(); title();
renderer.setAnimationLoop((now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (manual) return; picture.pace(dt); const y = yaw, x = pitch; if (menu.screen === 'play') { left += dt; while (left >= DT) { step(read()); left -= DT; } watch(); } else { left = 0; yaw = pitch = 0; taps.clear(); if ((menu.screen === 'pause' || ((menu.screen === 'forge' || menu.screen === 'skills') && playing()))) { picture.draw(); return; } } draw(dt, y, x); });

Object.assign(window, { __vox: { missing, speak: (l: Lang) => { settings.lang = l; speak(l); hud.words(); },
  game: () => game, place: (x: number, y: number, z: number, yaw = 0, pitch = 0) => { manual = true; if (menu.screen !== 'play') { fresh('story', game.realm.id); menu.play(); hud.show(true); } Object.assign(game.player, { x, y, z, yaw, pitch, vx: 0, vy: 0, vz: 0 }); hud.banner('', '', 0); draw(0.016); draw(0.016); }, manual: (m: boolean) => { manual = m; }, menu, start, title, look, journey,
  run: (n: number, i: Partial<Input> = {}) => { manual = true; for (let k = 0; k < n; k++) { step({ ...idle(), ...i, swap: k ? 0 : i.swap ?? 0 }); draw(DT, 0, 0, k === n - 1); } }, colour: () => props.all(), level: () => sound.level(), parts: { picture, world, renderer, hands, fx, props, scenery }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scale: picture.scale, bolts: game.bolts.length }),
  /** The bot plays n steps without drawing. */ bot: async (n: number, good = true) => { const { Bot } = await import('./sim/bot.ts'); manual = true; bot ??= new Bot(good); for (let k = 0; k < n && !game.down; k++) { step(bot.act(game)); if (k % 2) draw(DT * 2, 0, 0, k >= n - 2); } },
} });
