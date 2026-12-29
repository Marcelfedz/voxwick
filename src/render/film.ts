/** Where the camera goes while a guardian arrives or changes: round it, always from Wick's side, and back into Wick's eyes. */
import * as THREE from 'three';
import type { Film, Game } from '../sim/game.ts';
const at = new THREE.Vector3(), look = new THREE.Vector3(), eye = new THREE.Vector3(), turn = new THREE.Quaternion(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function shoot(cam: THREE.PerspectiveCamera, q: Film, g: Game, shake: number) {
  const f = q.foe, p = g.player, u = Math.min(1, q.t / q.long), e = ease(u), enter = q.kind === 'enter', side = Math.atan2(p.x - f.x, p.z - f.z), a = side + (enter ? mix(0.95, 0.1, e) : mix(-0.55, 0.15, e)), d = enter ? mix(17, 10.5, e) : mix(8.5, 11, e), up = enter ? mix(1.3, f.h * 0.95, e) : mix(f.h * 0.35, f.h * 0.8, e);
  look.set(f.x, mix(q.y, Math.max(q.y, f.y), 0.45) + f.h * 0.6, f.z); at.set(f.x + Math.sin(a) * d, q.y + up, f.z + Math.cos(a) * d);
  const way = at.clone().sub(look), far = way.length(); way.divideScalar(far); const wall = g.voxels.ray(look.x, look.y, look.z, way.x, way.y, way.z, far); if (wall && wall.d > 3) at.copy(look).addScaledVector(way, wall.d - 0.5);
  turn.setFromRotationMatrix(m.lookAt(at, look, UP)); eye.set(p.x, p.y + p.eye, p.z); const back = ease(Math.max(0, Math.min(1, (q.t - q.long + 0.55) / 0.55)));
  if (back) { at.lerp(eye, back); turn.slerp(new THREE.Quaternion().setFromRotationMatrix(m.lookAt(eye, new THREE.Vector3(f.x, p.y + p.eye + 0.1 * Math.hypot(f.x - p.x, f.z - p.z), f.z), UP)), back); }
  cam.position.copy(at); cam.position.y += Math.sin(g.time * 57) * shake * 3; cam.position.x += Math.sin(g.time * 49) * shake * 3; cam.quaternion.copy(turn);
}
