// The clear-out, on screen: a question per extension, then what it changed.

import { html, useEffect, useRef } from '../lib/preact.js';
import { headOf } from './classify.js';
import { CHOICES } from './declutter.js';
import { L } from './lang.js';
import { ExtIcon, Icon, Switch, costText, label } from './parts.js';
import { S, answerClear, backClear, closeClear, finishClear, groupOf, leaveClear, readsAll, reviveClear, saveSettings, uninstallAfter } from './state.js';

const ICONS = { keep: 'tick', some: 'timer', drop: 'broom' };

function Question() {
  const { ids, at, answers, busy } = S.clear;
  const T = L.clear;
  const e = S.byId.get(ids[at]);
  const g = groupOf(ids[at]);
  const buttons = useRef();
  // Arriving with the keyboard: Enter keeps the extension, the arrows go to the other answers.
  useEffect(() => { buttons.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  if (!e) return null;
  const facts = [g?.name, costText(e.id), readsAll(e) && T.everywhere].filter(Boolean);
  const chosen = Object.keys(answers).length;
  return html`<div class="clear" data-color=${g?.color}>
    <header>
      <button type="button" class="quiet" aria-label=${T.back} title=${T.back} disabled=${!at} onClick=${backClear}><${Icon} name="left" size=${17}/></button>
      <div class="progress" role="progressbar" aria-label=${T.start} aria-valuemin="0" aria-valuemax=${ids.length} aria-valuenow=${at + 1}><span>${T.at(at + 1, ids.length)}</span><i ref=${(el) => { if (el) el.style.setProperty('--done', (at + 1) / ids.length); }}></i></div>
      <button type="button" class="quiet" aria-label=${L.close} title=${L.close} onClick=${leaveClear}><${Icon} name="close" size=${16}/></button>
    </header>
    <p class="unseen" aria-live="polite">${T.at(at + 1, ids.length)}. ${T.ask(headOf(e.name))}</p>
    <div class="subject" key=${e.id}>
      <span class="plate"><${ExtIcon} e=${e} size=${60}/></span>
      <h1>${headOf(e.name)}</h1>
      ${(S.notes[e.id] || e.description) && html`<p>${S.notes[e.id] || e.description}</p>`}
      <ul>${facts.map((f, i) => html`<li key=${f}>${!i && g && html`<${Icon} name=${g.glyph} size=${15}/>`}${f}</li>`)}</ul>
    </div>
    <div class="answers" ref=${buttons} role="group" aria-label=${T.ask(headOf(e.name))}>
      <h2>${T.question}</h2>
      ${CHOICES.map((c) => html`<button type="button" key=${c} class=${answers[e.id] === c ? 'chosen' : ''} aria-pressed=${String(answers[e.id] === c)} disabled=${busy} onClick=${() => answerClear(c)}><${Icon} name=${ICONS[c]} size=${20}/>${T[c]}</button>`)}
      <p>${T.how}</p>
      <p>${T.calm}${chosen > 0 && html` <button type="button" class="link" onClick=${finishClear}>${T.stop}</button>`}</p>
    </div>
  </div>`;
}

function Result() {
  const { before, after, all, mb, closed, drop } = S.clear.done;
  const T = L.clear;
  const left = drop.map((id) => S.byId.get(id)).filter(Boolean);
  const changed = before !== after;
  return html`<div class="clear result">
    <header><span class="grow"></span><button type="button" class="quiet" aria-label=${L.close} title=${L.close} onClick=${closeClear}><${Icon} name="close" size=${16}/></button></header>
    <div class="subject" role="status">
      <img class="mascot" src="icons/128.png" alt=""/>
      ${changed ? html`<h1><span>${T.were(before)}</span> ${T.left(after)}</h1>` : html`<h1>${all ? T.all : T.same}</h1>`}
      ${(mb >= 10 || closed > 0) && html`<p>${[mb >= 10 && T.freed(mb), closed > 0 && T.closed(closed)].filter(Boolean).join(L.space)}</p>`}
    </div>
    ${left.length > 0 && html`<div class="leftovers"><h2>${T.leftovers}</h2><ul class="rows">${left.map((e) => html`<li class="row" key=${e.id}><${ExtIcon} e=${e}/><span class="name" title=${e.name}>${label(e)}</span><button type="button" class="soft" aria-label=${`${T.remove} ${label(e)}`} onClick=${() => uninstallAfter(e.id)}>${T.remove}</button></li>`)}</ul></div>`}
    <label class="next"><span>${T.newcomers}</span><${Switch} on=${S.settings.newcomers} label=${T.newcomers} onFlip=${() => saveSettings({ newcomers: !S.settings.newcomers })}/></label>
    <div class="ending"><button type="button" class="bright" onClick=${closeClear}>${T.done}</button>${changed && html`<button type="button" class="pale" onClick=${reviveClear}>${T.undo}</button>`}</div>
  </div>`;
}

export const Declutter = () => (S.clear.done ? html`<${Result}/>` : html`<${Question}/>`);
