// Runs the hunt: pauses, reloads the page, asks the question there, then concludes.
//
// Everything is written in the session: the service worker can fall asleep between two questions. If
// Chrome closes, the session disappears and the paused extensions are turned back on at startup.

import { giveBack, pausedTabs, setPaused, show } from './actions.js';
import { keepsTabs } from './classify.js';
import { answer, begin, questionsLeft, suspicion, touches } from './hunt.js';
import { note as write } from './history.js';
import { reload, wait } from './measure.js';
import { MASCOT, pageCard } from './page-card.js';
import { speaker } from './say.js';
import { listExtensions, load, update } from './store.js';

const MINUTE = 60000;
export const currentHunt = async () => (await chrome.storage.session.get({ hunt: null })).hunt;
const note = (hunt) => chrome.storage.session.set({ hunt: hunt && { ...hunt, at: Date.now() } });

const badge = async (text) => {
  await chrome.action.setBadgeBackgroundColor({ color: '#ffc53d' });
  await chrome.action.setBadgeText({ text });
};

// ids: only these, for a second hunt among the ones that were spared.
export async function startHunt({ tabId, host, ids }) {
  const [saved, exts] = await Promise.all([load(), listExtensions()]);
  const home = new Map(saved.groups.flatMap((g) => g.items.map((id) => [id, g.id])));
  const running = exts.filter((e) => e.enabled && e.mayDisable);
  const warnings = await Promise.all(running.map((e) => chrome.management.getPermissionWarningsById(e.id).catch(() => ['?'])));
  // Pausing an extension that keeps tabs asleep would close them.
  const able = running.filter((e, i) => touches(warnings[i], host) && !keepsTabs(e));
  // A VPN or a protected extension is not turned off without asking.
  const careful = (e) => saved.locked?.[e.id] || home.get(e.id) === 'vpn';
  const suspects = able.filter((e) => (ids ? ids.includes(e.id) : !careful(e)));
  const spared = ids ? [] : able.filter(careful).map((e) => e.id);
  if (!suspects.length) return { nobody: true };
  const weights = Object.fromEntries(suspects.map((e) => [e.id, suspicion(e, { group: home.get(e.id), fresh: saved.fresh[e.id], now: Date.now(), ms: saved.costs[e.id]?.ms })]));
  await chrome.alarms.create('hunt', { delayInMinutes: 1, periodInMinutes: 1 });
  await badge('?');
  proceed({ ...begin(weights), tabId, host, spared });
  return { started: true };
}

// Turns off what has to be off, then reloads the page.
async function prepare(h) {
  await note({ ...h, ready: false });
  await setPaused(h.off);
  await wait(200 + 30 * h.set.length); // turning twenty off at once keeps Chrome busy for a while
  await reload(h.tabId, 8000).catch(() => {});
}

const over = (h) => ['guilty', 'innocent'].includes(h.stage);

async function proceed(h) {
  await prepare(h);
  await note({ ...h, ready: true });
  if (over(h)) return conclude(h);
  const { say, tag, space } = await speaker();
  const left = questionsLeft(h);
  const args = [{
    title: say('hunt.ask'),
    text: `${say('hunt.paused', { n: h.off.length })}${space}${left > 1 ? say('hunt.left', { n: left }) : say('hunt.last')}`,
    ...Object.fromEntries(['yes', 'no', 'stop', 'loading'].map((key) => [key, say(`hunt.${key}`)])),
    lang: tag,
    art: MASCOT,
  }];
  // A page where extensions are not allowed: the question is asked in the popup.
  return chrome.scripting.executeScript({ target: { tabId: h.tabId }, func: pageCard, args }).catch(() => show());
}

// All back on, except the culprit if there is one: the popup gives the verdict.
async function conclude(h) {
  await badge('');
  await giveBack(await pausedTabs(h.off));
  if (h.stage === 'guilty') await update('wins', (n) => n + 1);
  if (!(await show())) await badge('!');
}

export async function hear(works) {
  const h = await currentHunt();
  if (!h?.ready) return;
  await badge('?');
  await proceed(answer(h, works));
}

// Gives control back. keepOff: the culprit stays off. verdict: the popup is open and still has work to do.
export async function endHunt({ keepOff = false, reloadPage = false, verdict = false } = {}) {
  const h = await currentHunt();
  if (!h) return;
  if (keepOff) {
    await chrome.storage.local.set({ paused: [] });
    await update('changes', (c) => { h.found.forEach((id) => { c[id] = Date.now(); }); return c; });
    await write({ by: 'hunt', off: h.found });
  } else {
    await setPaused([]);
    await wait(400); // time for Chrome to report these changes, which do not come from you
  }
  await note(null);
  await chrome.alarms.clear('hunt');
  await badge('');
  if (reloadPage) await chrome.tabs.reload(h.tabId).catch(() => {});
  const tabs = await pausedTabs();
  if (!verdict) await giveBack(tabs, 'stopped');
}

// The tab was closed, or the question was left unanswered: everything goes back on. If Chrome stopped
// the service worker in the middle of a change, carry on from there.
export async function checkHunt() {
  const h = await currentHunt();
  if (!h) { await chrome.alarms.clear('hunt'); return; }
  const tab = await chrome.tabs.get(h.tabId).catch(() => null);
  if (!tab || Date.now() - h.at > 20 * MINUTE) await endHunt();
  else if (!h.ready && Date.now() - h.at > MINUTE / 2) await proceed(h);
}
