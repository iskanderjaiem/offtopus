// Switches between modes, on schedule if needed, and keeps the icon's menu up to date.

import { apply, mark, markNews } from './actions.js';
import { L, NAME } from './lang.js';
import { asLists, asMap, goals, listModes, moves, nextChange, normalState, slot, useful } from './modes.js';
import { listExtensions, load, lockedIn, rules, update, wishes } from './store.js';

// id: the mode to enter, or null to go back to the usual state.
export async function enterMode(id, until = 0) {
  const [saved, exts] = await Promise.all([rules(), listExtensions()]);
  const list = listModes(saved.modes);
  const mode = list.find((m) => m.id === id);
  const nothing = { on: 0, off: 0 };
  if (!saved.groups || (!mode && !saved.mode)) return nothing;
  const normal = normalState(saved.mode, exts, saved.held);
  const want = mode ? goals(mode, { ...saved, exts, normal, locked: lockedIn(saved.locked) }) : asMap(normal);
  const { on, off, held } = moves(want, { exts, held: saved.held, sites: wishes(Object.keys(saved.present), saved) });
  const now = Date.now();
  const hours = mode?.hours && slot(mode.hours, now);
  const next = mode ? { id: mode.id, before: normal, want: asLists(want), until: until || (hours?.start <= now ? hours.end : 0) } : null;
  await chrome.storage.local.set({ held, mode: next });
  // An extension that was due to come back on by itself waits until you leave the mode.
  await update('timers', (t) => { for (const [key, { on: back }] of Object.entries(t)) if (back && want.get(key) === false) delete t[key]; return t; });
  const { done, closed, spared, tabs } = await apply([{ on: false, ids: off, each: true }, { on: true, ids: on, restore: !mode }], {
    groups: saved.groups, minuteries: saved.minuteries, back: { mode: saved.mode, held: saved.held },
  });
  await refreshModes();
  const lit = done.filter((d) => d.on).length;
  return { on: lit, off: done.length - lit, name: mode?.name, left: mode ? null : list.find((m) => m.id === saved.mode.id)?.name, closed, spared, tabs };
}

// Schedules: a single alarm, set for the next change.
async function armClock({ modes, mode }) {
  const at = nextChange(listModes(modes), mode, Date.now());
  if (Number.isFinite(at)) await chrome.alarms.create('modes', { when: at });
  else await chrome.alarms.clear('modes');
}

export async function runClock() {
  const now = Date.now() + 1000;
  const { mode, modes, slots } = await load();
  if (mode?.until && mode.until <= now) await enterMode(null);
  for (const { id, hours } of listModes(modes)) {
    const current = hours && slot(hours, now);
    // Already handled: if you left the mode by hand, do not enter it again.
    if (!current || current.start > now || slots[id] === current.start) continue;
    await update('slots', (s) => { s[id] = current.start; return s; });
    return enterMode(id, current.end);
  }
  return armClock(await load());
}

// Right-clicking the icon shows the modes. Chrome only accepts six lines there.
export const refreshModes = () => navigator.locks.request('offtopus:menu', async () => {
  const saved = await load();
  await armClock(saved);
  const modes = listModes(saved.modes).filter((m) => useful(m, saved.groups || []));
  const now = modes.find((m) => m.id === saved.mode?.id);
  const add = (item) => chrome.contextMenus.create({ contexts: ['action'], ...item }, () => chrome.runtime.lastError);
  await chrome.contextMenus.removeAll();
  const nested = modes.length > 4;
  if (nested) add({ id: 'modes', title: L.mode.title });
  for (const m of modes) add({ id: `mode:${m.id}`, title: (nested ? m.name : L.mode.full(m.name)).replace(/&/g, '&&'), type: 'checkbox', checked: m === now, ...(nested ? { parentId: 'modes' } : {}) });
  if (modes.length) add({ id: 'line', type: 'separator' });
  add({ id: 'hunt', title: L.foot.brokenHint });
  await chrome.action.setTitle({ title: now ? `${NAME} (${now.name})` : NAME });
});

// Shortcut: the next mode, then the usual state.
export async function nextMode() {
  const { modes, mode, groups } = await load();
  const ids = listModes(modes).filter((m) => useful(m, groups || [])).map((m) => m.id);
  return enterMode(ids[ids.indexOf(mode?.id) + 1] || null);
}

// The name of the mode, for a moment, on the icon.
export async function flash(name) {
  await mark(name ? name.slice(0, 4) : 'OK');
  setTimeout(markNews, 2500);
}
