import { html, render, useEffect, useRef } from '../lib/preact.js';
import { IS_POPUP, S, askHunt, closeClear, everythingOff, flipAll, leaveClear, offerReload, onDraw, onSite, openFull, refresh, sawNews, set, toast, undoClear, undoLast } from './state.js';
import { Bar, VoicePanel, quiet, talk } from './bar.js';
import { Card, isNews, pickAdvice } from './cards.js';
import { CartView } from './cart-view.js';
import { Declutter } from './declutter-view.js';
import { Heat } from './heat.js';
import { HuntPanel } from './hunt-view.js';
import { move } from './keys.js';
import { L, NAME } from './lang.js';
import { framesOf, sum } from './measure.js';
import { Modes } from './mode-view.js';
import { Icon, Menu, Toast } from './parts.js';
import { SettingsView } from './settings-view.js';
import { Results, Tiles } from './tiles.js';

// In the popup, below the groups: the notice of the moment, then the memory.
const goBelow = () => document.querySelector('.below')?.scrollIntoView({ block: 'start', behavior: 'smooth' });

function Footer() {
  const off = everythingOff();
  if (S.view === 'settings') return html`<footer><button type="button" class="text" onClick=${() => set({ view: 'home' })}><${Icon} name="left" size=${15}/>${L.foot.back}</button></footer>`;
  return html`<footer>
    <button type="button" class="text" disabled=${!off && !S.exts.some((e) => e.enabled)} onClick=${flipAll}><${Icon} name="power" size=${17}/>${off ? L.foot.on : L.foot.off}</button>
    ${onSite() && !S.hunt && !S.weighing && html`<button type="button" class="text" title=${L.foot.brokenHint} disabled=${!S.exts.some((e) => e.enabled)} onClick=${askHunt}><${Icon} name="detective" size=${18}/>${L.foot.broken}</button>`}
    <span class="grow"></span>
    ${IS_POPUP && !S.query && !S.hunt && !S.voice && html`<button type="button" class="quiet go-below" aria-label=${isNews(S.advice) ? L.foot.news : L.heat.label} title=${isNews(S.advice) ? L.foot.news : L.heat.label} onClick=${goBelow}><${Icon} name="scales" size=${20}/>${isNews(S.advice) && html`<i></i>`}</button>`}
    ${IS_POPUP && html`<button type="button" class="quiet" aria-label=${L.foot.expand} title=${L.foot.expand} onClick=${openFull}><${Icon} name="expand"/></button>`}
    <button type="button" class="quiet" aria-label=${L.foot.settings} title=${L.foot.settings} onClick=${() => set({ view: 'settings', menu: null, toast: null })}><${Icon} name="gear" size=${20}/></button>
  </footer>`;
}

function App() {
  const scroller = useRef();
  const [weighing, urgent] = [Boolean(S.weighing), Boolean(S.hunt || S.voice)];
  const wasWeighing = useRef(false);
  // Weighing happens at the bottom: go there, and stay there for the result.
  useEffect(() => { if (weighing || wasWeighing.current) goBelow(); wasWeighing.current = weighing; }, [weighing]);
  useEffect(() => { if (urgent && scroller.current) scroller.current.scrollTop = 0; }, [urgent]);
  if (!S.ready) return null;
  if (S.view === 'cart' && S.cart) return html`<${CartView}/>`;
  if (S.view === 'clear' && S.clear) return html`<${Declutter}/><${Toast}/>`;
  const home = S.view === 'home';
  // In the popup, groups first. On the full page they are all open: nobody would find the memory below them.
  const more = home && !S.query && !S.hunt && !S.voice && html`<div class="below">
    ${IS_POPUP && !S.weighing && S.advice && html`<${Card} a=${S.advice}/>`}
    <${Heat}/>
    ${!IS_POPUP && !S.weighing && S.advice && html`<${Card} a=${S.advice}/>`}
  </div>`;
  return html`<${Bar}/>
    <main ref=${scroller}>
      ${home && S.voice && html`<${VoicePanel}/>`}
      ${home && !S.voice && !S.query && S.hunt && html`<${HuntPanel}/>`}
      ${!IS_POPUP && more}
      ${home && !S.query && html`<${Modes}/>`}
      ${home && S.query && html`<${Results}/>`}
      ${home && html`<div hidden=${Boolean(S.query)}><${Tiles} scroller=${scroller}/></div>`}
      ${IS_POPUP && more}
      ${!home && html`<${SettingsView}/>`}
      ${S.exts.length === 0 && html`<p class="empty">${L.empty}</p>`}
    </main>
    <${Toast}/>
    <${Footer}/>
    <${Menu}/>`;
}

const root = document.getElementById('app');
onDraw(() => {
  document.documentElement.classList.toggle('at-cart', S.view === 'cart');
  document.documentElement.classList.toggle('at-clear', S.view === 'clear');
  document.documentElement.lang = L.code;
  render(html`<${App}/>`, root);
});

document.documentElement.classList.toggle('popup', IS_POPUP);
const session = await chrome.storage.session.get({ weighing: null, hunt: null, cart: null, clear: null, listen: 0, intro: 0, said: null });
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
S.tab = tab ? { id: tab.id, windowId: tab.windowId, url: tab.url || '' } : null;
document.title = NAME;
await refresh();
const atCart = IS_POPUP && session.cart?.tabId === S.tab?.id && Date.now() - session.cart.at < 1200000;
const weighing = session.weighing && Date.now() - session.weighing.at < 45000 ? session.weighing : null;
S.halfway = session.clear?.answers || null;
// Back from Chrome's uninstall window: the list goes on where it was.
const listing = session.clear?.done && Date.now() - session.clear.at < 120000 && session.clear.done.drop.some((id) => S.byId.has(id));
set({ view: atCart ? 'cart' : listing ? 'clear' : location.hash === '#reglages' ? 'settings' : 'home', cart: atCart ? session.cart : null, clear: listing ? { done: session.clear.done } : null, weighing, hunt: session.hunt, advice: pickAdvice() });
chrome.storage.session.remove(['listen', 'intro', 'said']);
if (S.view === 'home' && !S.hunt && !S.weighing) sawNews();
if (Date.now() - session.intro < 5000 && !S.hunt && onSite()) askHunt();
if (session.said && Date.now() - session.said.at < 5000) {
  if (session.said.reload && onSite()) offerReload(session.said.text); else toast(session.said.text);
  if (session.said.below) requestAnimationFrame(goBelow);
}
if (tab) {
  if (IS_POPUP && await chrome.action.getBadgeText({ tabId: tab.id }) === '↻') offerReload();
  chrome.action.setBadgeText({ text: '', tabId: tab.id });
}
if (location.hash === '#micro' || Date.now() - session.listen < 5000) talk();
// Before the first weighing, a free hint: the delay the open page has already had.
if (onSite() && !Object.keys(S.costs).length) framesOf(S.tab.id).then((f) => set({ lost: sum(f) }), () => {});

let soon;
const later = () => { clearTimeout(soon); soon = setTimeout(refresh, 60); };
for (const event of ['onEnabled', 'onDisabled', 'onInstalled', 'onUninstalled']) chrome.management[event].addListener(later);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') later();
  if (area === 'session' && changes.hunt) set({ hunt: changes.hunt.newValue || null });
  if (area === 'session' && S.clear?.done && changes.clear?.newValue?.done) set({ clear: { done: changes.clear.newValue.done } });
  if (area !== 'session' || !changes.weighing) return;
  const now = changes.weighing.newValue || null;
  const over = S.weighing && !now;
  set({ weighing: now });
  if (over) refresh().then(() => { set({ advice: pickAdvice() }); toast(L.report.weighed); });
});
setInterval(() => { if (Object.keys(S.timers).length) set({}); }, 20000);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const back = S.view === 'clear' ? (S.clear?.done ? closeClear : leaveClear) : S.voice ? quiet : S.query ? () => set({ query: '' }) : S.view === 'settings' ? () => set({ view: 'home' }) : S.hunt?.stage === 'intro' ? () => set({ hunt: null }) : S.open ? () => set({ open: null }) : null;
    if (back) { e.preventDefault(); back(); }
    return;
  }
  if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.target.value) { e.preventDefault(); if (S.view === 'clear') undoClear(); else undoLast(); return; }
  if (move(e)) return;
  // Typing anywhere starts a search.
  if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input, select, .menu') && !S.voice) document.getElementById('q')?.focus();
});
