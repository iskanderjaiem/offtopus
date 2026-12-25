// The hunt, in the popup: before it starts, while it runs, and the verdict.

import { html } from '../lib/preact.js';
import { headOf } from './classify.js';
import { questionsLeft } from './hunt.js';
import { L } from './lang.js';
import { S, answerHunt, closeHunt, set, startHunt, stopHunt } from './state.js';
import { ExtIcon, Icon } from './parts.js';

const DAY = 86400000;
const nameOf = (id) => headOf(S.byId.get(id)?.name || '?');
const Button = ({ main, onClick, children }) => html`<button type="button" class=${main ? 'bright' : 'pale'} onClick=${onClick}>${children}</button>`;

export function HuntPanel() {
  const h = S.hunt;
  const close = () => set({ hunt: null });
  const T = L.hunt;
  const frame = (icon, title, texts, buttons, leave) => html`<section class="heat hunt" role="status">
    ${icon}<h1>${title}</h1>${texts.filter(Boolean).map((t) => html`<p key=${t}>${t}</p>`)}
    <div class="hunt-choices">${buttons}</div>
    ${leave && html`<button type="button" class="quiet leave" aria-label=${L.close} title=${L.close} onClick=${leave}><${Icon} name="close" size=${15}/></button>`}
  </section>`;
  const mascot = html`<img class="mascot" src="icons/128.png" alt=""/>`;

  if (h.stage === 'intro') return frame(mascot, T.title, [T.text, T.warn], html`<${Button} main onClick=${() => startHunt()}>${T.start}<//>`, close);
  if (!h.ready) return frame(mascot, T.loading, [], html`<${Button} onClick=${stopHunt}>${T.stop}<//>`);
  if (h.stage === 'innocent') {
    const again = h.spared?.length > 0;
    return frame(mascot, T.innocent, [T.innocentText], html`<${Button} main onClick=${() => closeHunt('back')}>${T.ok}<//>
      ${again && html`<${Button} onClick=${async () => { const { spared } = h; await closeHunt('back'); await startHunt(spared); }}>${T.more(L.listOf(h.spared.map(nameOf), 2))}<//>`}`);
  }
  if (h.stage === 'guilty') {
    const n = h.found.length;
    const days = n === 1 ? (Date.now() - (S.fresh[h.found[0]] || 0)) / DAY : 99;
    const icons = html`<span class="hunt-icons">${h.found.map((id) => S.byId.has(id) && html`<${ExtIcon} key=${id} e=${S.byId.get(id)} size=${44}/>`)}</span>`;
    return frame(icons, T.guilty(L.listOf(h.found.map(nameOf))), [T.guiltyText(n), days < 15 && T.changed(days)], html`
      <${Button} main onClick=${() => closeHunt('site')}>${T.never(h.host)}<//>
      <${Button} onClick=${() => closeHunt('off')}>${T.off}<//>
      <${Button} onClick=${() => closeHunt('back')}>${T.back(n)}<//>
      ${h.kept.length > 0 && html`<button type="button" class="link" onClick=${() => answerHunt(false)}>${T.still}</button>`}`);
  }
  return frame(mascot, T.ask, [`${T.paused(h.off.length)}${L.space}${T.left(questionsLeft(h))}`], html`
    <${Button} main onClick=${() => answerHunt(true)}>${T.yes}<//><${Button} onClick=${() => answerHunt(false)}>${T.no}<//>
    <button type="button" class="link" onClick=${stopHunt}>${T.stop}</button>`);
}
