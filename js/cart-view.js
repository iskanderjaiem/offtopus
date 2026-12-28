// In the cart: turn cashback on before paying.

import { html, useState } from '../lib/preact.js';
import { update } from './store.js';
import { L } from './lang.js';
import { S, set, tell } from './state.js';
import { ExtIcon, Icon, Switch, label } from './parts.js';

async function leave(patch) {
  if (patch) await update('shops', (shops) => { shops[S.cart.shop] = { ...shops[S.cart.shop], ...patch }; return shops; });
  await chrome.storage.session.remove('cart');
  await chrome.action.setBadgeText({ text: '', tabId: S.cart.tabId }).catch(() => {});
}

// In the normal popup, one line above the groups. The offer is one click away.
export function CartLine() {
  const { shop, stage } = S.cart;
  const skip = async () => { await leave(); set({ cart: null }); };
  return html`<div class="cart-line">
    <button type="button" onClick=${() => set({ view: 'cart', menu: null, toast: null })}><${Icon} name="piggy" size=${24}/><span><small>${L.cart.where(stage === 'cart', shop)}</small>${L.cart.title}</span></button>
    <button type="button" class="quiet shut" aria-label=${L.cart.skip} title=${L.cart.skip} onClick=${skip}><${Icon} name="close" size=${13}/></button>
  </div>`;
}

export function CartView() {
  const { shop, stage, ids, tabId } = S.cart;
  const usual = S.shops[shop]?.ids;
  const exts = ids.map((id) => S.byId.get(id)).filter(Boolean);
  const [picked, pick] = useState(() => new Set(usual?.some((id) => ids.includes(id)) ? usual.filter((id) => ids.includes(id)) : ids));
  const flip = (id) => { const next = new Set(picked); if (!next.delete(id)) next.add(id); pick(next); };
  const [always, setAlways] = useState(false);
  const go = async () => {
    const chosen = [...picked];
    if (always) await tell('pin', { site: shop, keys: chosen.map((id) => `e:${id}`), only: false, here: true });
    else await tell('apply', { steps: [{ on: true, ids: chosen, minutes: 60 }], by: 'cart' });
    await leave({ ids: chosen });
    await chrome.tabs.reload(tabId).catch(() => {});
    window.close();
  };
  const later = async (never) => { await leave(never ? { never: true } : null); window.close(); set({ view: 'home', cart: null }); };
  return html`<div class="cart">
    <header><span class="big" aria-hidden="true"><${Icon} name="piggy" size=${150}/></span>
      <p>${L.cart.where(stage === 'cart', shop)}</p>
      <h1>${L.cart.title}</h1></header>
    <ul class="rows">${exts.map((e) => html`<li class=${`row${picked.has(e.id) ? ' on' : ''}`} key=${e.id} data-color="ambre">
      <${ExtIcon} e=${e} size=${32}/><span class="name">${label(e)}<span class="from">${usual?.includes(e.id) ? L.cart.usual : L.cart.fresh}</span></span>
      <${Switch} on=${picked.has(e.id)} label=${L.cart.on(label(e))} onFlip=${() => flip(e.id)}/></li>`)}
      <li class="row on always"><span class="name">${L.cart.always(shop)}<span class="from">${L.cart.alwaysText}</span></span><${Switch} on=${always} label=${L.cart.always(shop)} onFlip=${() => setAlways(!always)}/></li></ul>
    <div class="cart-foot">
      <button type="button" class="main large" disabled=${!picked.size} onClick=${go}>${L.cart.go}</button>
      <div class="pair"><button type="button" onClick=${() => later(false)}>${L.cart.skip}</button><button type="button" onClick=${() => later(true)}>${L.cart.never}</button></div>
      <p>${L.cart.end(picked.size, always)}</p>
    </div>
  </div>`;
}
