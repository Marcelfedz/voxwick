/** Everything written on the screen. */
import * as THREE from 'three';
import { GUNS, magazine, ORDER, spread } from './sim/arms.ts';
import { NOVA_FULL, WALL_REST, type Game } from './sim/game.ts';
import { DASH } from './sim/player.ts';
const el = <T extends HTMLElement>(html: string) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild as T; };
const root = document.querySelector<HTMLElement>('#ui')!, $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
export const setText = (q: HTMLElement, s: string) => { if (q.textContent !== s) q.textContent = s; };
export class Hud {
  private pops: { e: HTMLElement; at: THREE.Vector3; t: number; dx: number }[] = []; private mark = 0; private harm: { e: HTMLElement; x: number; z: number; t: number }[] = [];
  constructor() {
    root.append(el(`<div id="hud"><div id="hurt"></div><div id="scope"><i></i></div><div id="cross"><i></i><i></i><i></i><i></i><b></b></div><div id="mark"><i></i><i></i></div><div id="charge"><i></i></div>
      <div id="life"><strong></strong><div class="bar"><i></i></div></div><div id="powers"><div data-k="E"><i></i><span>Dash</span></div><div data-k="F"><i></i><span>Wall</span></div><div data-k="Q"><i></i><span>Nova</span></div></div>
      <div id="arms"><div id="ammo"><strong></strong><small></small></div><div id="slots">${ORDER.map((h, i) => `<span data-h="${h}"><kbd>${i + 1}</kbd>${GUNS[h].name}</span>`).join('')}</div></div><div id="pops"></div><div id="goal"><i></i><span></span></div><div id="task"><strong></strong><div class="bar"><i></i></div></div><div id="boss" hidden><strong>Mortar</strong><div class="bar"><i></i></div></div><div id="use" hidden><kbd>G</kbd>Hold to light the beacon<i></i></div><div id="banner"><strong></strong><span></span></div><div id="says" hidden><b></b><p><strong></strong><span></span></p></div><div id="prisms"></div></div>`));
    for (let i = 0; i < 26; i++) { const e = document.createElement('b'); $('#pops').append(e); this.pops.push({ e, at: new THREE.Vector3(), t: 0, dx: 0 }); }
    for (let i = 0; i < 4; i++) { const e = document.createElement('i'); $('#hurt').append(e); this.harm.push({ e, x: 0, z: 0, t: 0 }); }
  }
  private bannerT = 0;
  banner(title: string, more = '', t = 3) { setText($('#banner strong'), title); setText($('#banner span'), more); this.bannerT = t; const b = $('#banner'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
  says(who: string, text: string) { const s = $('#says'); s.hidden = !text; if (!text) return; s.className = who; setText(s.querySelector('strong')!, who); setText(s.querySelector('span')!, text); }
  show(on: boolean) { $('#hud').hidden = !on; }
  hit(at: THREE.Vector3, dmg: number, head: boolean, kill: boolean) { this.mark = kill ? 0.34 : Math.max(this.mark, 0.16); const m = $('#mark'); m.className = kill ? 'kill' : head ? 'head' : ''; if (dmg < 1) return; const q = this.pops.reduce((a, b) => a.t < b.t ? a : b); q.at.copy(at); q.t = 0.75; q.dx = (Math.random() - 0.5) * 50; q.e.textContent = String(Math.round(dmg)); q.e.className = head ? 'head' : ''; }
  hurt(x: number, z: number) { const q = this.harm.reduce((a, b) => a.t < b.t ? a : b); Object.assign(q, { x, z, t: 1 }); }
  update(g: Game, cam: THREE.PerspectiveCamera, dt: number) {
    const p = g.player, a = g.arms, gun = GUNS[a.hand], low = p.hp / p.max < 0.35, life = $('#life'); setText(life.querySelector('strong')!, String(Math.ceil(p.hp))); life.style.setProperty('--k', String(p.hp / p.max)); life.classList.toggle('low', low); $('#hurt').style.setProperty('--red', String(Math.max(0, 0.75 - (g.time - p.hurtAt) * 1.6) + (low ? 0.28 : 0)));
    const wide = spread(a, Math.hypot(p.vx, p.vz)), px = Math.max(4, wide / (cam.fov * Math.PI / 360) * innerHeight / 2); $('#cross').style.setProperty('--gap', `${px.toFixed(1)}px`); const scope = a.hand === 'longlight' && a.aim > 0.9; $('#cross').hidden = scope || (a.aim > 0.6 && a.hand !== 'ember'); $('#scope').hidden = !scope;
    this.mark = Math.max(0, this.mark - dt); $('#mark').style.opacity = String(Math.min(1, this.mark * 8)); $('#charge').hidden = !a.charge; $('#charge').style.setProperty('--k', String(a.charge)); $('#charge').classList.toggle('full', a.charge >= 1);
    const [dash, wall, nova] = [...$('#powers').children] as HTMLElement[]; for (const [e, k] of [[dash, 1 - p.dashWait / DASH], [wall, 1 - g.wallWait / WALL_REST], [nova, g.nova / NOVA_FULL]] as const) { e.style.setProperty('--k', k.toFixed(3)); e.classList.toggle('ready', k >= 1); }
    setText($('#ammo strong'), a.hand === 'ember' ? String(Math.floor(a.mana)) : a.reload ? '··' : String(a.ammo[a.hand])); setText($('#ammo small'), a.hand === 'ember' ? 'mana' : `/ ${magazine(a.hand, g.mods.mag)}`); $('#arms').style.setProperty('--tone', '#' + gun.colour.toString(16).padStart(6, '0'));
    for (const s of $('#slots').children as unknown as HTMLElement[]) { s.hidden = !a.owned.includes(s.dataset.h as never); s.classList.toggle('on', s.dataset.h === a.hand); }
    this.bannerT = Math.max(0, this.bannerT - dt); $('#banner').style.opacity = String(Math.min(1, this.bannerT * 2));
    const st = g.story, task = $('#task'), goal = $('#goal'), foe = g.foes.find((f) => f.kind === 'mortar'); $('#boss').hidden = !foe; if (foe) $('#boss').style.setProperty('--k', String(foe.hp / foe.max)); $('#use').hidden = !st || st.lighting || st.won || (st.zone === 3 && !st.bossDone) || Math.hypot(p.x - st.goal.x, p.z - st.goal.z) > 4.2; if (st) { $('#use').style.setProperty('--k', String(st.charge)); setText(task.querySelector('strong')!, st.task); task.querySelector<HTMLElement>('.bar')!.hidden = !st.lighting; task.style.setProperty('--k', String(st.charge)); setText($('#prisms'), st.prisms.size ? `Prisms ${st.prisms.size}/5` : ''); }
    goal.hidden = !st || st.won || !!foe; if (st && !goal.hidden) { const q = new THREE.Vector3(st.goal.x, st.goal.y + 1.6, st.goal.z), far = q.distanceTo(cam.position); q.project(cam); const back = q.z > 1, sx = back ? -q.x : q.x, sy = back ? -1 : q.y, m = Math.max(Math.abs(sx) / 0.92, Math.abs(sy) / 0.8, 1); goal.style.transform = `translate(${((sx / m + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - sy / m) / 2 * innerHeight).toFixed(0)}px)`; setText(goal.querySelector('span')!, `${Math.round(far)} m`); goal.style.opacity = far < 7 ? '0' : '0.9'; }
    const v = new THREE.Vector3(); for (const q of this.pops) { if (q.t <= 0) continue; q.t -= dt; v.copy(q.at).project(cam); const k = 1 - q.t / 0.75; q.e.style.opacity = v.z > 1 ? '0' : String(Math.min(1, q.t * 4)); q.e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth + q.dx * k).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight - 46 * Math.sin(k * 2)).toFixed(1)}px) translate(-50%,-50%) scale(${(1.35 - k * 0.5).toFixed(2)})`; }
    for (const q of this.harm) { q.t = Math.max(0, q.t - dt); q.e.style.opacity = String(q.t); if (q.t) q.e.style.transform = `rotate(${(p.yaw - Math.atan2(-(q.x - p.x), -(q.z - p.z))).toFixed(3)}rad)`; }
  }
}
