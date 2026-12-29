import { html, render, useEffect, useRef } from '../lib/preact.js';
import { IS_POPUP, S, SAID, askHunt, closeClear, crowded, everythingOff, flipAll, leaveClear, offerReload, onDraw, onSite, openChromeList, openFull, openList, refresh, sawNews, set, toast, undoClear, undoLast } from './state.js';
import { Bar, VoicePanel, quiet, talk } from './bar.js';
import { Card, isNews, pickAdvice } from './cards.js';
import { stillThere } from './cart.js';
import { CartLine, CartView } from './cart-view.js';
import { Declutter } from './declutter-view.js';
import { Heat } from './heat.js';
import { readPast } from './history.js';
import { HistoryView } from './history-view.js';
import { HuntPanel } from './hunt-view.js';
import { move } from './keys.js';
import { L, NAME, speak } from './lang.js';
import { ListPanel } from './list-view.js';
import { framesOf, sum } from './measure.js';
import { Modes } from './mode-view.js';
import { Icon, Menu, Toast } from './parts.js';
import { SettingsView } from './settings-view.js';
import { Stars } from './stars.js';
import { Results, Tiles } from './tiles.js';

// In the popup, below the groups: the notice of the moment, then the memory.
const goBelow = () => document.querySelector('.below')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
const showBelow = () => { if (crowded() && !S.map && !isNews(S.advice)) set({ map: true }); else goBelow(); };

function Footer() {
  const off = everythingOff();
  if (S.view !== 'home') return html`<footer><button type="button" class="text" onClick=${() => set({ view: 'home' })}><${Icon} name="left" size=${15}/>${L.foot.back}</button></footer>`;
  return html`<footer>
    <button type="button" class="text" disabled=${!off && !S.exts.some((e) => e.enabled)} onClick=${flipAll}><${Icon} name="power" size=${17}/>${off ? L.foot.on : L.foot.off}</button>
    ${onSite() && !S.hunt && !S.weighing && html`<button type="button" class="text" title=${L.foot.brokenHint} disabled=${!S.exts.some((e) => e.enabled)} onClick=${askHunt}><${Icon} name="detective" size=${18}/>${L.foot.broken}</button>`}
    <span class="grow"></span>
    ${IS_POPUP && S.deep && !S.query && !S.hunt && !S.voice && html`<button type="button" class="quiet go-below" aria-label=${isNews(S.advice) ? L.foot.news : L.heat.label} title=${isNews(S.advice) ? L.foot.news : L.heat.label} onClick=${showBelow}><${Icon} name="scales" size=${20}/>${isNews(S.advice) && html`<i></i>`}</button>`}
    ${IS_POPUP && html`<button type="button" class="quiet" aria-label=${L.foot.expand} title=${L.foot.expand} onClick=${openFull}><${Icon} name="expand"/></button>`}
    <button type="button" class="quiet" aria-label=${L.foot.settings} title=${L.foot.settings} onClick=${() => set({ view: 'settings', menu: null, toast: null })}><${Icon} name="gear" size=${20}/></button>
  </footer>`;
}

// Chrome cannot read what was saved: touching nothing is safer than starting again from scratch.
const Unread = () => html`<div class="empty"><p>${L.unread}</p><button type="button" class="soft" onClick=${openChromeList}>${L.chromeList}</button></div>`;

function App() {
  const scroller = useRef();
  const [weighing, urgent] = [Boolean(S.weighing), Boolean(S.hunt || S.voice)];
  const wasWeighing = useRef(false);
  // Weighing happens at the bottom: go there, and stay there for the result.
  useEffect(() => { if (weighing || wasWeighing.current) goBelow(); wasWeighing.current = weighing; }, [weighing]);
  useEffect(() => { if (urgent && scroller.current) scroller.current.scrollTop = 0; }, [urgent]);
  useEffect(() => { if (S.map) goBelow(); }, [S.map]);
  useEffect(() => { addEventListener('resize', () => set({})); }, []);
  // The button that goes below only makes sense when something is out of sight.
  useEffect(() => { const { scrollHeight = 0, clientHeight = 0 } = scroller.current || {}; const deep = scrollHeight > clientHeight + 6; if (deep !== S.deep) set({ deep }); });
  if (!S.ready) return S.unread && html`<${Unread}/>`;
  if (S.view === 'cart' && S.cart) return html`<${CartView}/><${Toast}/>`;
  if (S.view === 'clear' && S.clear) return html`<${Declutter}/><${Toast}/>`;
  const home = S.view === 'home';
  // In the popup, groups first. On the full page they are all open: nobody would find the memory below them.
  const more = home && !S.query && !S.list && !S.hunt && !S.voice && html`<div class="below">
    ${IS_POPUP && !S.weighing && S.advice && html`<${Card} a=${S.advice}/>`}
    <${Heat}/>
    ${!IS_POPUP && !S.weighing && S.advice && html`<${Card} a=${S.advice}/>`}
  </div>`;
  return html`<${Bar}/>
    <main ref=${scroller}>
      ${home && S.cart && !S.query && !S.list && !S.hunt && !S.voice && html`<${CartLine}/>`}
      ${home && S.voice && html`<${VoicePanel}/>`}
      ${home && !S.voice && !S.query && S.hunt && html`<${HuntPanel}/>`}
      ${!IS_POPUP && more}
      ${home && !S.query && !S.list && html`<${Modes}/><${Stars}/>`}
      ${home && S.query && html`<${Results}/>`}
      ${home && !S.query && S.list && html`<${ListPanel}/>`}
      ${home && html`<div hidden=${Boolean(S.query || S.list)}><${Tiles} scroller=${scroller}/></div>`}
      ${IS_POPUP && more}
      ${S.view === 'history' && html`<${HistoryView}/>`}
      ${S.view === 'settings' && html`<${SettingsView}/>`}
      ${S.exts.length === 0 && html`<p class="empty">${L.empty}</p>`}
    </main>
    <${Toast}/>
    <${Footer}/>
    <${Menu}/>`;
}

const root = document.getElementById('app');
// The colors and the language, kept where they can be read right away: no flash and no wait when the
// popup opens. If storage is off, they come with the settings.
const kept = { theme: '', lang: '' };
try { for (const key in kept) kept[key] = localStorage.getItem(key) || ''; } catch { /* storage is off */ }
function keep(key, value) {
  if (kept[key] === value) return;
  kept[key] = value;
  try { localStorage.setItem(key, value); } catch { /* the same */ }
}
document.documentElement.dataset.theme = kept.theme;
speak(kept.lang);
onDraw(() => {
  if (S.ready) {
    keep('theme', S.settings.theme);
    keep('lang', S.settings.lang);
    document.documentElement.dataset.theme = kept.theme;
  }
  document.documentElement.classList.toggle('at-cart', S.view === 'cart');
  document.documentElement.classList.toggle('at-clear', S.view === 'clear');
  document.documentElement.lang = L.code;
  document.documentElement.dir = L.dir;
  render(html`<${App}/>`, root);
});

// Is Offtopus pinned? Not asked where it takes something else than a puzzle piece and a pin: an eye in Edge,
// a cube in Opera, neither in Vivaldi, which does not know its own popups.
const pins = IS_POPUP && !/ (Edg|OPR)\//.test(navigator.userAgent) && chrome.extension.getViews({ type: 'popup' }).length;
const pinned = pins ? chrome.action.getUserSettings().catch(() => null) : null;
const session = await chrome.storage.session.get({ weighing: null, hunt: null, cart: null, clear: null, listen: 0, intro: 0, said: null });
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
S.tab = tab ? { id: tab.id, windowId: tab.windowId, url: tab.url || '' } : null;
document.title = NAME;
await refresh().catch(async (error) => { await speak(kept.lang); set({ unread: true }); throw error; });
// It opened by itself in a cart: the offer. Opened by you: the groups as usual, with a line about the offer.
const cart = IS_POPUP && S.tab && stillThere(session.cart, S.tab, Date.now()) ? session.cart : null;
const atCart = Boolean(cart) && Date.now() - (cart.opened || 0) < 5000;
if (atCart) chrome.storage.session.set({ cart: { ...cart, opened: 0 } });
const weighing = session.weighing && Date.now() - session.weighing.at < 45000 ? session.weighing : null;
S.halfway = session.clear?.answers || null;
S.loose = (await pinned)?.isOnToolbar === false;
// Back from Chrome's uninstall window: the list goes on where it was.
const listing = session.clear?.done && Date.now() - session.clear.at < 120000 && session.clear.done.drop.some((id) => S.byId.has(id));
set({ view: atCart ? 'cart' : listing ? 'clear' : location.hash === '#reglages' ? 'settings' : 'home', cart, clear: listing ? { done: session.clear.done } : null, weighing, map: Boolean(weighing), hunt: session.hunt, advice: pickAdvice() });
chrome.storage.session.remove(['listen', 'intro', 'said']);
if (S.view === 'home' && !S.hunt && !S.weighing) sawNews();
if (Date.now() - session.intro < 5000 && !S.hunt && onSite()) askHunt();
if (session.said && Date.now() - session.said.at < 5000) {
  const text = SAID[session.said.say](session.said);
  if (session.said.reload && onSite()) offerReload(text); else toast(text);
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
  if (area === 'local') { if (changes.past && S.view === 'history') readPast().then((past) => set({ past })); if (!changes.past || Object.keys(changes).length > 1) later(); }
  if (area === 'session' && changes.hunt) set({ hunt: changes.hunt.newValue || null });
  if (area === 'session' && S.clear?.done && changes.clear?.newValue?.done) set({ clear: { done: changes.clear.newValue.done } });
  if (area !== 'session' || !changes.weighing) return;
  const now = changes.weighing.newValue || null;
  const over = S.weighing && !now;
  set({ weighing: now, map: true });
  if (over) refresh().then(() => {
    // The result comes first: for now, a card only if it is about that.
    const advice = pickAdvice();
    set({ advice: advice?.kind === 'heavy' ? advice : null });
    toast(L.report.weighed);
    requestAnimationFrame(goBelow);
  });
});
setInterval(() => { if (Object.keys(S.timers).length) set({}); }, 20000);

// Whatever fails, say it: a switch that does nothing would be worse.
window.addEventListener('unhandledrejection', () => { toast(L.stuck); refresh().catch(() => {}); });

// Pasting works everywhere, like typing: a list of extensions, or words to look for.
window.addEventListener('paste', (e) => {
  const text = e.clipboardData?.getData('text').trim();
  if (!text || S.voice || !['home', 'settings', 'history'].includes(S.view) || e.target.closest?.('input, select, .menu')) return;
  e.preventDefault();
  if (!openList(text)) { set({ query: text.slice(0, 200), find: true, view: 'home', list: null }); document.getElementById('q')?.focus(); }
});

// Holding Enter down presses a button once. The keys typed through an input method (Japanese, Chinese,
// Korean) belong to it: its Enter picks a word, it does not end the name.
window.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault(); else if (!e.isComposing) return;
  e.stopPropagation();
}, true);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const { menu } = S;
    const back = menu ? () => { set({ menu: null }); menu.anchor.focus(); } : S.view === 'clear' ? (S.clear?.done ? closeClear : leaveClear) : S.voice ? quiet : S.query ? () => set({ query: '' }) : S.list ? () => set({ list: null }) : S.view !== 'home' ? () => set({ view: 'home' }) : S.hunt?.stage === 'intro' ? () => set({ hunt: null }) : S.open ? () => set({ open: null }) : null;
    if (back) { e.preventDefault(); back(); }
    return;
  }
  if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.target.value) { e.preventDefault(); if (e.repeat) return; if (S.view === 'clear') undoClear(); else undoLast(); return; }
  if (move(e)) return;
  // Typing anywhere starts a search.
  if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input, select, .menu') && !S.voice) document.getElementById('q')?.focus();
});
