// Small shared pieces: icons, switch, message, menu.

import { html, useEffect, useLayoutEffect, useRef, useState } from '../lib/preact.js';
import { COLORS, headOf, keepsTabs } from './classify.js';
import { GLYPHS } from './glyphs.js';
import { NOTICEABLE } from './insights.js';
import { L } from './lang.js';
import { everywhere, rightsOf } from './rights.js';
import { S, addGroup, allModes, allowed, describeMode, editGroup, groupOf, holdToast, keepChanges, modeChanged, moveTo, openDetails, openOptions, protect, removeGroup, removeMode, ruleHere, set, setHours, setMinuterie, setRule, siteHere, startWeighing, uninstall } from './state.js';

export const Icon = ({ name, size = 18 }) => html`<svg class="icon" width=${size} height=${size} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d=${GLYPHS[name] || GLYPHS.star}/></svg>`;

export const Switch = ({ on, partial, label, disabled, onFlip }) => html`
  <button type="button" role="switch" class=${`switch${partial ? ' partial' : ''}`} aria-checked=${String(Boolean(on))} aria-label=${label} title=${label} disabled=${disabled} onClick=${onFlip}><i></i></button>`;

export const ExtIcon = ({ e, size = 26 }) => {
  const url = e.icons?.length ? e.icons.reduce((a, b) => (Math.abs(b.size - 64) < Math.abs(a.size - 64) ? b : a)).url : null;
  return url ? html`<img class="ext-icon" src=${url} width=${size} height=${size} alt="" draggable=${false}/>` : html`<span class="ext-icon none" aria-hidden="true">${e.name.trim()[0]}</span>`;
};

// Short name, unless two extensions share it.
export const label = (e) => (S.exts.some((x) => x !== e && headOf(x.name) === headOf(e.name)) ? e.name : headOf(e.name));

export function costText(id) {
  const c = S.costs[id];
  if (c?.mb === undefined) return '';
  return c.ms >= NOTICEABLE ? `${L.weight(c.mb)}, +${L.seconds(c.ms)}` : L.weight(c.mb);
}

// A name you change in place. Enter keeps it, Escape drops it.
export function Rename({ value, label: title, max, onSave }) {
  const ref = useRef();
  useEffect(() => { ref.current.focus(); ref.current.select(); }, []);
  const done = useRef(false);
  const end = (keep) => { if (done.current) return; done.current = true; set({ renaming: null }); if (keep) onSave(ref.current.value.trim()); };
  const keys = (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); end(true); } if (e.key === 'Escape') { e.preventDefault(); end(false); } };
  return html`<input ref=${ref} class="rename" value=${value} maxlength=${max} aria-label=${title} title=${title} onBlur=${() => end(true)} onKeyDown=${keys}/>`;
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
const minuterieLabel = (ids) => {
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

function MinuteriePage({ ids }) {
  const current = new Set(ids.map((id) => S.minuteries[id] || 0));
  const is = (m) => current.size === 1 && current.has(m);
  return html`<p class="menu-note">${L.menu.timerNote}</p>
    <${Item} checked=${is(0)} onPick=${() => setMinuterie(ids, 0)}>${L.menu.timerNone}<//>
    ${MINUTES.map((m) => html`<${Item} key=${m} checked=${is(m)} onPick=${() => setMinuterie(ids, m)}>${L.menu.after(m)}<//>`)}`;
}

const SiteItem = ({ id }) => siteHere() && html`<${Item} deeper value=${L.site[ruleHere(id)]} onPick=${go('site')}>${L.site.menu(siteHere())}<//>`;

function SitePage({ id, names }) {
  const rule = ruleHere(id);
  const pick = (wanted) => () => { if (rule !== wanted) setRule(id, names, wanted); };
  return html`<p class="menu-note">${L.site.note}</p>
    <${Item} checked=${!rule} onPick=${pick(null)}>${L.site.none}<//>
    <${Item} checked=${rule === 'on'} onPick=${pick('on')}>${L.site.always}<//>
    <${Item} checked=${rule === 'off'} onPick=${pick('off')}>${L.site.never}<//>`;
}

// What Chrome says about an extension's permissions, in its own words, then what it does not say.
const capital = (text) => text[0].toLocaleUpperCase(L.code) + text.slice(1);
function SeesPage({ id }) {
  const e = S.byId.get(id);
  const [list, setList] = useState(null);
  useEffect(() => { chrome.management.getPermissionWarningsById(id).then(setList, () => setList([])); }, [id]);
  if (!list) return null;
  const all = [...list, ...rightsOf(e).map((r) => capital(L.rights[r](everywhere(e))))];
  return html`${all.length ? html`<ul class="sees">${all.map((text) => html`<li key=${text}>${text}</li>`)}</ul>` : html`<p class="menu-note">${L.menu.seesNothing}</p>`}
    <hr/><${Item} onPick=${() => openDetails(id)}>${L.menu.seesLimit}<//>`;
}

function ExtMenu({ e, page }) {
  if (page === 'minuterie') return html`<${MinuteriePage} ids=${[e.id]}/>`;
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
    ${e.mayDisable && html`<${SiteItem} id=${`e:${e.id}`}/>`}
    ${e.enabled && e.mayDisable && !keepsTabs(e) && html`<${Item} onPick=${() => startWeighing([e.id])}>${L.menu.weigh}<//>`}
    ${e.mayDisable && html`<${Item} deeper value=${minuterieLabel([e.id])} onPick=${go('minuterie')}>${L.menu.timer}<//>`}
    <${Item} deeper onPick=${go('move')}>${L.menu.move}<//>
    ${e.mayDisable && html`<${Item} checked=${S.locked.has(e.id)} onPick=${() => protect(e.id)}>${L.menu.protect}<//>`}
    <${Item} onPick=${() => set({ renaming: e.id })}>${L.menu.rename}<//>
    <hr/>
    ${e.enabled && e.optionsUrl && html`<${Item} onPick=${() => openOptions(e)}>${L.menu.options}<//>`}
    <${Item} deeper onPick=${go('sees')}>${L.menu.sees}<//>
    ${e.mayDisable && html`<${Item} danger onPick=${() => uninstall(e.id)}>${L.menu.uninstall}<//>`}`;
}

function GroupMenu({ g, page }) {
  if (page === 'minuterie') return html`<${MinuteriePage} ids=${g.items}/>`;
  if (page === 'site') return html`<${SitePage} id=${`g:${g.id}`} names=${g.name}/>`;
  return html`
    <div class="swatches" role="group" aria-label=${L.menu.color}>${COLORS.map((c) => html`<button type="button" key=${c} data-color=${c} class="swatch" aria-label=${L.colors[c]} title=${L.colors[c]} aria-pressed=${String(c === g.color)} onClick=${() => editGroup(g.id, { color: c })}></button>`)}</div>
    <hr/>
    ${g.items.length > 0 && html`<${SiteItem} id=${`g:${g.id}`}/>`}
    <${Item} onPick=${() => set({ renaming: g.id })}>${L.menu.rename}<//>
    ${g.items.length > 0 && html`<${Item} deeper value=${minuterieLabel(g.items)} onPick=${go('minuterie')}>${L.menu.timer}<//>`}
    ${allowed('remind') && html`<${Item} checked=${Boolean(g.remind)} onPick=${() => editGroup(g.id, { remind: !g.remind })}>${L.menu.remind}<//>`}
    ${g.id !== 'other' && html`<${Item} danger onPick=${() => removeGroup(g.id)}>${L.menu.removeGroup}<//>`}`;
}

// Schedule of a mode: days, a start, an end.
const toMinutes = (text) => { const [h, m] = text.split(':').map(Number); return h * 60 + m; };
const toClock = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

function HoursPage({ m }) {
  const now = m.hours || { from: 540, to: 1080 };
  const time = (key) => html`<input type="time" aria-label=${L.mode[key]} value=${toClock(now[key])} onChange=${(e) => { const at = toMinutes(e.target.value); if (Number.isFinite(at)) setHours(m.id, { ...now, [key]: at }); }}/>`;
  const day = (days) => html`<${Item} key=${days} stay checked=${m.hours?.days === days} onPick=${() => setHours(m.id, { ...now, days })}>${L.mode.days[days]}<//>`;
  return html`<p class="menu-note">${L.mode.hoursNote}</p>
    <${Item} checked=${!m.hours} onPick=${() => setHours(m.id, undefined)}>${L.mode.hoursNone}<//>
    ${['week', 'all', 'end'].map(day)}
    ${m.hours && html`<div class="times">${time('from')} ${L.mode.to} ${time('to')}</div>`}`;
}

function ModeMenu({ m, page }) {
  const on = S.mode?.id === m.id;
  if (page === 'hours') return html`<${HoursPage} m=${m}/>`;
  const ends = on && S.mode.until > 0 && new Date(S.mode.until);
  return html`<p class="menu-title">${m.name}${ends && html`<span>${L.mode.until(ends.getHours() * 60 + ends.getMinutes())}</span>`}</p>
    <p class="menu-note under">${describeMode(m)}</p>
    ${on && modeChanged() && html`<${Item} onPick=${keepChanges}>${L.mode.keep}<//>`}
    <${Item} deeper value=${m.hours ? L.mode.days[m.hours.days] : L.mode.hoursNone} onPick=${go('hours')}>${L.mode.hours}<//>
    <${Item} onPick=${() => set({ renaming: m.id })}>${L.menu.rename}<//>
    <${Item} danger onPick=${() => removeMode(m.id)}>${L.mode.remove}<//>`;
}

export function Menu() {
  const m = S.menu;
  const ref = useRef();
  useLayoutEffect(() => {
    if (!m) return undefined;
    const el = ref.current;
    const place = () => {
      const { width, height } = el.getBoundingClientRect();
      const left = Math.max(8, Math.min(m.box.right - width, innerWidth - width - 8));
      const below = m.box.bottom + 6;
      el.style.left = `${left}px`;
      el.style.top = `${below + height <= innerHeight - 8 ? below : Math.max(8, Math.min(m.box.top - height - 6, innerHeight - height - 8))}px`;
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
    if (ev.target.matches('input') && ev.key !== 'Escape') return;
    const items = [...ref.current.querySelectorAll('button')];
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    if (step) { ev.preventDefault(); items.at((items.indexOf(document.activeElement) + step) % items.length).focus(); }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); set({ menu: null }); m.anchor.focus(); }
  };
  return html`<div class="menu" role="menu" ref=${ref} onKeyDown=${keys}>
    ${e ? html`<${ExtMenu} e=${e} page=${m.page}/>` : g ? html`<${GroupMenu} g=${g} page=${m.page}/>` : html`<${ModeMenu} m=${mode} page=${m.page}/>`}
  </div>`;
}
