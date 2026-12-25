// Some extensions keep tabs of their own: a notepad, a saved session, tabs put to sleep. Turning one
// off closes them all, and turning it back on does not bring them back. So we note what closes, to be
// able to reopen it.
//
// Chrome never tells the address of these tabs, only a number that reopens each of them.

import { keepsTabs } from './classify.js';
import { turn } from './power.js';
import { update } from './store.js';

const MOST = 25; // Chrome only remembers the last tabs it closed

// How many tabs show a page of another extension. Chrome refuses to run a script in any of them, but
// not for the same reason as on a website.
export async function tabsOfOthers() {
  const refused = (tab) => chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {} })
    .then(() => false, (error) => /different extension/.test(error.message));
  return (await Promise.all((await chrome.tabs.query({})).map(refused))).filter(Boolean).length;
}

// Too many sleeping tabs for Chrome to reopen them all: turning this extension off would lose some.
export const wouldLose = async (e) => keepsTabs(e) && await tabsOfOthers() > MOST;

const closedLately = async () => (await chrome.sessions.getRecentlyClosed()).map((s) => (s.tab || s.window).sessionId);
const note = (change) => update('shut', change, chrome.storage.session, {});

// Turns an extension off, and notes the tabs that closed with it. Returns how many.
// paused: only for a moment, during a weighing or a hunt.
export async function shut(id, paused = false) {
  const before = new Set(await closedLately());
  await turn(id, false);
  const tabs = (await closedLately()).filter((tab) => !before.has(tab));
  if (tabs.length) await note((all) => { all[id] = { tabs: [...tabs, ...(paused && all[id]?.tabs || [])], at: Date.now(), paused }; return all; });
  return tabs.length;
}

// The tabs noted for some extensions, the last ones closed first. They are only given once.
export async function takeTabs(wanted) {
  let found = [];
  await note((all) => {
    found = Object.entries(all).filter(([id, noted]) => wanted(id, noted));
    found.forEach(([id]) => { delete all[id]; });
    return found.length ? all : undefined;
  });
  return found.sort(([, a], [, b]) => b.at - a.at).flatMap(([, noted]) => noted.tabs);
}

// In this order, each tab finds its place again, with its group and its pin. Chrome shows every tab it
// reopens, so go back to the one you were on.
export async function reopen(tabs) {
  const [here] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  for (const tab of tabs) await chrome.sessions.restore(tab).catch(() => {}); // already reopened by hand
  if (here) await chrome.tabs.update(here.id, { active: true }).catch(() => {});
}
