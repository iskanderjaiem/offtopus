// Asleep almost all the time. No code in the pages, no loop.
// Wakes up for a click, a timer, a requested measurement or the address of a cart.

import { QUIET, classify, headOf, keepsTabs } from './classify.js';
import { CART_URL, covers, offer, shopOf, stageOf } from './cart.js';
import { insights } from './insights.js';
import { apply, armTimers, cameBack, flip, giveBack, mark, markNews, pausedTabs, setPaused, show, undo } from './actions.js';
import { clearOut } from './declutter-run.js';
import { prune } from './habits.js';
import { before, dropNames, knowNames, note, readPast } from './history.js';
import { checkHunt, currentHunt, endHunt, hear, startHunt } from './hunt-run.js';
import { findSlow, reloadAndRead, sum, wait, weigh } from './measure.js';
import { bootMode, enterMode, flash, nextMode, nthMode, refreshModes, runClock } from './modes-run.js';
import { wasAsked } from './power.js';
import { gained, noteOf } from './rights.js';
import { speaker } from './say.js';
import { backUp, bare, keepCopy, listExtensions, load, lockSleepers, lockedIn, rules, update, watchedIn, wishes } from './store.js';

const DAY = 86400000;

let weighing = null; // { stop } during a weighing
// A weighing and a hunt turn extensions off for a moment: nothing else may interfere.
const busy = async () => Boolean(weighing || await currentHunt());

async function start() {
  await update('since', (t) => t || Date.now());
  if (!(await chrome.alarms.get('daily'))) await chrome.alarms.create('daily', { delayInMinutes: 30, periodInMinutes: 1440 });
  const { timers, held } = await load();
  await armTimers(timers);
  if (Object.keys(held).length) await reviewLater(1);
  await refreshModes();
  await runClock();
  await markNews();
  const exts = await listExtensions();
  await lockSleepers(exts);
  await watchRights(exts);
  await knowNames(exts);
}
chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(async () => { await bootMode(); await start(); });

// Timers

async function runTimers() {
  if (await busy()) { await chrome.alarms.create('timers', { delayInMinutes: 1 }); return; }
  const now = Date.now() + 1000;
  const saved = await rules();
  const due = Object.entries(saved.timers).filter(([, t]) => t.at <= now);
  // An open site needs it: it will turn off after you leave.
  const { on } = wishes(Object.keys(saved.present), saved);
  const kept = due.filter(([id, t]) => !t.on && on.includes(id)).map(([id]) => id);
  if (kept.length) { await update('held', (h) => { kept.forEach((id) => { h[id] = 'on'; }); return h; }); await reviewLater(); }
  const over = due.filter(([id]) => !kept.includes(id));
  await Promise.all(over.map(([id, t]) => flip(id, t.on)));
  await note({ by: 'timer', ...split(over.map(([id, t]) => [id, t.on])) });
  await armTimers(await update('timers', (t) => { due.forEach(([id]) => delete t[id]); return t; }));
}

// Weighing: the page first, then each extension, turned off for a moment and back on

// When the service worker wakes up, no weighing is in progress: if extensions are still paused and
// no hunt is open, the last weighing was interrupted.
load().then(async ({ paused }) => { if (paused.length && !(await busy())) { await setPaused([]); await giveBack(await pausedTabs()); } });

async function diagnose({ ids, tabId, host }) {
  weighing = { stop: false };
  let off = [];
  let slow = null;
  let percent = 0;
  const tell = (now) => chrome.storage.session.set({ weighing: { percent: Math.round(percent), at: Date.now(), now } });
  const cut = async (list) => { await setPaused(list); off = list; };
  const readings = tabId ? 45 : 0; // share of the slowness search in the progress
  try {
    await tell([]);
    if (tabId) {
      const read = async (list) => {
        if (weighing.stop) throw new Error('stop');
        const moved = list.filter((id) => !off.includes(id)).length + off.filter((id) => !list.includes(id)).length;
        await cut(list);
        await tell(list);
        await wait(120 + 40 * moved); // turning twenty off at once keeps Chrome busy for a while
        const delay = sum(await reloadAndRead(tabId));
        percent += (readings - percent) * 0.16;
        return delay;
      };
      try {
        const found = await findSlow(ids, read);
        slow = found.slow;
        // Weighing a single extension says nothing about the whole.
        if (ids.length > 1) await chrome.storage.local.set({ page: { ms: Math.round(found.total), host, at: Date.now() } });
      } catch { slow = null; }
      await cut([]);
      await chrome.tabs.reload(tabId).catch(() => {});
    }
    for (const [i, id] of ids.entries()) {
      if (weighing.stop) break;
      percent = readings + ((100 - readings) * i) / ids.length;
      await tell([id]);
      const mb = await weigh((on) => cut(on ? [] : [id]));
      await update('costs', (c) => { c[id] = { ...c[id], mb, ...(slow ? { ms: slow.get(id) || 0, host } : {}), at: Date.now() }; return c; });
    }
  } finally {
    await cut([]);
    weighing = null;
    await chrome.storage.session.set({ weighing: null });
    if (ids.length > 1) await update('wins', (n) => n + 1);
    await giveBack(await pausedTabs(), 'weighed', true);
  }
}

// Cart reminder

const seen = new Map(); // last address handled in each tab, until the service worker goes back to sleep

async function atCart({ url, tabId, frameId }) {
  if (frameId !== 0 || !stageOf(url) || seen.get(tabId) === url) return;
  seen.set(tabId, url);
  const [{ settings, shops, groups }, exts, session] = await Promise.all([load(), listExtensions(), chrome.storage.session.get({ asked: {} })]);
  if (!settings.remind || await busy()) return;
  const shop = shopOf(url);
  const ids = offer({ shop, shops, asked: session.asked, watched: watchedIn(groups), exts, now: Date.now() });
  if (!ids.length) return;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  await chrome.storage.session.set({
    asked: { ...session.asked, [shop]: Date.now() },
    cart: { shop, stage: stageOf(url), tabId, windowId: tab.windowId, ids, at: Date.now(), opened: Date.now() },
  });
  const focused = await chrome.windows.get(tab.windowId).then((w) => w.focused, () => false);
  if (!tab.active || !focused || !(await show(tab.windowId))) {
    await mark('1', tabId);
  }
}

function watchCarts() {
  if (!chrome.webNavigation) return;
  const filter = { url: [{ urlMatches: CART_URL }] };
  chrome.webNavigation.onCompleted.addListener(atCart, filter);
  chrome.webNavigation.onHistoryStateUpdated.addListener(atCart, filter);
}
watchCarts();

// Site rules: turn on or off on arrival, put things back after leaving
//
// Chrome turns an extension on or off everywhere at once, and turning it off cuts it from the open
// pages. So we look at every tab, and only act on arrival at a site, then a few minutes after its
// last tab closes: during a detour to your bank, nothing moves. A tab that Chrome put to sleep does
// not count.

const GRACE = 5; // minutes
const visits = (change) => update('present', change, chrome.storage.session, {}); // { site: away since, or 0 }
const reviewLater = (first = GRACE) => chrome.alarms.create('sites', { delayInMinutes: first, periodInMinutes: GRACE });

// Applies what the sites you arrive at ask for. only: also turns it off elsewhere.
// done: what you just changed by hand, to put back when you leave.
async function follow(here, only = false, done = []) {
  const [saved, exts] = await Promise.all([rules(), listExtensions()]);
  const now = new Map(exts.map((e) => [e.id, e]));
  const mine = wishes(here, saved);
  const near = wishes([...new Set([...Object.keys(saved.present), ...here])], saved);
  const light = mine.on.filter((id) => now.get(id)?.enabled === false && now.get(id).mayEnable !== false);
  const running = mine.off.filter((id) => now.get(id)?.enabled && now.get(id).mayDisable);
  const cut = running.filter((id) => near.off.includes(id));
  const yours = (list) => done.filter((id) => now.has(id) && list.includes(id));
  const hold = new Set([...(only ? mine.on : light), ...yours(mine.on)]);
  const stop = new Set([...cut, ...yours(mine.off)]);
  if (hold.size || stop.size) {
    await update('held', (h) => {
      hold.forEach((id) => { if (h[id] === 'off') delete h[id]; else h[id] = 'on'; });
      stop.forEach((id) => { if (h[id] === 'on') delete h[id]; else h[id] = 'off'; });
      return h;
    });
    await reviewLater();
  }
  await Promise.all([...light.map((id) => flip(id, true)), ...cut.map((id) => flip(id, false))]);
  await note({ by: 'site', on: light, off: cut });
  const kept = running.filter((id) => !cut.includes(id));
  return { ids: [...light, ...cut], neededBy: Object.keys(saved.present).filter((s) => !here.includes(s) && wishes([s], saved).on.some((id) => kept.includes(id))) };
}

async function enter(url) {
  const { sites } = await load();
  let here = [];
  if (!(await busy())) await visits((p) => { here = Object.keys(sites).filter((s) => covers(url, s) && !(s in p)); here.forEach((s) => { p[s] = 0; }); return p; });
  return { ids: here.length ? (await follow(here)).ids : [], at: Date.now() };
}

const entering = new Map(); // { tab: enter() } between leaving a page and showing the next one

function coming({ url, tabId, frameId }) {
  if (frameId === 0 && !entering.has(tabId)) entering.set(tabId, enter(url));
}

// Reloading a page could send a form again, or break the return from a payment or a sign-in.
const FRAGILE = /[?&#](code|state|token|ticket|session\w*|saml\w*|payment\w*|order\w*|transaction\w*)=/i;

async function arrived({ url, tabId, frameId, timeStamp, transitionType }) {
  if (frameId !== 0) return;
  const direct = entering.get(tabId); // otherwise, another site redirected here
  entering.delete(tabId);
  const { ids, at } = await (direct || enter(url));
  await watchSites();
  if (!ids.length || at + 150 < timeStamp) return; // they were ready when the page appeared
  if (direct && transitionType !== 'form_submit' && !FRAGILE.test(url) && !stageOf(url)) {
    await chrome.tabs.reload(tabId).catch(() => {});
    return;
  }
  await mark('↻', tabId);
}

async function moved({ url, tabId, frameId }) {
  if (frameId !== 0) return;
  const { ids } = await enter(url);
  await watchSites();
  if (ids.length) await mark('↻', tabId);
}

// Puts back what only changed for a site you left. Schedules another pass only if something still has
// to be put back, or if a rule has to apply on the next visit.
async function review() {
  if (await busy()) return;
  const [saved, tabs, exts] = await Promise.all([rules(), chrome.tabs.query({}), listExtensions()]);
  const frames = await Promise.all(tabs.map((t) => chrome.webNavigation?.getFrame({ tabId: t.id, frameId: 0 }).catch(() => null)));
  const urls = frames.filter(Boolean).map((f) => f.url);
  const sites = Object.keys(saved.sites);
  const open = sites.filter((site) => urls.some((url) => covers(url, site)));
  const now = Date.now();
  const present = await visits((p) => Object.fromEntries(sites.filter((s) => s in p)
    .map((s) => [s, open.includes(s) ? 0 : p[s] || now]).filter(([, since]) => !since || now - since < (GRACE - 0.5) * 60000)));
  const near = [...new Set([...open, ...Object.keys(present)])];
  await update('passing', (p) => Object.fromEntries(Object.entries(p).filter(([s]) => near.includes(s))), chrome.storage.session, {});
  const { on, off } = wishes(near, saved);
  const done = Object.entries(saved.held).filter(([id, state]) => !(state === 'on' ? on : off).includes(id));
  if (done.length) await update('held', (h) => { done.forEach(([id]) => { delete h[id]; }); return h; });
  await Promise.all(done.map(([id, state]) => flip(id, state === 'off')));
  await note({ by: 'leave', ...split(done.map(([id, state]) => [id, state === 'off'])) });
  if (done.length < Object.keys(saved.held).length || exts.some((e) => (e.enabled ? off : on).includes(e.id))) await reviewLater();
  else await chrome.alarms.clear('sites');
  await watchSites();
}
let reviewing;
const reviewSoon = () => { clearTimeout(reviewing); reviewing = setTimeout(review, 300); };

// Chrome only wakes the service worker for sites on the list where you are not already.
async function watchSites() {
  if (!chrome.webNavigation) return;
  const [{ sites }, { present }] = await Promise.all([load(), chrome.storage.session.get({ present: {} })]);
  const url = Object.keys(sites).filter((s) => !(s in present)).map((s) => { const [host, ...part] = s.split('/'); return { hostSuffix: `.${host}`, ...(part.length ? { pathPrefix: `/${part.join('/')}` } : {}) }; });
  const { onBeforeNavigate, onCommitted, onHistoryStateUpdated } = chrome.webNavigation;
  onBeforeNavigate.removeListener(coming);
  onCommitted.removeListener(arrived);
  onHistoryStateUpdated.removeListener(moved);
  if (!url.length) return;
  onBeforeNavigate.addListener(coming, { url });
  onCommitted.addListener(arrived, { url });
  // From one part of a site to another, many sites do not load a new page.
  const parts = url.filter((u) => u.pathPrefix);
  if (parts.length) onHistoryStateUpdated.addListener(moved, { url: parts });
}
// On wake-up, Chrome expects the listeners right away, before the list can be read again: listen wide
// first, then narrow down.
if (chrome.webNavigation) {
  chrome.webNavigation.onBeforeNavigate.addListener(coming);
  chrome.webNavigation.onCommitted.addListener(arrived);
  chrome.webNavigation.onHistoryStateUpdated.addListener(moved);
  watchSites();
}

// keys: ['g:group', '-e:id']. once: for this visit only.
async function pin({ site, keys, only, once, here, done }) {
  const add = (all) => ({ ...all, [site]: [...(all[site] || []).filter((k) => !keys.some((n) => bare(n) === bare(k))), ...keys] });
  if (once) await update('passing', add, chrome.storage.session, {});
  else await update('sites', add);
  if (here) await visits((p) => ({ ...p, [site]: 0 }));
  const result = here ? await follow([site], only, done) : { ids: [], neededBy: [] };
  await watchSites();
  await backUp();
  return result;
}

// The popup and Chrome's permission answer can ask for the same thing at the same time.
const pinning = new Map();
function pinOnce(rule) {
  const key = JSON.stringify([rule.site, rule.keys, rule.only, rule.once]);
  if (!pinning.has(key)) { pinning.set(key, pin(rule)); setTimeout(() => pinning.delete(key), 3000); }
  return pinning.get(key);
}

async function unpin({ site, keys }) {
  const drop = (all) => {
    all[site] = (all[site] || []).filter((k) => !keys.some((n) => bare(n) === bare(k)));
    if (!all[site].length) delete all[site];
    return all;
  };
  await Promise.all([update('sites', drop), update('passing', drop, chrome.storage.session, {})]);
  await review();
  await backUp();
}

// Puts everything back as it was before a line of the history.
async function goBack({ at }) {
  const [lines, exts, { mode, groups, minuteries }] = await Promise.all([readPast(), listExtensions(), load()]);
  const was = before(lines, at);
  const ids = (on) => exts.filter((e) => was.get(e.id) === on && e.enabled !== on && (on ? e.mayEnable !== false : e.mayDisable)).map((e) => e.id);
  // A mode entered or left since then: that state had nothing to do with the current one.
  const other = mode && lines.some((l) => l.at >= at && ['mode', 'left'].includes(l.by));
  if (other) await chrome.storage.local.set({ mode: null });
  const done = await apply([{ on: false, ids: ids(false) }, { on: true, ids: ids(true), restore: true }], { groups: groups || [], minuteries, by: 'back', back: other ? { mode } : null });
  if (other) await refreshModes();
  return done;
}

// A mode cannot change in the middle of a weighing or a hunt.
const unlessBusy = (job) => async (message) => ((await busy()) ? { busy: true } : job(message));
const JOBS = {
  apply: async ({ steps, back, force, by }) => { const { groups, minuteries } = await load(); return apply(steps, { groups: groups || [], minuteries, back, force, by }); },
  undo, back: unlessBusy(goBack),
  pin: pinOnce, unpin, sites: review,
  mode: unlessBusy(({ id, until }) => enterMode(id, until)), modes: async () => { await refreshModes(); await runClock(); },
  clear: unlessBusy(clearOut),
  hunt: unlessBusy(startHunt), 'hunt-answer': ({ works }) => hear(works), 'hunt-stop': () => endHunt({ reloadPage: true }), 'hunt-end': ({ keepOff }) => endHunt({ keepOff, verdict: true }),
};
chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  const job = JOBS[message.type];
  if (job) {
    // The tabs to reopen come last: they close the popup.
    job(message).then((result) => { reply(result ?? true); if (result?.tabs) giveBack(result.tabs, message.type === 'undo' ? 'undone' : ''); }, (error) => reply({ error: String(error) }));
    return true;
  }
  if (message.type === 'weigh') busy().then((yes) => { if (!yes) diagnose(message); });
  if (message.type === 'stop' && weighing) weighing.stop = true;
  reply(true);
  return false;
});

// Without opening the popup: the icon's menu and the shortcut. The name of the mode shows on the icon.
async function quietly(change) {
  if (await busy()) return;
  const { name, tabs = [] } = await change();
  await flash(name);
  await giveBack(tabs);
  const { settings } = await load();
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (settings.autoReload && tab) await chrome.tabs.reload(tab.id);
}
chrome.contextMenus.onClicked.addListener(async ({ menuItemId }) => {
  if (menuItemId === 'hunt') { await chrome.storage.session.set({ intro: Date.now() }); await show(); return; }
  const id = menuItemId.slice(5);
  await quietly(async () => enterMode((await load()).mode?.id === id ? null : id));
});

// Chrome's question closes the popup: finish here what was asked, then open it again to confirm.
chrome.permissions.onAdded.addListener(async ({ permissions = [] }) => {
  const { asking } = await chrome.storage.session.get('asking');
  await chrome.storage.session.remove('asking');
  if (permissions.includes('webNavigation')) watchCarts();
  if (permissions.includes('notifications')) watchNotices();
  if (!asking) return;
  let lit = [];
  if (asking.setting) await update('settings', (s) => ({ ...s, [asking.setting]: true }));
  if (asking.rules) lit = (await Promise.all(asking.rules.map(pinOnce))).flatMap((r) => r.ids);
  await chrome.storage.session.set({ said: { ...(asking.rules ? { say: 'ruled', rules: asking.rules } : { say: 'agreed', setting: asking.setting }), reload: lit.length > 0, at: Date.now() } });
  await wait(250);
  await show();
});

// Once a day: permissions, habits to forget, then the clean-up if you asked for it. One notification a
// week at most, never twice for the same extension.

async function daily() {
  await watchRights(await listExtensions());
  await update('habits', (h) => prune(h, Date.now()));
  await dropNames(await listExtensions());
  await keepCopy();
  await update('newcomers', (all) => Object.fromEntries(Object.entries(all).filter(([, at]) => Date.now() - at < 7 * DAY))); // no answer: no more question
  if (!chrome.notifications) return;
  const [saved, exts] = await Promise.all([load(), listExtensions()]);
  const now = Date.now();
  if (!saved.settings.notify || !saved.groups || now - saved.lastNotice < 7 * DAY) return;
  const home = new Map(saved.groups.flatMap((g) => g.items.map((id) => [id, g.id])));
  const [first] = insights({
    ...saved, now, exts, groupOf: (id) => home.get(id), locked: new Set(lockedIn(saved.locked)), unusedDays: saved.settings.unusedDays,
  }).filter((i) => i.kind === 'stale' && !saved.noticed[i.ids[0]]);
  if (!first) return;
  const [id] = first.ids;
  const name = headOf(exts.find((e) => e.id === id).name);
  const { say } = await speaker();
  const mb = first.mb >= 10 && say('time.mb', { n: first.mb });
  await chrome.notifications.create(`stale:${id}`, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/128.png'),
    title: say('card.stale', { name }),
    message: say(mb ? 'card.staleMb' : 'card.staleText', { n: first.days, mb }),
    buttons: [{ title: say('card.yes') }, { title: say('card.no') }],
    silent: true,
  });
  await chrome.storage.local.set({ lastNotice: now, noticed: { ...saved.noticed, [id]: now } });
}

function watchNotices() {
  if (!chrome.notifications) return;
  chrome.notifications.onButtonClicked.addListener(async (name, button) => {
    const id = name.split(':')[1];
    chrome.notifications.clear(name);
    if (button === 1) await apply([{ on: false, ids: [id] }]);
    else await update('dismissed', (d) => { d[name] = Date.now() + 180 * DAY; return d; });
  });
  chrome.notifications.onClicked.addListener((name) => { chrome.notifications.clear(name); show(); });
}
watchNotices();

// Keeping track of changes, even those made on Chrome's own page

const split = (pairs) => ({ on: pairs.filter(([, on]) => on).map(([id]) => id), off: pairs.filter(([, on]) => !on).map(([id]) => id) });
const touched = (id) => update('changes', (c) => { c[id] = Date.now(); return c; });
// A timer is pointless if the extension is already in the state it aims for.
const settled = async (id, on) => armTimers(await update('timers', (t) => { if (t[id]?.on === on) delete t[id]; return t; }));

// Changed by hand during a visit: leave it alone until the next one.
const takenOver = (id, state) => update('held', (h) => { if (h[id] === state) delete h[id]; return h; });

// Not asked for here: changed on Chrome's page, by Chrome itself or by another extension. An update turns
// an extension off and on again in one go: that says nothing.
const blinks = new Map();
async function elsewhere(id, on) {
  const now = Date.now();
  const blink = on && now - (blinks.get(id) || 0) < 5000;
  if (!on) blinks.set(id, now);
  if (blink || wasAsked(id, on)) return;
  await wait(1500); // time for the popup, or for an installation, to be written down
  const e = await chrome.management.get(id).catch(() => null);
  const known = (await readPast()).some((l) => l.at > now - 500 && (l.ids || l[on ? 'on' : 'off']).includes(id));
  if (e?.enabled === on && !known) await note({ by: 'elsewhere', [on ? 'on' : 'off']: [id] });
}

chrome.management.onEnabled.addListener(async ({ id }) => {
  const { paused, minuteries, held } = await load();
  if (paused.includes(id) || await busy()) return;
  await touched(id);
  await cameBack(id);
  await settled(id, true);
  await takenOver(id, 'off');
  elsewhere(id, true);
  if (!minuteries[id] || held[id] === 'on') return;
  await wait(500);
  await armTimers(await update('timers', (t) => { t[id] ??= { at: Date.now() + minuteries[id] * 60000, on: false }; return t; }));
});
chrome.management.onDisabled.addListener(async ({ id }) => {
  if (await busy()) return;
  await touched(id);
  await settled(id, false);
  await takenOver(id, 'on');
  elsewhere(id, false);
  if (Object.keys((await load()).sites).length) reviewSoon();
});
// Chrome reports updates here too. They say nothing about your usage, but they matter if a page breaks
// the next day.
chrome.management.onInstalled.addListener(async (e) => {
  const { groups, settings, rights } = await load();
  if (e.type === 'extension' && e.id !== chrome.runtime.id && rights[e.id]?.[0] !== e.version) await note({ by: rights[e.id] ? 'updated' : 'new', ids: [e.id] });
  await knowNames([e].filter((x) => x.type === 'extension'));
  await update('fresh', (f) => { f[e.id] = Date.now(); return f; });
  if (!groups?.some((g) => g.items.includes(e.id))) {
    await touched(e.id);
    // Do you need it all the time? The question waits in the popup, and only if you agreed to it.
    if (settings.newcomers && e.type === 'extension' && e.mayDisable && !QUIET.has(classify(e)) && !keepsTabs(e)) await update('newcomers', (all) => { all[e.id] = Date.now(); return all; });
  }
  await lockSleepers([e]);
  if (e.type === 'extension' && e.id !== chrome.runtime.id) await watchRights([e]);
});

// An update can add permissions, and Chrome only mentions some of them. Compare with what was written
// down: the icon shows it, and the popup will tell.
async function watchRights(exts) {
  const { groups } = await load();
  const news = {};
  await update('rights', (notes) => {
    for (const e of exts) {
      const added = e.mayDisable ? gained(notes[e.id], e, groups?.find((g) => g.items.includes(e.id))?.id) : [];
      if (added.length) news[e.id] = added;
      notes[e.id] = noteOf(e);
    }
    return notes;
  });
  if (!Object.keys(news).length) return;
  await wait(2000); // Chrome reports the update before turning the extension back on
  const running = new Set((await listExtensions()).filter((e) => e.enabled).map((e) => e.id));
  // While it is off, there is no risk: say it when it comes back on.
  await update('alerts', (all) => {
    for (const [id, added] of Object.entries(news)) all[id] = { added: [...new Set([...(all[id]?.added || []), ...added])], at: Date.now(), ...(running.has(id) ? {} : { seen: true }) };
    return all;
  });
  await markNews();
}
chrome.management.onUninstalled.addListener(async (id) => {
  for (const key of ['costs', 'changes', 'timers', 'minuteries', 'noticed', 'held', 'nicks', 'fresh', 'rights', 'alerts', 'newcomers', 'why', 'notes']) await update(key, (all) => { delete all[id]; return all; });
  await update('hours', (all) => { delete all[`e:${id}`]; return all; });
  await update('stars', (all) => all.filter((x) => x !== id));
  if ((await load()).names[id]) await note({ by: 'gone', ids: [id] });
});

chrome.alarms.onAlarm.addListener(({ name }) => ({
  daily, sites: review, timers: runTimers, hunt: checkHunt,
  modes: async () => { if (await busy()) await chrome.alarms.create('modes', { delayInMinutes: 1 }); else await runClock(); },
})[name]?.());

// “Turn all off”, or back on, like the button of the popup.
async function flipAll() {
  const [{ locked, memory, groups, minuteries }, exts] = await Promise.all([load(), listExtensions()]);
  const cut = exts.filter((e) => memory['*']?.includes(e.id));
  const back = cut.length > 0 && cut.every((e) => !e.enabled);
  const ids = (back ? cut.filter((e) => e.mayEnable !== false) : exts.filter((e) => e.enabled && e.mayDisable && !locked?.[e.id])).map((e) => e.id);
  const { tabs } = await apply([{ on: back, ids, all: true, restore: back }], { groups: groups || [], minuteries });
  return { name: ids.length ? (back ? 'ON' : 'OFF') : '', tabs };
}

// Keyboard shortcuts: everything off, a mode, or the popup already listening.
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'next-mode') { await quietly(nextMode); return; }
  if (command === 'all') { await quietly(flipAll); return; }
  if (/^mode-\d$/.test(command)) { await quietly(() => nthMode(Number(command.slice(5)))); return; }
  if (command !== 'listen') return;
  await chrome.storage.session.set({ listen: Date.now() });
  if (!(await show())) await chrome.tabs.create({ url: 'app.html#micro' });
});
