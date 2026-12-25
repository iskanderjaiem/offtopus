// Turns off, turns on, schedules and undoes.

import { update } from './store.js';

const MINUTE = 60000;

export const flip = (id, on) => chrome.management.setEnabled(id, on).catch(() => {});

// Turns off for a moment. What gets turned off is written down first: even if Chrome closes,
// everything comes back on. Turns back on whatever is no longer in the list.
export async function setPaused(ids) {
  const { paused: current } = await chrome.storage.local.get({ paused: [] });
  await chrome.storage.local.set({ paused: [...new Set([...current, ...ids])] });
  await Promise.all([...ids.filter((id) => !current.includes(id)).map((id) => flip(id, false)), ...current.filter((id) => !ids.includes(id)).map((id) => flip(id, true))]);
  await chrome.storage.local.set({ paused: ids });
}

export async function show(windowId) {
  try { await chrome.action.openPopup(windowId ? { windowId } : undefined); return true; } catch { return false; }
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

async function remember(change) {
  const { undo = [] } = await chrome.storage.session.get('undo');
  await chrome.storage.session.set({ undo: [...undo, change].slice(-20) });
}

// steps: [{ on, ids, minutes, delay, all, each }]. all: everything is targeted. each: several groups at
// once, and each one remembers what it loses. back: what undoing must restore as well.
export async function apply(steps, { groups = [], minuteries = {}, back = null } = {}) {
  const done = []; const failed = []; const later = [];
  const now = Date.now();
  const timers = {};
  for (const s of steps) {
    if (s.delay) {
      for (const id of s.ids) { timers[id] = { at: now + s.delay * MINUTE, on: s.on }; later.push(id); }
      continue;
    }
    if (!s.on && s.ids.length) {
      await update('memory', (m) => {
        if (s.all) m['*'] = s.ids;
        for (const g of groups) {
          const cut = g.items.filter((id) => s.ids.includes(id));
          if (cut.length && (s.all || s.each || cut.length === s.ids.length)) m[g.id] = cut;
        }
        return m;
      });
    }
    for (const id of s.ids) {
      try {
        await chrome.management.setEnabled(id, s.on);
        done.push({ id, on: s.on });
        const minutes = s.minutes || (s.on ? minuteries[id] : 0);
        timers[id] = minutes ? { at: now + minutes * MINUTE, on: !s.on } : null;
      } catch (error) {
        failed.push({ id, message: error.message });
      }
    }
  }
  const all = await update('timers', (t) => {
    for (const [id, timer] of Object.entries(timers)) { if (timer) t[id] = timer; else delete t[id]; }
    return t;
  });
  await armTimers(all);
  if (done.length || back) await remember({ states: done.map(({ id, on }) => ({ id, on: !on })), back });
  return { done, failed, later };
}

export async function undo() {
  const { undo: stack = [] } = await chrome.storage.session.get('undo');
  const last = stack.pop();
  if (!last) return null;
  await chrome.storage.session.set({ undo: stack });
  const back = [];
  if (last.back) await chrome.storage.local.set(last.back);
  for (const { id, on } of last.states) {
    try { await chrome.management.setEnabled(id, on); back.push(id); } catch { /* uninstalled in the meantime */ }
  }
  await armTimers(await update('timers', (t) => { last.states.forEach(({ id }) => delete t[id]); return t; }));
  return back;
}
