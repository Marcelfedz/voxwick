/** Title, pause, falling and the end. The game goes on being drawn behind them. */
const root = document.querySelector<HTMLElement>('#ui')!; export type Screen = 'title' | 'pause' | 'down' | 'end' | 'play';
export interface Settings { sense: number; volume: number; fov: number; shake: boolean }
const kept = (() => { try { return JSON.parse(localStorage.getItem('voxwick') ?? '{}'); } catch { return {}; } })();
export const settings: Settings = { sense: 1, volume: 0.8, fov: 82, shake: true, ...kept.settings }; export const best: { story: number; wave: number; score: number } = { story: 0, wave: 0, score: 0, ...kept.best };
export const keep = () => { try { localStorage.setItem('voxwick', JSON.stringify({ settings, best })); } catch { /* private window */ } };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export class Menu {
  screen: Screen = 'title'; private el = document.createElement('div'); private go: (what: string) => void;
  constructor(go: (what: string) => void) { this.go = go; this.el.id = 'menu'; root.append(this.el); this.el.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-go]'); if (t) this.go(t.dataset.go!); }); this.el.addEventListener('input', (e) => { const t = e.target as HTMLInputElement, k = t.name as keyof Settings; (settings[k] as unknown) = t.type === 'checkbox' ? t.checked : +t.value; keep(); this.go('settings'); }); }
  private knobs() { const r = (n: string, l: string, a: number, b: number, s: number, v: number) => `<label>${l}<input type="range" name="${n}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`; return `<div class="knobs">${r('sense', 'Mouse speed', 0.2, 3, 0.05, settings.sense)}${r('volume', 'Volume', 0, 1, 0.05, settings.volume)}${r('fov', 'Field of view', 65, 105, 1, settings.fov)}<label>Camera shake<input type="checkbox" name="shake" ${settings.shake ? 'checked' : ''}></label></div>`; }
  private keys = `<dl class="keys"><dt>WASD</dt><dd>Run</dd><dt>Space</dt><dd>Jump, and again in the air</dd><dt>Shift</dt><dd>Slide; jump out of it to keep the speed</dd><dt>E</dt><dd>Dash; nothing hurts you while it lasts</dd><dt>Left click</dt><dd>Cast or fire</dd><dt>Right click</dt><dd>Hold for a fireball; aim with a gun</dd><dt>F</dt><dd>Raise a wall</dd><dt>Q</dt><dd>Nova, when it is full</dd><dt>1–4, wheel</dt><dd>Change the Spark's shape</dd><dt>R</dt><dd>Reload</dd></dl>`;
  open(s: Screen, more = '') {
    this.screen = s; this.el.hidden = s === 'play'; this.el.className = s; if (s === 'play') return;
    this.el.innerHTML = s === 'title' ? `<div class="left"><h1>Voxwick</h1><p class="lead">The Hush has taken the colour out of the world. You carry the last Spark. Light the beacons.</p><div class="acts"><button data-go="story">Play the story</button>${more.split('</button>')[0]}</button></div>${more.split('</button>')[1] ?? ''}${best.story ? `<p class="best">Sunbreak lit in ${clock(best.story)}</p>` : ''}</div><aside>${this.keys}</aside>`
      : s === 'pause' ? `<div class="card"><h2>Paused</h2><div class="acts"><button data-go="resume">Keep going</button><button class="quiet" data-go="title">Leave to title</button></div>${this.knobs()}${this.keys}</div>`
      : `<div class="card">${more}</div>`;
    this.el.querySelector<HTMLElement>('button')?.focus();
  }
}
