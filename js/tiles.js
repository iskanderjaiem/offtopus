// Groups: a tile to press, which opens to show its extensions.

import { html, useEffect, useRef } from '../lib/preact.js';
import { headOf, keepsTabs, normalize } from './classify.js';
import { L } from './lang.js';
import { IS_POPUP, S, TIPS, addGroup, answerTo, catalog, editGroup, flipExtension, flipGroup, groupOf, prepare, read, rename, ruleHere, saveGroups, sawTip, set, siteHere, turnsOff } from './state.js';
import { attachDrag } from './drag.js';
import { ExtIcon, Icon, Rename, Switch, costText, label, openMenu } from './parts.js';
import { waiting } from './rights.js';
import { timeLeft } from './words.js';

function Pin({ id }) {
  const rule = ruleHere(id);
  return rule && html`<span class=${`pin ${rule}`} title=${L.site.pin(rule, siteHere())}><${Icon} name="pin" size=${12}/></span>`;
}

export function Row({ e, from, only }) {
  const timer = S.timers[e.id];
  const g = from && groupOf(e.id);
  const about = [S.notes[e.id], e.real || e.name, e.version, e.description].filter(Boolean).join('\n');
  return html`<li class=${`row${e.enabled ? ' on' : ''}${S.drag?.kind === 'ext' && S.drag.id === e.id ? ' moving' : ''}`} data-id=${e.id} data-color=${g?.color}>
    <${ExtIcon} e=${e}/>
    ${S.renaming === e.id ? html`<span class="name"><${Rename} value=${e.name} max=${40} label=${L.row.rename} onSave=${(name) => rename(e.id, name)}/></span>`
      : html`<span class="name" title=${about}>${label(e)}${g && html`<span class="from">${g.name}</span>`}</span>`}
    ${only && html`<kbd>${L.bar.enter}</kbd>`}
    <${Pin} id=${`e:${e.id}`}/>
    ${S.locked.has(e.id) && html`<span class="note" title=${keepsTabs(e) ? L.row.lockedTabs : L.row.locked}><${Icon} name="lock" size=${14}/></span>`}
    ${timer ? html`<span class="note" title=${timer.on ? L.row.wakes : L.row.sleeps}><${Icon} name="timer" size=${14}/>${timeLeft(timer.at)}</span>`
      : html`<span class="note">${e.enabled ? costText(e.id) : waiting(e) ? L.row.asks : S.held[e.id] === 'off' ? L.row.held : L.row.off}</span>`}
    <button type="button" class=${`quiet more${S.menu?.id === e.id ? ' open' : ''}`} aria-label=${L.row.more(e.name)} aria-haspopup="menu" onClick=${(ev) => openMenu(ev, 'ext', e.id)}><${Icon} name="more"/></button>
    <${Switch} on=${e.enabled} disabled=${e.enabled ? !e.mayDisable : e.mayEnable === false}
      label=${e.mayDisable ? L.row.flip(e.enabled, headOf(e.name)) : L.row.managed(headOf(e.name))} onFlip=${() => flipExtension(e)}/>
  </li>`;
}

// Closed tile: the icons show what it contains and what is running. They can be dragged too.
function Minis({ exts }) {
  const room = exts.length > 5 ? 4 : 5;
  const order = [...exts].sort((a, b) => b.enabled - a.enabled);
  if (!exts.length) return html`<span class="sub">${L.tile.empty}</span>`;
  const [only, ...others] = exts;
  return html`<span class="minis">${order.slice(0, room).map((e) => html`<span class=${`mini${e.enabled ? ' on' : ''}${S.drag?.id === e.id ? ' moving' : ''}`} key=${e.id} data-id=${e.id} title=${label(e)}><${ExtIcon} e=${e} size=${16}/></span>`)}
    ${exts.length > room && html`<span class="sub">+${exts.length - room}</span>`}
    ${!others.length && html`<span class="sub only">${label(only)}</span>`}</span>`;
}

// Nothing else on screen says that extensions can be moved.
let tipping = false;
function DragTip() {
  useEffect(() => { if (!tipping) { tipping = true; sawTip(); } }, []);
  return html`<p class="tip">${L.tile.tip}</p>`;
}

// A name too long for its tile shows in full under the mouse.
const inFull = ({ currentTarget: el }) => { el.title = el.scrollWidth > el.clientWidth ? el.textContent : ''; };

function Tile({ g }) {
  const all = g.items.map((id) => S.byId.get(id)).filter(Boolean);
  const on = all.filter((e) => e.enabled).length;
  const open = S.drag?.kind === 'group' ? false : IS_POPUP ? S.open === g.id : all.length > 0;
  const moving = S.drag?.kind === 'group' && S.drag.id === g.id;
  const aimed = S.drag?.kind === 'ext' && !S.drag.onNew && !open && g.items.includes(S.drag.id);
  const flip = () => { if (IS_POPUP) set({ open: S.open === g.id ? null : g.id, menu: null }); };
  const ref = useRef();
  useEffect(() => { if (open && IS_POPUP) ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [open]);
  return html`<section ref=${ref} class=${`group${on ? ' lit' : ''}${open ? ' open' : ''}${moving ? ' moving' : ''}${aimed ? ' aimed' : ''}`} data-id=${g.id} data-color=${g.color}>
    <div class="head">
      <span class="chip"><${Icon} name=${g.glyph} size=${20}/><${Pin} id=${`g:${g.id}`}/></span>
      <div class="label">
        ${S.renaming === g.id ? html`<${Rename} value=${g.name} max=${24} label=${L.tile.rename} onSave=${(name) => name && name !== g.name && editGroup(g.id, { name })}/>` : html`<h2 onMouseEnter=${inFull}>${IS_POPUP ? html`<button type="button" class="opener" aria-expanded=${String(open)} onMouseEnter=${inFull} onClick=${flip}>${g.name}</button>` : g.name}</h2>`}
        ${open ? html`<span class="sub">${L.tile.count(on, all.length)}</span>` : html`<${Minis} exts=${all}/>`}
      </div>
      ${(open || !all.length) && html`<button type="button" class=${`quiet more${S.menu?.id === g.id ? ' open' : ''}`} aria-label=${L.tile.more(g.name)} aria-haspopup="menu" onClick=${(ev) => openMenu(ev, 'group', g.id)}><${Icon} name="more"/></button>`}
      <${Switch} on=${on > 0} partial=${on > 0 && on < all.length} disabled=${!all.length}
        label=${turnsOff(g) ? L.tile.off(g.name, on, all.length) : L.tile.on(g.name)} onFlip=${() => flipGroup(g)}/>
    </div>
    ${open && html`<ul class="rows">${all.map((e) => html`<${Row} key=${e.id} e=${e}/>`)}</ul>`}
    ${open && IS_POPUP && (tipping || S.tips < TIPS) && html`<${DragTip}/>`}
  </section>`;
}

export function Tiles({ scroller }) {
  const ref = useRef();
  useEffect(() => attachDrag(ref.current, scroller.current, {
    layout: () => S.groups,
    enabled: () => !S.renaming,
    preview: (d) => set({ drag: { ...d, shown: S.drag?.shown || new Set(S.groups.filter((g) => g.items.length || g.mine).map((g) => g.id)) }, menu: null }),
    commit: ({ id, groups, onNew }) => { set({ drag: null }); tipping = false; sawTip(TIPS); if (onNew) addGroup([id]); else saveGroups(groups); },
    cancel: () => set({ drag: null }),
  }), []);
  const groups = (S.drag?.groups || S.groups).filter((g) => g.items.length || g.mine || S.renaming === g.id || S.drag?.shown?.has(g.id));
  // Two by two in the popup: the last button takes a whole line rather than half of one.
  const alone = IS_POPUP && groups.filter((g) => g.id !== S.open).length % 2 === 0;
  return html`<div class="tiles" ref=${ref}>
      ${groups.map((g) => html`<${Tile} key=${g.id} g=${g}/>`)}
      <button type="button" class=${`new-tile${alone ? ' alone' : ''}`} onClick=${() => addGroup()}><${Icon} name="plus" size=${15}/>${L.tile.add}</button>
    </div>
    ${S.drag?.kind === 'ext' && html`<div class=${`drop-new${S.drag.onNew ? ' over' : ''}`}>${L.tile.drop}</div>`}`;
}

// Search: a simple list. Naming a group shows everything in it.
export function matches() {
  const q = normalize(S.query);
  const named = new Set(catalog().filter((c) => c.type === 'group' && q.length > 1 && c.keys.some((k) => k.startsWith(q))).map((c) => c.id));
  // One or two letters only find the start of a word, but two Chinese characters are a word.
  const part = q.length > 2 || /[^a-z0-9 ]/.test(q) ? q : ` ${q}`;
  const called = (e) => named.has(groupOf(e.id)?.id) || ` ${normalize(e.name)} ${normalize(e.real)}`.includes(part);
  // Then those that say so in their description: “screenshot” finds an extension called something else.
  const about = (e) => q.length > 3 && normalize(`${e.description} ${S.notes[e.id] || ''}`).includes(q);
  return S.exts.filter((e) => called(e) || about(e))
    .sort((a, b) => called(b) - called(a) || b.enabled - a.enabled || label(a).localeCompare(label(b), L.code));
}

export function Results() {
  const cmd = read(S.query);
  if (cmd) {
    // Below a question, its answer. Below a command, what it will change.
    const ids = cmd.ask ? (cmd.ask === 'history' ? [] : answerTo(cmd.ask).map((e) => e.id)) : cmd.undo ? [] : prepare(cmd).flatMap((s) => s.ids);
    return ids.length ? html`<ul class="rows results">${ids.map((id) => html`<${Row} key=${id} e=${S.byId.get(id)} from/>`)}</ul>` : null;
  }
  const found = matches();
  if (!found.length) return html`<p class="empty">${L.bar.nobody(S.query.trim())}</p><p class="empty asks">${L.bar.asks}</p>`;
  return html`<ul class="rows results">${found.map((e) => html`<${Row} key=${e.id} e=${e} from only=${found.length === 1}/>`)}</ul>`;
}
