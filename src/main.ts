import * as THREE from 'three';
import './style.css';
import { hue, World } from './render/world.ts';
import { idle, newPlayer, walk, type Input } from './sim/player.ts';
import { buildSunbreak } from './sim/sunbreak.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(80, 1, 0.08, 700), voxels = buildSunbreak(), world = new World(voxels), player = newPlayer(), keys = new Set<string>(); camera.rotation.order = 'YXZ';
let yaw = 0, pitch = 0, last = 0, left = 0, time = 0, manual = false;
const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
canvas.addEventListener('click', () => canvas.requestPointerLock()); addEventListener('mousemove', (e) => { if (document.pointerLockElement) { yaw += e.movementX * 0.0022; pitch += e.movementY * 0.0022; } });
const read = (): Input => { const k = (c: string) => keys.has(c) ? 1 : 0, i = { ...idle(), mx: k('KeyD') - k('KeyA'), mz: k('KeyW') - k('KeyS'), yaw, pitch, jump: !!k('Space'), slide: !!k('ShiftLeft'), dash: !!k('KeyE') }; yaw = pitch = 0; return i; };
function draw(dt: number) { time += dt; world.refresh(); camera.position.set(player.x, player.y + player.eye, player.z); camera.rotation.set(player.pitch, player.yaw, 0); world.update(camera, time, hue.sky.value); renderer.render(world.scene, camera); }
world.refresh(999);
renderer.setAnimationLoop((now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (manual) return; left += dt; while (left >= 1 / 60) { walk(player, read(), voxels, 1 / 60, () => {}); left -= 1 / 60; } draw(dt); });
Object.assign(window, { __vox: { place: (x: number, y: number, z: number, yaw = 0, pitch = 0) => { manual = true; Object.assign(player, { x, y, z, yaw, pitch }); draw(0.016); draw(0.016); }, colour: (r: number, k: number) => { hue.waves.value[0].set(48, 100, r, 0); hue.sky.value = k; }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) } });
