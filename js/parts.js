// Small shared pieces: icons, switch, message, menu.

import { html, useEffect, useLayoutEffect, useRef, useState } from '../lib/preact.js';
import { partsOf } from './cart.js';
import { COLORS, headOf, keepsTabs } from './classify.js';
import { GLYPHS } from './glyphs.js';
import { NOTICEABLE } from './insights.js';
import { L } from './lang.js';
import { everywhere, rightsOf } from './rights.js';
import { S, addGroup, allModes, allowed, describeMode, editGroup, groupOf, groupSooner, holdToast, keepChanges, modeChanged, modeSooner, moveTo, openDetails, openOptions, openStore, placeOf, protect, removeGroup, removeMode, ruleHere, set, setBoot, setHours, setHoursOf, setMinuterie, setRule, siteHere, star, startWeighing, syncNotes, uninstall, writeNote } from './state.js';
import { since } from './words.js';

// From right to left, “next” is on the left.
const OTHER_WAY = { left: 'right', right: 'left' };
export const Icon = ({ name, size = 18 }) => html`<svg class="icon" width=${size} height=${size} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d=${GLYPHS[(L.dir === 'rtl' && OTHER_WAY[name]) || name] || GLYPHS.star}/></svg>`;

export const Switch = ({ on, partial, label, disabled, onFlip }) => html`
  <button type="button" role="switch" class=${`switch${partial ? ' partial' : ''}`} aria-checked=${String(Boolean(on))} aria-label=${label} title=${label} disabled=${disabled} onClick=${onFlip}><i></i></button>`;

// The smallest picture that stays sharp on this screen, or else the largest.
const sharp = (icons, size) => icons.filter((i) => i.size >= size * devicePixelRatio * 0.9).sort((a, b) => a.size - b.size)[0] || icons.reduce((a, b) => (b.size > a.size ? b : a));
// A black icon cannot be seen on a dark tile, nor a white one on a light tile. Those get an edge, in app.css.
const tones = new Map();
let paper;
function toneOf(img) {
  if (tones.has(img.src)) return tones.get(img.src);
  let tone = 'dark'; // if it cannot be read: better an edge too many
  try {
    paper ??= new OffscreenCanvas(16, 16).getContext('2d', { willReadFrequently: true });
    paper.clearRect(0, 0, 16, 16);
    paper.drawImage(img, 0, 0, 16, 16);
    const { data } = paper.getImageData(0, 0, 16, 16);
    let [light, seen] = [0, 0];
    for (let i = 0; i < data.length; i += 4) {
      seen += data[i + 3];
      light += data[i + 3] * (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
    }
    const mean = light / (seen || 1); // from 0 to 255
    tone = mean < 64 ? 'dark' : mean > 224 ? 'light' : 'fine';
  } catch { /* see above */ }
  tones.set(img.src, tone);
  return tone;
}
const setTone = ({ currentTarget: img }) => { img.dataset.tone = toneOf(img); };

export const ExtIcon = ({ e, size = 26 }) => {
  const url = e.icons?.length ? sharp(e.icons, size).url : null;
  return url ? html`<img class="ext-icon" src=${url} width=${size} height=${size} alt="" draggable=${false} onLoad=${setTone}/>` : html`<span class="ext-icon none" aria-hidden="true">${[...e.name.trim()][0]}</span>`;
};

// Short name, unless two extensions share it.
export const label = (e) => (S.exts.some((x) => x !== e && headOf(x.name) === headOf(e.name)) ? e.name : headOf(e.name));

export function costText(id) {
  const c = S.costs[id];
  if (c?.mb === undefined) return '';
  return c.ms >= NOTICEABLE ? `${L.weight(c.mb)}, +${L.seconds(c.ms)}` : L.weight(c.mb);
}

// A name you change in place. Enter keeps it, Escape drops it. defaultValue: when the screen is redrawn,
// what you are typing stays.
export function Rename({ value, label: title, max, onSave }) {
  const ref = useRef();
  useEffect(() => { ref.current.focus(); ref.current.select(); }, []);
  const done = useRef(false);
  const end = (keep) => { if (done.current) return; done.current = true; set({ renaming: null }); if (keep && ref.current) onSave(ref.current.value.trim()); };
  const keys = (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); end(true); } if (e.key === 'Escape') { e.preventDefault(); end(false); } };
  return html`<input ref=${ref} class="rename" defaultValue=${value} maxlength=${max} aria-label=${title} title=${title} onBlur=${() => end(true)} onKeyDown=${keys}/>`;
}

export function Toast() {
  const t = S.toast;
  return html`<div class="toast-zone" role="status" aria-live="polite">
    ${t && html`<div class=${t.text.length > 80 ? 'toast long' : 'toast'} onMouseEnter=${() => holdToast(true)} onMouseLeave=${() => holdToast(false)}>
      <p>${t.text}</p>
      ${t.actions.length > 0 && html`<div class="toast-actions">${t.actions.map((a) => html`<button type="button" key=${a.label} onClick=${a.run}>${a.label}</button>`)}</div>`}
    </div>`}
  </div>`;
}

// Menu

export function openMenu(event, kind, id) {
  event.stopPropagation();
  const anchor = event.currentTarget;
  if (S.menu?.id === id) return set({ menu: null });
  return set({ menu: { kind, id, page: 'root', anchor, box: anchor.getBoundingClientRect() } });
}

const MINUTES = [30, 60, 120, 240];
const minuterieLabel = (ids, key) => {
  if (S.hours[key]) return L.mode.days[S.hours[key].days];
  const values = [...new Set(ids.map((id) => S.minuteries[id] || 0))];
  return values.length > 1 ? L.menu.timerMixed : values[0] ? L.duration(values[0]) : L.menu.timerNone;
};

function Item({ children, value, checked, danger, onPick, deeper, stay }) {
  const pick = () => { onPick(); if (!deeper && !stay) set({ menu: null }); };
  return html`<button type="button" role=${checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked=${checked === undefined ? null : String(checked)} class=${danger ? 'danger' : ''} onClick=${pick}>
    <span class="what">${children}</span>${value && html`<span class="value">${value}</span>`}
    ${deeper ? html`<${Icon} name="right" size=${13}/>` : checked ? html`<${Icon} name="tick" size=${14}/>` : null}
  </button>`;
}

const go = (page) => () => set({ menu: { ...S.menu, page } });
// Some pages hold a field or a text: they are a small window, with a list to choose from inside.
const WINDOWS = ['site', 'hours', 'sees'];
const Choices = ({ children }) => html`<div role="menu">${children}</div>`;

function MinuteriePage({ ids, id }) {
  const current = new Set(ids.map((id) => S.minuteries[id] || 0));
  const is = (m) => current.size === 1 && current.has(m);
  return html`<p class="menu-note">${L.menu.timerNote}</p>
    <${Item} checked=${is(0)} onPick=${() => setMinuterie(ids, 0)}>${L.menu.timerNone}<//>
    ${MINUTES.map((m) => html`<${Item} key=${m} checked=${is(m)} onPick=${() => setMinuterie(ids, m)}>${L.menu.after(m)}<//>`)}
    <hr/><${Item} deeper value=${S.hours[id] ? L.mode.days[S.hours[id].days] : null} onPick=${go('hours')}>${L.menu.hours}<//>`;
}

const SiteItem = ({ id }) => siteHere() && html`<${Item} deeper value=${L.site[ruleHere(id)]} onPick=${go('site')}>${L.site.menu(siteHere())}<//>`;

// The whole site, or only the part of it that is open.
function SitePage({ id, names }) {
  const [site, choose] = useState(placeOf(id));
  const rule = ruleHere(id, site);
  const parts = [...new Set([site, ...partsOf(S.tab.url)])];
  const pick = (wanted) => () => { if (rule !== wanted) setRule(id, names, wanted, { site }); };
  return html`${parts.length > 1 && html`<select class="scope" aria-label=${L.site.scope} title=${L.site.scope} value=${site} onChange=${(e) => choose(e.target.value)}>${parts.map((p) => html`<option key=${p} value=${p}>${p}</option>`)}</select>`}
    <p class="menu-note">${L.site.note}</p>
    <${Choices}><${Item} checked=${!rule} onPick=${pick(null)}>${L.site.none}<//>
      <${Item} checked=${rule === 'on'} onPick=${pick('on')}>${L.site.always}<//>
      <${Item} checked=${rule === 'off'} onPick=${pick('off')}>${L.site.never}<//><//>`;
}

// What it weighs, what Chrome says about its permissions, in its own words, then what it does not say.
function SeesPage({ id }) {
  const e = S.byId.get(id);
  const [list, setList] = useState(null);
  useEffect(() => { const was = S.notes[id]; chrome.management.getPermissionWarningsById(id).then(setList, () => setList([])); return () => { if (S.notes[id] !== was) syncNotes(); }; }, [id]);
  useEffect(() => { if (list) document.querySelector('.menu button')?.focus({ preventScroll: true }); }, [list]);
  if (!list || !e) return null;
  const weighs = e.enabled && e.mayDisable && !keepsTabs(e);
  const all = [...list, ...rightsOf(e).map((r) => L.rights[r](everywhere(e)))].map((text) => L.capital(text));
  return html`<p class="menu-title">${L.menu.sees}</p>
    ${all.length ? html`<ul class="sees">${all.map((text) => html`<li key=${text}>${text}</li>`)}</ul>` : html`<p class="menu-note">${L.menu.seesNothing}</p>`}
    <hr/>
    <${Choices}>${weighs && html`<${Item} value=${costText(id)} onPick=${() => startWeighing([id])}>${L.menu.weigh}<//>`}
      <${Item} onPick=${() => openDetails(id)}>${L.menu.seesLimit}<//>
      ${e.installType === 'normal' && html`<${Item} onPick=${() => openStore(id)}>${L.menu.store}<//>`}<//>
    <input class="memo" type="text" maxlength="200" placeholder=${L.menu.note} aria-label=${L.menu.note} defaultValue=${S.notes[id] || ''} onInput=${(ev) => writeNote(id, ev.target.value)}/>`;
}

function ExtMenu({ e, page }) {
  if (page === 'minuterie') return html`<${MinuteriePage} ids=${[e.id]} id=${`e:${e.id}`}/>`;
  if (page === 'hours') return html`<${HoursPage} hours=${S.hours[`e:${e.id}`]} onSet=${(h) => setHoursOf(`e:${e.id}`, h)} note=${L.menu.hoursNote}/>`;
  if (page === 'site') return html`<${SitePage} id=${`e:${e.id}`} names=${headOf(e.name)}/>`;
  if (page === 'move') {
    const home = groupOf(e.id)?.id;
    return html`<div class="menu-scroll">${S.groups.map((g) => html`<${Item} key=${g.id} checked=${g.id === home} onPick=${() => moveTo(e.id, g.id)}><span class="dot" data-color=${g.color}></span>${g.name}<//>`)}</div>
      <hr/><${Item} onPick=${() => addGroup([e.id])}>${L.tile.add}<//>`;
  }
  if (page === 'sees') return html`<${SeesPage} id=${e.id}/>`;
  const cost = costText(e.id);
  return html`
    <p class="menu-title">${headOf(e.name)}${cost && html`<span>${cost}</span>`}</p>
    ${S.why[e.id] && html`<p class="menu-note under">${since(e.enabled, S.why[e.id])}</p>`}
    ${e.mayDisable && html`<${SiteItem} id=${`e:${e.id}`}/>`}
    ${e.mayDisable && html`<${Item} checked=${S.stars.includes(e.id)} onPick=${() => star(e.id)}>${L.menu.star}<//>`}
    ${e.mayDisable && html`<${Item} deeper value=${minuterieLabel([e.id], `e:${e.id}`)} onPick=${go('minuterie')}>${L.menu.timer}<//>`}
    <${Item} deeper onPick=${go('move')}>${L.menu.move}<//>
    ${e.mayDisable && html`<${Item} checked=${S.locked.has(e.id)} onPick=${() => protect(e.id)}>${L.menu.protect}<//>`}
    <${Item} onPick=${() => set({ renaming: e.id })}>${L.menu.rename}<//>
    <hr/>
    ${e.enabled && e.optionsUrl && html`<${Item} onPick=${() => openOptions(e)}>${L.menu.options}<//>`}
    <${Item} deeper onPick=${go('sees')}>${L.menu.about}<//>
    ${e.mayDisable && html`<${Item} danger onPick=${() => uninstall(e.id)}>${L.menu.uninstall}<//>`}`;
}

function GroupMenu({ g, page }) {
  if (page === 'minuterie') return html`<${MinuteriePage} ids=${g.items} id=${`g:${g.id}`}/>`;
  if (page === 'hours') return html`<${HoursPage} hours=${S.hours[`g:${g.id}`]} onSet=${(h) => setHoursOf(`g:${g.id}`, h)} note=${L.menu.hoursNote}/>`;
  if (page === 'site') return html`<${SitePage} id=${`g:${g.id}`} names=${g.name}/>`;
  return html`
    <div class="swatches" role="group" aria-label=${L.menu.color}>${COLORS.map((c) => html`<button type="button" role="menuitemradio" key=${c} data-color=${c} class="swatch" aria-label=${L.colors[c]} title=${L.colors[c]} aria-checked=${String(c === g.color)} onClick=${() => editGroup(g.id, { color: c })}></button>`)}</div>
    <hr/>
    ${g.items.length > 0 && html`<${SiteItem} id=${`g:${g.id}`}/>`}
    <${Item} onPick=${() => set({ renaming: g.id })}>${L.menu.rename}<//>
    ${g.items.length > 0 && html`<${Item} deeper value=${minuterieLabel(g.items, `g:${g.id}`)} onPick=${go('minuterie')}>${L.menu.timer}<//>`}
    <${Item} stay onPick=${() => groupSooner(g.id)}>${L.menu.sooner}<//>
    ${allowed('remind') && html`<${Item} checked=${Boolean(g.remind)} onPick=${() => editGroup(g.id, { remind: !g.remind })}>${L.menu.remind}<//>`}
    ${g.id !== 'other' && html`<${Item} danger onPick=${() => removeGroup(g.id)}>${L.menu.removeGroup}<//>`}`;
}

// Hours of a mode, a group or an extension: days, a start, an end.
const toMinutes = (text) => { const [h, m] = text.split(':').map(Number); return h * 60 + m; };
const toClock = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

function HoursPage({ hours, onSet, note, children }) {
  const now = hours || { from: 540, to: 1080 };
  const time = (key) => html`<input type="time" aria-label=${L.mode[key]} value=${toClock(now[key])} onChange=${(e) => { const at = toMinutes(e.target.value); if (Number.isFinite(at)) onSet({ ...now, [key]: at }); }}/>`;
  const day = (days) => html`<${Item} key=${days} stay checked=${hours?.days === days} onPick=${() => onSet({ ...now, days })}>${L.mode.days[days]}<//>`;
  return html`<p class="menu-note">${note}</p>
    <${Choices}><${Item} checked=${!hours} onPick=${() => onSet(undefined)}>${L.mode.hoursNone}<//>
      ${['week', 'all', 'end'].map(day)}<//>
    ${hours && html`<div class="times">${time('from')} ${L.mode.to} ${time('to')}</div>`}
    ${children}`;
}

function ModeMenu({ m, page }) {
  const on = S.mode?.id === m.id;
  if (page === 'hours') return html`<${HoursPage} hours=${m.hours} onSet=${(h) => setHours(m.id, h)} note=${L.mode.hoursNote}><hr/><${Choices}><${Item} stay checked=${Boolean(m.boot)} onPick=${() => setBoot(m.id, !m.boot)}>${L.mode.boot}<//><//><//>`;
  const ends = on && S.mode.until > 0 && new Date(S.mode.until);
  return html`<p class="menu-title">${m.name}${ends && html`<span>${L.mode.until(ends.getHours() * 60 + ends.getMinutes())}</span>`}</p>
    <p class="menu-note under">${describeMode(m)}</p>
    ${on && modeChanged() && html`<${Item} onPick=${keepChanges}>${L.mode.keep}<//>`}
    <${Item} deeper value=${m.hours ? L.mode.days[m.hours.days] : m.boot ? L.mode.boot : L.mode.hoursNone} onPick=${go('hours')}>${L.mode.hours}<//>
    <${Item} stay onPick=${() => modeSooner(m.id)}>${L.menu.sooner}<//>
    <${Item} onPick=${() => set({ renaming: m.id })}>${L.menu.rename}<//>
    <${Item} danger onPick=${() => removeMode(m.id)}>${L.mode.remove}<//>`;
}

export function Menu() {
  const m = S.menu;
  const ref = useRef();
  const side = useRef();
  useLayoutEffect(() => { side.current = null; }, [m?.id]);
  useLayoutEffect(() => {
    if (!m) return undefined;
    const el = ref.current;
    // Below its button, or above if there is more room. It stays on that side from page to page, and only
    // slides as much as it has to: a menu that jumps is hard to follow.
    const place = () => {
      const { width, height } = el.getBoundingClientRect();
      const below = m.box.bottom + 6;
      const above = m.box.top - height - 6;
      const most = innerHeight - height - 8;
      side.current ??= below <= most || above < 8 ? 'below' : 'above';
      el.style.left = `${Math.max(8, Math.min(L.dir === 'rtl' ? m.box.left : m.box.right - width, innerWidth - width - 8))}px`;
      el.style.top = `${Math.max(8, Math.min(side.current === 'below' ? below : above, most))}px`;
    };
    place();
    const watch = new ResizeObserver(place); // a menu page can grow afterwards
    watch.observe(el);
    ((m.page !== 'root' && el.querySelector('[aria-checked="true"]')) || el.querySelector('button'))?.focus({ preventScroll: true });
    return () => watch.disconnect();
  }, [m?.id, m?.page]);
  useEffect(() => {
    if (!m) return undefined;
    const outside = (e) => { if (!ref.current?.contains(e.target) && !m.anchor.contains(e.target)) set({ menu: null }); };
    const close = () => set({ menu: null });
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', close);
    return () => { window.removeEventListener('pointerdown', outside, true); window.removeEventListener('resize', close); };
  }, [m?.id]);
  if (!m) return null;
  const e = m.kind === 'ext' && S.byId.get(m.id);
  const g = m.kind === 'group' && S.groups.find((x) => x.id === m.id);
  const mode = m.kind === 'mode' && allModes().find((x) => x.id === m.id);
  if (!e && !g && !mode) return null;
  const keys = (ev) => {
    if (ev.target.matches('input, select') && ev.key !== 'Escape') return;
    const items = [...ref.current.querySelectorAll('button')];
    const ahead = L.dir === 'rtl' ? -1 : 1;
    const step = { ArrowDown: 1, ArrowRight: ahead, ArrowUp: -1, ArrowLeft: -ahead }[ev.key];
    if (step) { ev.preventDefault(); items.at((items.indexOf(document.activeElement) + step) % items.length).focus(); }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); set({ menu: null }); m.anchor.focus(); }
  };
  const about = e ? headOf(e.name) : (g || mode).name;
  return html`<div class="menu" role=${WINDOWS.includes(m.page) ? 'dialog' : 'menu'} aria-label=${about} ref=${ref} onKeyDown=${keys}>
    ${e ? html`<${ExtMenu} e=${e} page=${m.page}/>` : g ? html`<${GroupMenu} g=${g} page=${m.page}/>` : html`<${ModeMenu} m=${mode} page=${m.page}/>`}
  </div>`;
}
