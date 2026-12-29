// Modes: a row of buttons above the groups. Press once to enter, again to leave. The current one shows
// its menu, and a dot when something has changed since.

import { html, useEffect, useRef } from '../lib/preact.js';
import { attachOrder } from './drag.js';
import { L } from './lang.js';
import { S, addMode, allModes, barHidden, flipMode, modeChanged, modesHere, orderModes, renameMode, set } from './state.js';
import { Icon, Rename, openMenu } from './parts.js';

function Chip({ m }) {
  const on = S.mode?.id === m.id;
  const dirty = on && modeChanged();
  const ref = useRef();
  // The current mode stays visible, even when the row scrolls.
  useEffect(() => { if (on) ref.current.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [on, S.renaming]);
  if (S.renaming === m.id) return html`<span ref=${ref} class="chip-mode editing"><${Icon} name=${m.glyph} size=${16}/><${Rename} value=${m.name} max=${24} label=${L.mode.rename} onSave=${(name) => name && name !== m.name && renameMode(m, name)}/></span>`;
  const hint = `${on ? L.mode.leave(m.name) : L.mode.enter(m.name)}${dirty ? ` (${L.mode.changed})` : ''}`;
  const menu = (e) => { e.preventDefault(); openMenu(e, 'mode', m.id); };
  return html`<span ref=${ref} class=${`chip-mode${on ? ' on' : ''}${S.drag?.kind === 'mode' && S.drag.id === m.id ? ' moving' : ''}`} data-id=${m.id} onContextMenu=${menu}>
    <button type="button" class="enter" aria-pressed=${String(on)} title=${hint} aria-label=${hint} onClick=${() => flipMode(m)}><${Icon} name=${m.glyph} size=${16}/>${m.name}${dirty && html`<i class="dirty"></i>`}</button>
    ${on && html`<button type="button" class=${`more${S.menu?.id === m.id ? ' open' : ''}`} aria-label=${L.mode.more(m.name)} aria-haspopup="menu" onClick=${(e) => openMenu(e, 'mode', m.id)}><${Icon} name="more" size=${17}/></button>`}
  </span>`;
}

export function Modes() {
  const here = new Set(modesHere().map((m) => m.id));
  const list = (S.drag?.modes || allModes()).filter((m) => here.has(m.id));
  const ref = useRef();
  useEffect(() => ref.current && attachOrder(ref.current, {
    layout: allModes,
    enabled: () => !S.renaming,
    preview: (id, modes) => set({ drag: { kind: 'mode', id, modes }, menu: null }),
    commit: async (modes) => { await orderModes(modes); set({ drag: null }); },
    cancel: () => set({ drag: null }),
  }), [S.exts.length < 3]);
  if (S.exts.length < 3) return null;
  const away = barHidden();
  return html`<div class="modes" ref=${ref} role="group" aria-label=${L.mode.title}>
    ${list.map((m) => html`<${Chip} key=${m.id} m=${m}/>`)}
    <button type="button" class="add-mode" aria-label=${L.mode.add} title=${L.mode.addHint} onClick=${() => { set({ menu: null }); addMode(); }}><${Icon} name="plus" size=${14}/>${list.length < (away ? 3 : 4) && L.mode.label}</button>
    ${away && html`<button type="button" class="quiet find" aria-label=${L.bar.label} title=${L.bar.hint} onClick=${() => set({ find: true })}><${Icon} name="search" size=${18}/></button>`}
  </div>`;
}
