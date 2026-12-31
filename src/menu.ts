/** Title, the map of worlds, the page before each one, pause with the journal, falling and the end. The game goes on being drawn behind them. */
import { icon } from './icons.ts';
import { best, journey, keep, open, settings, type Settings } from './save.ts';
import type { Game } from './sim/game.ts';
import type { Prize, Realm } from './sim/realm.ts';
import { AHEAD, REALMS } from './sim/realms.ts';
import { RELICS, relic } from './sim/relics.ts';
import { BOOK, SPELLS } from './sim/spells.ts';
import { AFTER, SKILLS, WAYS, type Skill, type Way } from './sim/skills.ts';
import { colourOf, harmOf, nameOf, TOOLS, TOP, TRAITS } from './sim/forge.ts';
import { newPast } from './sim/story.ts';
const root = document.querySelector<HTMLElement>('#ui')!; export type Screen = 'title' | 'worlds' | 'intro' | 'pause' | 'down' | 'end' | 'forge' | 'skills' | 'play';
/** One circle on the board. `can`: bright, click it; `poor`: open but not affordable; `shut`: something comes first; `full`: done. */
interface Spot { id: string; colour: number; name: string; has: number; most: number; state: 'can' | 'poor' | 'shut' | 'full'; now: string; next: string; hint: string; tag?: string }
/** A row of the board: circles that follow one another when `chain`. */
interface Row { name: string; colour: number; spots: Spot[]; chain?: boolean }
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
/** The pages of the pause, one thing on each. */
type Page = 'now' | 'spells' | 'treasure' | 'keys' | 'settings';
const PAGES: [Page, string][] = [['now', 'What to do'], ['spells', 'Spells'], ['treasure', 'Treasure'], ['keys', 'Controls'], ['settings', 'Settings']];
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const prize = (q: Prize) => 'relic' in q ? relic(q.relic).name : 'spell' in q ? `${SPELLS[q.spell].name}, for the wand` : 'heart' in q ? `${q.heart} more health` : `${q.mana} more mana`;
const tally = (r: Realm) => { const p = journey.pasts[r.id] ?? newPast(); return [['Sleepers', p.folk.length, r.folk.length], ['Jobs', p.jobs.length, r.jobs.length], ['Chests', p.chests.length, r.chests.length], ['Prisms', p.prisms.length, r.prisms.length]] as const; };
export class Menu {
  screen: Screen = 'title'; private el = document.createElement('div'); private go: (what: string) => void;
  constructor(go: (what: string) => void) { this.go = go; this.el.id = 'menu'; root.append(this.el); this.el.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-go]'); if (t) this.go(t.dataset.go!); }); for (const k of ['mouseover', 'focusin'] as const) this.el.addEventListener(k, (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-spot]'); if (t) this.about(this.screen, t.dataset.spot!); }); this.el.addEventListener('input', (e) => { const t = e.target as HTMLInputElement, k = t.name as keyof Settings; (settings[k] as unknown) = t.type === 'checkbox' ? t.checked : +t.value; keep(); this.go('settings'); }); }
  private knobs() { const r = (n: string, l: string, a: number, b: number, s: number, v: number) => `<label>${l}<input type="range" name="${n}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`; return `<div class="knobs">${r('sense', 'Mouse speed', 0.2, 3, 0.05, settings.sense)}${r('volume', 'Volume', 0, 1, 0.05, settings.volume)}${r('fov', 'Field of view', 65, 105, 1, settings.fov)}<label>Camera shake<input type="checkbox" name="shake" ${settings.shake ? 'checked' : ''}></label></div>`; }
  private keys = `<div class="keyset">${([['Move', [['WASD', 'Run'], ['Space', 'Jump, twice'], ['Shift', 'Slide'], ['E', 'Dash: nothing hurts you']]], ['Fight', [['Left click', 'Fire'], ['Right click', 'Hold: big spell, or aim'], ['1', 'Wand. Again: next spell'], ['2 to 5', 'Guns'], ['R', 'Reload'], ['F', 'Raise a wall'], ['Q', 'Nova, when it is full']]], ['Explore', [['G', 'Hold to use'], ['Tab', 'Skills'], ['Esc', 'Pause']]]] as [string, string[][]][]).map(([n, l]) => `<section><h4>${n}</h4><dl class="keys">${l.map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl></section>`).join('')}</div>`;
  title() {
    const r = REALMS.find((q) => q.id === journey.at) ?? REALMS[0], p = journey.pasts[r.id], going = !!journey.hero;
    this.show('title', `<div class="left"><h1>Voxwick</h1><p class="lead">The Hush has taken the colour out of the world. You carry the last Spark. Light the beacons.</p><div class="acts"><button data-go="${going ? `play:${r.id}` : 'intro:sunbreak'}">${going ? `Continue: ${r.name}` : 'Play the story'}</button><button class="quiet" data-go="worlds">Worlds</button><button class="quiet" data-go="survival">Survival</button></div><p class="best">${[p?.zone ? `${r.name}, ${p.zone} of ${r.islands.length} beacons lit` : '', best.wave ? `Survival: wave ${best.wave}, ${best.score} points` : ''].filter(Boolean).join('. ')}</p></div><aside>${this.keys}</aside>`);
  }
  worlds() {
    const cards = REALMS.map((r, i) => { const p = journey.pasts[r.id], can = open(i), state = !can ? `Wake ${REALMS[i - 1].name} first` : p?.done ? `Awake. Best time ${clock(p.best)}` : p?.zone ? `${p.zone} of ${r.islands.length} beacons lit` : 'Still grey'; return `<article class="${r.id} ${can ? p?.done ? 'done' : '' : 'shut'}"><span>World ${r.number}</span><h3>${r.name}</h3><p>${r.place}</p><p class="state">${state}</p>${can ? `<ul>${tally(r).map(([n, a, b]) => `<li class="${a === b ? 'all' : ''}">${n} ${a}/${b}</li>`).join('')}</ul><button data-go="${p ? 'play' : 'intro'}:${r.id}">${p?.done && !p.zone ? 'Visit again' : p?.zone ? 'Continue' : 'Go'}</button>` : ''}</article>`; });
    const ahead = AHEAD.filter(([n]) => !REALMS.some((r) => r.name === n)).map(([n, a], i) => `<article class="shut"><span>World ${REALMS.length + i + 1}</span><h3>${n}</h3><p>${a}</p><p class="state">Not built yet</p></article>`);
    this.show('worlds', `<header><h2>The Stack</h2><div class="acts">${journey.hero ? '<button data-go="ways">Skills</button><button data-go="bench">Forge</button>' : ''}<button class="quiet" data-go="title">Back</button></div></header><div class="cards">${[...cards, ...ahead].join('')}</div>${journey.hero ? '<footer><button class="quiet small" data-go="wipe">Start over from nothing</button></footer>' : ''}`);
  }
  /** One picture for everything Wick can improve: rows of circles with their names, and one short card about the one pointed at. A bright circle can be clicked; that is all there is to know. */
  private spots = new Map<string, Spot>(); private at: Record<string, string> = {};
  private board(kind: 'skills' | 'forge', o: { title: string; tip: string; left: string; back: string; rows: Row[]; foot?: string }) {
    const all = o.rows.flatMap((r) => r.spots); this.spots = new Map(all.map((q) => [q.id, q])); const pick = this.at[kind] && this.spots.has(this.at[kind]) ? this.at[kind] : (all.find((q) => q.state === 'can') ?? all[0]).id;
    const spot = (q: Spot) => `<li class="${q.has ? 'on' : ''}"><button class="spot ${q.state}" data-spot="${q.id}" data-go="${kind}:${q.id}" aria-label="${q.name}">${icon(q.state === 'shut' && kind === 'forge' ? 'lock' : q.id)}</button><span>${q.name}</span><em>${q.tag ?? Array.from({ length: q.most }, (_, i) => `<i class="${i < q.has ? 'on' : ''}"></i>`).join('')}</em></li>`;
    this.show(kind, `<header><div><h2>${o.title}</h2><p>${o.tip}</p></div><strong class="purse">${o.left}</strong><button class="quiet" data-go="${o.back}">Back</button></header><div class="board"><div class="rows">${o.rows.map((r) => `<section style="--c:${hex(r.colour)}"><h3>${r.name}</h3><ul class="${r.chain ? 'chain' : ''}">${r.spots.map((q) => spot(q).replace('<li', `<li style="--c:${hex(q.colour)}"`)).join('')}</ul></section>`).join('')}</div><aside class="about"></aside></div>${o.foot ? `<footer>${o.foot}</footer>` : ''}`);
    this.about(kind, pick); this.el.querySelector<HTMLElement>(`[data-spot="${pick}"]`)?.focus({ preventScroll: true });
  }
  private about(kind: string, id: string) { const q = this.spots.get(id); if (!q) return; this.at[kind] = id; for (const e of this.el.querySelectorAll('.spot')) e.classList.toggle('here', (e as HTMLElement).dataset.spot === id); this.el.querySelector('.about')!.innerHTML = `<div class="big" style="--c:${hex(q.colour)}">${icon(id)}</div><h3>${q.name}</h3>${q.now ? `<p class="now"><b>Now</b>${q.now}</p>` : ''}${q.next ? `<p class="next"><b>${q.now ? 'Next' : 'Gives you'}</b>${q.next}</p>` : ''}<p class="do ${q.state}">${q.hint}</p>`; }
  skills(g: Game, back: string) {
    const left = g.points, spot = (q: Skill): Spot => { const n = g.has(q.id), full = n >= q.most, open = g.opens(q), before = SKILLS.find((o) => o.way === q.way && AFTER[q.step].includes(o.step))?.name; return { id: q.id, colour: WAYS[q.way].colour, name: q.name, has: n, most: q.most, state: full ? 'full' : !open ? 'shut' : left ? 'can' : 'poor', now: n ? q.says(n) : '', next: full ? '' : q.says(n + 1), hint: full ? 'Complete' : !open ? `First: ${before}` : left ? 'Click to learn' : 'Level up to get a point' }; };
    this.board('skills', { title: 'Skills', tip: left ? 'Click a bright circle. Each row opens from left to right.' : 'Every level gives you one point.', left: `${left} <small>${left === 1 ? 'point' : 'points'}</small>`, back, rows: (Object.keys(WAYS) as Way[]).map((w) => ({ ...WAYS[w], chain: true, spots: SKILLS.filter((q) => q.way === w).map(spot) })), foot: g.taken.size ? '<button class="quiet small" data-go="reskill">Take every point back, for free</button>' : '' });
  }
  /** Nell's bench: the same picture, paid with coins. */
  forge(g: Game, back: string) {
    const spots = TOOLS.map((t): Spot => { const knows = g.knows(t), m = g.mk(t), c = g.price(t), can = g.purse >= c, tr = TRAITS[t], special = m + 1 === 3 ? tr.three : m + 1 === 5 ? tr.five : ''; return { id: t, colour: colourOf(t), name: knows ? nameOf(t) : 'Not found yet', has: knows ? m : 0, most: TOP, tag: knows && c ? `<b class="coin"></b>${c}` : knows ? 'Complete' : '', state: !knows ? 'shut' : !c ? 'full' : can ? 'can' : 'poor', now: knows ? `Level ${m} of ${TOP}. Damage ${harmOf(t, m)}` : '', next: !knows || !c ? '' : `Damage ${harmOf(t, m + 1)}${special ? `. ${special}` : ''}`, hint: !knows ? 'Keep exploring' : !c ? 'As good as it gets' : can ? `Click to pay ${c}` : `${c - g.purse} coins more` }; });
    this.board('forge', { title: "Nell's forge", tip: 'Pick one. Pay. It hits harder.', left: `<i class="coin"></i>${g.purse}`, back, rows: [{ name: 'Spells', colour: 0xffd98a, spots: spots.slice(0, 5) }, { name: 'Guns', colour: 0xffd98a, spots: spots.slice(5) }] });
  }
  sure() { this.show('worlds', `<div class="card"><h2>Start over?</h2><p>Every beacon, treasure and level will be forgotten. This cannot be undone.</p><div class="acts"><button class="quiet" data-go="worlds">Keep everything</button><button data-go="forget">Forget it all</button></div></div>`); }
  intro(r: Realm) { this.show('intro', `<div class="page"><span>World ${r.number}</span><h2>${r.name}</h2>${r.intro.map((t, i) => `<p style="--i:${i}">${t}</p>`).join('')}<div class="acts" style="--i:${r.intro.length}"><button data-go="play:${r.id}">Begin</button></div></div>`); }
  /** Pause. What can be done is on the left; on the right, one page at a time. */
  private page: Page = 'now';
  pause(g: Game, page: Page = 'now') {
    this.page = page; const s = g.story, pages = PAGES.filter(([k]) => s || k !== 'now'); if (!s && page === 'now') this.page = 'spells';
    const say = { now: () => this.now(g), spells: () => `<ul class="list">${BOOK.map((k) => g.arms.spells.includes(k) ? `<li class="gem" style="--c:${hex(SPELLS[k].colour)}"><strong>${SPELLS[k].name}</strong><p><kbd>Click</kbd>${SPELLS[k].about}</p><p><kbd>Hold right</kbd>${SPELLS[k].big}</p></li>` : '<li class="gem none"><strong>Not found yet</strong></li>').join('')}</ul>`, treasure: () => this.found(g), keys: () => this.keys, settings: () => this.knobs() }[this.page]();
    this.show('pause', `<nav><h2>${s ? g.realm.name : 'Survival'}</h2><button data-go="resume">Keep going</button><button class="quiet" data-go="tab">Skills${g.points ? `<b>${g.points}</b>` : ''}</button><div class="tabs">${pages.map(([k, n]) => `<button class="tab${k === this.page ? ' on' : ''}" data-go="page:${k}">${n}</button>`).join('')}</div><button class="tab out" data-go="${s ? 'leave' : 'title'}">Leave to title</button></nav><main class="p-${this.page}"><h3>${PAGES.find(([k]) => k === this.page)![1]}</h3>${say}</main>`);
    if (page !== 'now') this.el.querySelector<HTMLElement>('.tab.on')?.focus({ preventScroll: true });
  }
  private now(g: Game) {
    const s = g.story!, r = g.realm, count = ([['Beacons lit', s.lit, r.islands.length], ['People awake', s.woken.size, r.folk.length], ['Chests', s.chests.size, r.chests.length], ['Prisms', s.prisms.size, r.prisms.length]] as const);
    const jobs = r.jobs.filter((j) => !s.jobs.has(j.id) && (s.tasks.some((t) => t.job === j) || s.woken.has(r.folk.find((f) => f.job === j.id)!.id))).map((j) => { const t = s.tasks.find((q) => q.job === j), who = r.folk.find((f) => f.job === j.id)!.name; return `<li><strong>${t ? j.task : `Talk to ${who} again`}</strong><span>${t && !j.foe ? `${t.got.filter(Boolean).length} of ${t.got.length}` : j.name}</span></li>`; });
    return `<p class="why">${r.purpose}${s.chapter ? `. Here: ${s.chapter.toLowerCase()}` : ''}</p><p class="task">${s.task || 'This world is awake'}</p><ul class="tally">${count.map(([n, a, b]) => `<li class="${a === b ? 'done' : ''}"><strong>${a}/${b}</strong><span>${n}</span></li>`).join('')}</ul><h4>Jobs</h4><ul class="list">${jobs.join('') || `<li><span>${s.jobs.size === r.jobs.length ? 'Every job here is done.' : 'None now. Wake the sleeping people: some of them need a hand.'}</span></li>`}</ul>`;
  }
  private found(g: Game) { const pages = REALMS.filter((q) => journey.pasts[q.id]?.done || (q === g.realm && g.story?.won)); return `<ul class="list two">${g.relics.map(relic).map((q) => `<li class="gem" style="--c:${hex(q.colour)}"><strong>${q.name}</strong><p>${q.about}</p></li>`).join('') || '<li><span>Nothing yet. Open chests and help people.</span></li>'}</ul><p class="more">${g.relics.length} of ${RELICS.length} found</p>${pages.length ? `<h4>The diary</h4><ul class="list">${pages.map((q) => `<li><strong>${q.boss.name}'s page</strong><p>${q.page}</p></li>`).join('')}</ul>` : ''}`; }
  card(s: 'down' | 'end', html: string) { this.show(s, `<div class="card">${html}</div>`); }
  press(what: string) { this.go(what); }
  play() { this.screen = 'play'; this.el.hidden = true; this.el.innerHTML = ''; }
  private show(s: Screen, html: string) { this.screen = s; this.el.hidden = false; this.el.className = s; this.el.innerHTML = html; this.el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); }
}
