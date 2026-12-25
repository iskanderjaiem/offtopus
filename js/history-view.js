// The history, on screen: one line per gesture, with a button to go back to just before it.

import { html, useEffect } from '../lib/preact.js';
import { headOf } from './classify.js';
import { L } from './lang.js';
import { ExtIcon, Icon } from './parts.js';
import { S, allModes, forgetPast, goBackTo, openStore } from './state.js';
import { causeOf, dayOf, when } from './words.js';

const GLYPH = { new: 'plus', updated: 'again', gone: 'close', timer: 'timer', hours: 'timer', site: 'pin', leave: 'pin', clear: 'broom', cart: 'cart', hunt: 'detective', undo: 'back', back: 'back' };
const nameOf = (id) => headOf(S.byId.get(id)?.name || S.names[id]?.name || '?');
const listOf = (ids) => L.listOf(ids.map(nameOf), ids.length > 3 ? 2 : 3);

function what(line) {
  if (line.ids) return L.past[line.by](listOf(line.ids));
  const named = line.group === '*' ? L.past.everything : S.groups.find((g) => g.id === line.group)?.name;
  return [line.on.length && L.past.on(named || listOf(line.on)), line.off.length && L.past.off(named || listOf(line.off))].filter(Boolean).join(L.stop);
}

function Line({ line }) {
  const ids = line.ids || [...line.on, ...line.off];
  const only = ids.length === 1 && S.byId.get(ids[0]);
  const lost = line.by === 'gone' && ids.find((id) => !S.byId.has(id) && S.names[id]?.store);
  const group = S.groups.find((g) => g.id === line.group);
  const glyph = group?.glyph || GLYPH[line.by] || allModes().find((m) => m.name === line.name)?.glyph || 'power';
  return html`<li class=${`row${line.on?.length || line.by === 'updated' || line.by === 'new' ? ' on lit' : ''}`} data-color=${group?.color || 'ardoise'}>
    ${only ? html`<${ExtIcon} e=${only}/>` : html`<span class="chip small"><${Icon} name=${glyph} size=${15}/></span>`}
    <span class="name" title=${ids.map(nameOf).join('\n')}>${what(line)}<span class="from">${L.capital(`${when(line.at)}${line.ids ? '' : `${L.comma}${causeOf(line)}`}`)}</span></span>
    ${lost && html`<button type="button" class="soft" onClick=${() => openStore(lost)}>${L.past.again}</button>`}
    ${!line.ids && html`<button type="button" class="quiet" aria-label=${`${L.past.restore}: ${what(line)}`} title=${L.past.restore} onClick=${() => goBackTo(line.at)}><${Icon} name="back" size=${16}/></button>`}
  </li>`;
}

export function HistoryView() {
  const days = Map.groupBy(S.past || [], (line) => dayOf(line.at));
  useEffect(() => { document.querySelector('main').scrollTop = 0; }, []);
  return html`<div class="settings past">
    <h1>${L.past.title}</h1>
    ${!days.size && html`<p class="empty">${L.past.empty}</p>`}
    ${[...days].map(([day, lines]) => html`<section key=${day}><h2>${L.capital(day)}</h2><ul class="rows results">${lines.map((line) => html`<${Line} key=${line.at} line=${line}/>`)}</ul></section>`)}
    <p class="past-note">${L.past.note}${days.size > 0 && html` <button type="button" class="link" onClick=${forgetPast}>${L.past.forget}</button>`}</p>
  </div>`;
}
