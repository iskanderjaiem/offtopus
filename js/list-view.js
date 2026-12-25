// A pasted list of extensions: the missing ones first, with a button to get each of them.

import { html, useState } from '../lib/preact.js';
import { L } from './lang.js';
import { ExtIcon, Icon } from './parts.js';
import { S, openStore, set } from './state.js';
import { Row } from './tiles.js';

function Missing({ e }) {
  const [asked, ask] = useState(false);
  // In a tab behind this one: the list stays open for the next one.
  const get = () => { ask(true); openStore(e.id, true); };
  return html`<li class="row on"><${ExtIcon} e=${{ name: e.name || '?' }}/><span class="name">${e.name || e.id}</span>
    <button type="button" class="soft" aria-label=${`${L.list.get} ${e.name}`} onClick=${get}>${asked ? L.list.opened : L.list.get}</button></li>`;
}

export function ListPanel() {
  const missing = S.list.filter((e) => !S.byId.has(e.id));
  const here = S.list.filter((e) => S.byId.has(e.id));
  return html`<section class="shared" aria-label=${L.list.title(S.list.length)}>
    <header><div><h1>${L.list.title(S.list.length)}</h1><p>${L.list.missing(missing.length)}</p></div>
      <button type="button" class="quiet" aria-label=${L.close} title=${L.close} onClick=${() => set({ list: null })}><${Icon} name="close" size=${15}/></button></header>
    <ul class="rows results">${missing.map((e) => html`<${Missing} key=${e.id} e=${e}/>`)}${here.map((e) => html`<${Row} key=${e.id} e=${S.byId.get(e.id)} from/>`)}</ul>
  </section>`;
}
