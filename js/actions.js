// Turns off, turns on, schedules and undoes.

import { note } from './history.js';
import { turn as power } from './power.js';
import { update } from './store.js';
import { reopen, shut, tabsOfOthers, takeTabs, wouldLose } from './tabs.js';

const MINUTE = 60000;
const SOON = 10 * MINUTE; // turned back on within this time, an extension gets its tabs back

const turn = async (id, on) => {
  if (on) await power(id, true);
  else if (!(await wouldLose(await chrome.management.get(id)))) await shut(id);
};
export const flip = (id, on) => turn(id, on).catch(() => {});

// Turns off for a moment. What gets turned off is written down first: even if Chrome closes,
// everything comes back on. Turns back on whatever is no longer in the list.
export async function setPaused(ids) {
  const { paused: current } = await chrome.storage.local.get({ paused: [] });
  await chrome.storage.local.set({ paused: [...new Set([...current, ...ids])] });
  const off = ids.filter((id) => !current.includes(id));
  // All at once, unless some of them have tabs open: one after the other tells whose tabs close.
  if (off.length > 1 && !(await tabsOfOthers())) await Promise.all(off.map((id) => power(id, false).catch(() => {})));
  else for (const id of off) await shut(id, true).catch(() => {});
  await Promise.all(current.filter((id) => !ids.includes(id)).map((id) => flip(id, true)));
  await chrome.storage.local.set({ paused: ids });
}
// A pause must leave no trace: the tabs it closed are to be reopened, except those of what stays off.
export const pausedTabs = (stillOff = []) => takeTabs((id, noted) => noted.paused && !stillOff.includes(id));

export async function show(windowId) {
  try { await chrome.action.openPopup(windowId ? { windowId } : undefined); return true; } catch { return false; }
}

// Reopening tabs closes the popup: open it again, with what it had to say, see SAID in state.js.
export async function giveBack(tabs, say = '', below = false) {
  if (!tabs.length) return;
  const popup = (await chrome.runtime.getContexts({ documentUrls: [chrome.runtime.getURL('popup.html')] })).length > 0;
  await reopen(tabs);
  if (!popup) return;
  if (say) await chrome.storage.session.set({ said: { say, below, at: Date.now() } });
  await new Promise((r) => { setTimeout(r, 250); });
  await show();
}

// A badge on the icon, for one tab or for all of them.
export async function mark(text, tabId) {
  await chrome.action.setBadgeBackgroundColor({ color: '#ffc53d' });
  await chrome.action.setBadgeText({ text, ...(tabId ? { tabId } : {}) }).catch(() => {});
}
// Added permissions you have not seen yet.
export async function markNews() {
  const { alerts } = await chrome.storage.local.get({ alerts: {} });
  await mark(Object.values(alerts).some((a) => !a.seen) ? '!' : '');
}

// A single alarm, set for the next timer.
export async function armTimers(timers) {
  const next = Math.min(...Object.values(timers).map((t) => t.at));
  if (Number.isFinite(next)) await chrome.alarms.create('timers', { when: Math.max(next, Date.now() + 1000) });
  else await chrome.alarms.clear('timers');
}

// What “turn everything off” turned off since Chrome opened, and that has not been on since. Pressed
// again after one extension was turned on by hand, it must not forget all the others.
const emptied = (change) => update('emptied', change, chrome.storage.session, []);
export const cameBack = (id) => emptied((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : undefined));

async function remember(change) {
  const { undo = [] } = await chrome.storage.session.get('undo');
  await chrome.storage.session.set({ undo: [...undo, change].slice(-20) });
}

// steps: [{ on, ids, minutes, delay, all, each, restore }]. all: everything is targeted. each: several
// groups at once, and each one remembers what it loses. restore: puts back what was turned off before.
// back: what undoing must restore as well. force: even if tabs are lost. by: who asked, for the history.
// Returns what changed, how many tabs closed, those to reopen, and what was left on to save its tabs.
export async function apply(steps, { groups = [], minuteries = {}, back = null, force = false, by = 'you', name } = {}) {
  const done = []; const failed = []; const later = []; const spared = []; const tabs = [];
  let closed = 0;
  const now = Date.now();
  const timers = {};
  for (const s of steps) {
    if (s.delay) {
      for (const id of s.ids) { timers[id] = { at: now + s.delay * MINUTE, on: s.on }; later.push(id); }
      continue;
    }
    if (!s.on && s.ids.length) {
      const all = s.all && await emptied((ids) => [...new Set([...ids, ...s.ids])]);
      await update('memory', (m) => {
        if (all) m['*'] = all;
        for (const g of groups) {
          const cut = g.items.filter((id) => s.ids.includes(id));
          if (cut.length && (s.all || s.each || cut.length === s.ids.length)) m[g.id] = cut;
        }
        return m;
      });
    }
    for (const id of s.ids) {
      try {
        if (s.on) await power(id, true);
        else if (!force && await wouldLose(await chrome.management.get(id))) { spared.push(id); continue; }
        else closed += await shut(id);
        done.push({ id, on: s.on });
        const minutes = s.minutes || (s.on ? minuteries[id] : 0);
        timers[id] = minutes ? { at: now + minutes * MINUTE, on: !s.on } : null;
      } catch (error) {
        failed.push({ id, message: error.message });
      }
    }
    if (s.on) {
      const lit = (id) => done.some((d) => d.on && d.id === id);
      if (s.restore) tabs.push(...await takeTabs((id, noted) => lit(id) && now - noted.at < SOON));
      await takeTabs(lit); // too late for these ones
    }
  }
  const all = await update('timers', (t) => {
    for (const [id, timer] of Object.entries(timers)) { if (timer) t[id] = timer; else delete t[id]; }
    return t;
  });
  await armTimers(all);
  if (done.length || back) await remember({ states: done.map(({ id, on }) => ({ id, on: !on })), back });
  const [only] = steps;
  const group = steps.length === 1 && (only.all && !only.except?.length ? '*' : only.targets?.length === 1 && only.targets[0].type === 'group' && only.targets[0].id);
  await note({ by, name, group, on: done.filter((d) => d.on).map((d) => d.id), off: done.filter((d) => !d.on).map((d) => d.id) });
  return { done, failed, later, spared, closed, tabs };
}

export async function undo() {
  const { undo: stack = [] } = await chrome.storage.session.get('undo');
  const last = stack.pop();
  if (!last) return { back: null, tabs: [] };
  await chrome.storage.session.set({ undo: stack });
  const back = [];
  const states = (on) => last.states.filter((s) => s.on === on && back.includes(s.id)).map((s) => s.id);
  if (last.back) await chrome.storage.local.set(last.back);
  for (const { id, on } of last.states) {
    try { if (on) await power(id, true); else await shut(id); back.push(id); } catch { /* uninstalled in the meantime */ }
  }
  await armTimers(await update('timers', (t) => { last.states.forEach(({ id }) => delete t[id]); return t; }));
  const at = await note({ by: 'undo', on: states(true), off: states(false) });
  return { back, at, tabs: await takeTabs((id) => states(true).includes(id)) };
}
