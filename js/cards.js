// One card at a time, below the groups: what an update changed, a rule to create, the cart reminder,
// then the tips.

import { html } from '../lib/preact.js';
import { QUIET, headOf } from './classify.js';
import { L } from './lang.js';
import { MANY } from './declutter.js';
import { S, adopt, agree, allAdvice, allow, clearCount, dismiss, dropClear, forgetNewcomer, groupOf, habitHere, openClear, openDetails, openReviews, saveSettings, set, setMinuterie, toast, trust, turnOff, uninstall } from './state.js';
import { NOTICEABLE, SLOW } from './insights.js';
import { Icon } from './parts.js';
import { everywhere, rightsOf, waiting } from './rights.js';

const FOREVER = 36500;
const nameOf = (id) => headOf(S.byId.get(id)?.name || '');
// Between two equals, the lightest first.
const mb = (id) => S.costs[id]?.mb;
const weighed = (id) => (mb(id) === undefined ? nameOf(id) : `${nameOf(id)} (${L.weight(mb(id))})`);
const lightest = (ids) => [...ids].sort((a, b) => (mb(a) ?? 0) - (mb(b) ?? 0));
const close = () => set({ advice: null });
const cut = (ids) => () => { close(); return turnOff(ids); };
const hourly = (id) => async () => {
  await setMinuterie([id], 60);
  close();
  toast(L.card.hourly(nameOf(id)), [{ label: L.undo, run: () => { setMinuterie([id], 0); set({ toast: null }); } }]);
};

function heavy({ key, ids: [id], mb, ms, host }) {
  const C = L.card;
  const slow = ms >= NOTICEABLE;
  const text = C.heavyText(slow ? ms : 0, mb >= 10 ? mb : 0, slow ? host : '');
  if (groupOf(id)?.remind && !S.settings.remind) {
    return { icon: 'piggy', title: C.heavy(nameOf(id), slow ? 1 : 0), text: `${text} ${C.heavyCart}`, actions: [{ label: C.cutRemind, main: true, run: async () => { await cut([id])(); await allow('remind', true); } }, { label: C.leave, run: () => dismiss(key) }] };
  }
  return { icon: 'bolt', title: C.heavy(nameOf(id), ms >= SLOW ? 2 : 0), text, actions: [{ label: C.cut, main: true, run: cut([id]) }, { label: C.hour, run: hourly(id) }, { label: L.menu.seesLimit, run: () => { dismiss(key, 30); openDetails(id); } }] };
}

// An extension has new permissions, or asks for some: the most important first.
function news() {
  const now = Date.now();
  for (const e of S.exts.filter((x) => x.enabled && x.mayDisable && S.alerts[x.id])) {
    const added = S.alerts[e.id].added.filter((r) => rightsOf(e).includes(r));
    if (added.length) return { kind: 'gained', key: `gained:${e.id}`, ids: [e.id], added, at: S.alerts[e.id].at };
  }
  const asks = S.exts.find((e) => waiting(e) && !(S.dismissed[`asks:${e.id}:${e.version}`] > now));
  return asks ? { kind: 'asks', key: `asks:${asks.id}:${asks.version}`, ids: [asks.id] } : null;
}
// What deserves a dot on the bottom button.
export const isNews = (a) => ['gained', 'asks', 'habit'].includes(a?.kind);
const andNext = (act) => async () => { await act(); set({ advice: news() }); };

// Installed lately. Only if you asked to be asked.
function newcomer() {
  const e = S.settings.newcomers && S.exts.find((x) => S.newcomers[x.id] && x.enabled && x.mayDisable && !QUIET.has(groupOf(x.id)?.id));
  return e ? { kind: 'newcomer', key: `newcomer:${e.id}`, ids: [e.id] } : null;
}

const CARDS = {
  newcomer: ({ ids: [id] }) => {
    const done = () => forgetNewcomer(id);
    const now = async () => { await done(); await hourly(id)(); };
    const stop = async () => { await saveSettings({ newcomers: false }); await done(); };
    return { icon: 'puzzle', title: L.card.newcomer(nameOf(id)), text: L.card.newcomerText(groupOf(id)?.name, everywhere(S.byId.get(id))), shut: done, actions: [{ label: L.card.always, main: true, run: done }, { label: L.clear.some, run: now }, { label: L.card.stopAsking, run: stop }] };
  },
  // Chrome hides the newcomers behind a puzzle piece, where they are soon forgotten.
  pin: ({ key }) => ({ icon: 'pin', title: L.card.pin, text: L.card.pinText, shut: () => dismiss(key, FOREVER), actions: [] }),
  clear: () => ({
    icon: 'broom', shut: dropClear,
    ...(S.halfway ? { title: L.clear.paused, text: L.clear.halfway(Object.keys(S.halfway).length) } : { title: L.clear.offer(S.exts.filter((e) => e.enabled).length), text: L.clear.offerText(clearCount()) }),
    actions: [{ label: S.halfway ? L.clear.resume : L.clear.start, main: true, run: openClear }, { label: L.card.thanks, run: dropClear }],
  }),
  gained: ({ ids: [id], added, at }) => {
    const can = added.map((r) => L.rights[r](everywhere(S.byId.get(id))));
    const cutIt = andNext(async () => { await trust(id); await turnOff([id]); });
    return { icon: 'key', title: L.card.gained(nameOf(id)), text: L.card.gainedText(L.both(can), (Date.now() - at) / 86400000), shut: andNext(() => trust(id)), actions: [{ label: L.card.cut, main: true, run: cutIt }, { label: L.card.trust, run: andNext(() => trust(id)) }] };
  },
  asks: ({ key, ids: [id] }) => ({ icon: 'key', title: L.card.asks(nameOf(id)), text: L.card.asksText, actions: [{ label: L.card.asksSee, main: true, run: andNext(() => agree(id)) }, { label: L.card.asksLeave, run: andNext(() => dismiss(key, FOREVER)) }] }),
  habit: (a) => ({ icon: 'pin', title: L.card.habit(a.on, a.name), text: L.card.habitText(a.n, a.site), actions: [{ label: L.card.habitYes, main: true, run: () => adopt(a) }, { label: L.card.thanks, run: () => dismiss(a.key, FOREVER) }] }),
  heavy,
  twins: ({ ids, twin }) => ({ icon: 'scales', title: L.card.twins(ids.length, L.twins[twin]), text: L.card.twinsText(L.listOf(ids.map(weighed), 4)), actions: lightest(ids).slice(0, 3).map((keep) => ({ label: L.card.keep(nameOf(keep)), run: cut(ids.filter((x) => x !== keep)) })) }),
  stale: ({ key, ids: [id], days, mb }) => ({ icon: 'broom', title: L.card.stale(nameOf(id)), text: L.card.staleText(days, mb >= 10 ? mb : 0), actions: [{ label: L.card.yes, run: () => dismiss(key) }, { label: L.card.no, main: true, run: cut([id]) }] }),
  forgotten: ({ key, ids: [id], days }) => ({ icon: 'broom', title: L.card.forgotten(nameOf(id), Math.floor(days / 30)), text: L.card.forgottenText, actions: [{ label: L.menu.uninstall, main: true, run: () => { dismiss(key); uninstall(id); } }, { label: L.card.keepIt, run: () => dismiss(key) }] }),
  remind: ({ key }) => ({ icon: 'piggy', title: L.card.remind, text: L.card.remindText, actions: [{ label: L.card.remindYes, main: true, run: () => allow('remind', true) }, { label: L.card.thanks, run: () => dismiss(key, FOREVER) }] }),
  rate: ({ key }) => ({ icon: 'star', title: L.card.rate, text: L.card.rateText, actions: [{ label: L.card.rateYes, main: true, run: () => { dismiss(key, FOREVER); openReviews(); } }, { label: L.card.thanks, run: () => dismiss(key, FOREVER) }] }),
};

// Chosen on opening: no second tip as soon as the first one is settled.
export function pickAdvice() {
  const urgent = news() || habitHere() || newcomer();
  if (urgent) return urgent;
  // During the first two weeks, until it is closed once.
  if (S.loose && !S.dismissed.pin && Date.now() - S.since < 14 * 86400000) return { kind: 'pin', key: 'pin' };
  const shopping = S.groups.some((g) => g.remind && g.items.length);
  const [first] = allAdvice();
  if (first?.kind === 'heavy') return first;
  // Suggested for two weeks, once and for all. No answer means no.
  const asked = S.invited || Date.now();
  if (S.halfway || (clearCount() >= MANY && !(S.dismissed.clear > Date.now()) && Date.now() - asked < 14 * 86400000)) {
    if (!S.invited) chrome.storage.local.set({ invited: asked });
    return { kind: 'clear', key: 'clear' };
  }
  if (shopping && !S.settings.remind && (S.dismissed.remind || 0) < Date.now() && Object.keys(S.costs).length) return { kind: 'remind', key: 'remind' };
  if (first) return first;
  // Only once, after several good turns, and only if the extension comes from the Store.
  const known = S.wins >= 4 && Date.now() - S.since > 5 * 86400000 && !S.dismissed.rate && chrome.runtime.getManifest().update_url;
  return known ? { kind: 'rate', key: 'rate' } : null;
}

export function Card({ a }) {
  if (a.ids?.some((id) => !S.byId.has(id))) return null; // uninstalled in the meantime
  const { icon, title, text, actions, shut = () => dismiss(a.key, a.kind === 'rate' ? FOREVER : 30) } = CARDS[a.kind](a);
  return html`<aside class="card">
    <span class="card-icon"><${Icon} name=${icon} size=${22}/></span>
    <div class="card-body"><div><h2>${title}</h2><p>${text}</p></div>
      ${actions.length > 0 && html`<div class="choices">${actions.map((c) => html`<button type="button" key=${c.label} class=${c.main ? 'main' : ''} onClick=${c.run}>${c.label}</button>`)}</div>`}</div>
    <button type="button" class="quiet shut" aria-label=${['clear', 'pin'].includes(a.kind) ? L.close : L.later} title=${['clear', 'pin'].includes(a.kind) ? L.close : L.later} onClick=${shut}><${Icon} name="close" size=${13}/></button>
  </aside>`;
}
