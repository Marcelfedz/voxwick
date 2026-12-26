/** The final picture: world, hands, glow round bright things, film curve. Lowers its resolution when the machine cannot keep up. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
class Draw extends Pass { private fn: (r: THREE.WebGLRenderer, t: THREE.WebGLRenderTarget) => void; constructor(fn: Draw['fn']) { super(); this.needsSwap = false; this.fn = fn; } render(r: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) { this.fn(r, read); } }
export class Picture {
  composer: EffectComposer; private bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.42, 0.55, 1); scale = 1; private slow = 0; private fast = 0; private r: THREE.WebGLRenderer;
  constructor(r: THREE.WebGLRenderer, world: THREE.Scene, eye: THREE.PerspectiveCamera, hands: THREE.Scene, near: THREE.PerspectiveCamera) {
    this.r = r; this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
    this.composer.addPass(new Draw((g, t) => { g.setRenderTarget(t); g.clear(); g.render(world, eye); g.clearDepth(); g.render(hands, near); })); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); r.autoClear = false; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
  }
  size() { const q = Math.min(devicePixelRatio, 1.25) * this.scale; this.r.setPixelRatio(q); this.r.setSize(innerWidth, innerHeight, false); this.composer.setPixelRatio(q); this.composer.setSize(innerWidth, innerHeight); this.bloom.setSize(innerWidth * q / 3, innerHeight * q / 3); }
  /** Two seconds of slow frames lower the resolution one notch; eight of quick ones raise it. */
  pace(dt: number) { if (dt > 0.08) return; if (dt > 0.0205) { this.slow += dt; this.fast = 0; } else { this.fast += dt; this.slow = Math.max(0, this.slow - dt); } if (this.slow > 2 && this.scale > 0.6) { this.scale -= 0.1; this.slow = 0; this.size(); } if (this.fast > 8 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.fast = 0; this.size(); } }
  private odd = false;
  /** Shadows are drawn again every other frame; nobody can tell. */
  draw() { this.odd = !this.odd; if (this.odd) this.r.shadowMap.needsUpdate = true; this.r.info.reset(); this.composer.render(); }
}
