// Favorites: one press each, without opening their group. The row only exists if you chose some.

import { html } from '../lib/preact.js';
import { headOf } from './classify.js';
import { L } from './lang.js';
import { ExtIcon, label, openMenu } from './parts.js';
import { S, flipExtension, groupOf } from './state.js';

export function Stars() {
  const exts = S.stars.map((id) => S.byId.get(id)).filter(Boolean);
  if (!exts.length) return null;
  const menu = (e) => (ev) => { ev.preventDefault(); openMenu(ev, 'ext', e.id); };
  return html`<div class="stars" role="group" aria-label=${L.star}>
    ${exts.map((e) => html`<button type="button" role="switch" key=${e.id} class=${`star${e.enabled ? ' on' : ''}`} data-color=${groupOf(e.id)?.color} aria-checked=${String(e.enabled)}
      aria-label=${label(e)} title=${L.row.flip(e.enabled, headOf(e.name))} disabled=${e.enabled ? !e.mayDisable : e.mayEnable === false} onClick=${() => flipExtension(e)} onContextMenu=${menu(e)}><${ExtIcon} e=${e} size=${22}/></button>`)}
  </div>`;
}
