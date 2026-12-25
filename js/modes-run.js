// Switches between modes, on schedule if needed, and keeps the icon's menu up to date.

import { apply, mark, markNews } from './actions.js';
import { asLists, asMap, goals, listModes, moves, nextChange, normalState, slot, stand, timed, useful } from './modes.js';
import { speaker } from './say.js';
import { listExtensions, load, lockedIn, rules, update, wishes } from './store.js';

const NAME = 'Offtopus';
// A mode that was not renamed follows the language.
const nameOf = (mode, say) => mode && (mode.name || say(`modes.${mode.id}`));

// id: the mode to enter, or null to go back to the usual state.
export async function enterMode(id, until = 0) {
  const [saved, exts] = await Promise.all([rules(), listExtensions()]);
  const list = listModes(saved.modes);
  const mode = list.find((m) => m.id === id);
  const { say } = await speaker();
  const name = nameOf(mode, say);
  const former = nameOf(list.find((m) => m.id === saved.mode?.id), say);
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
    groups: saved.groups, minuteries: saved.minuteries, back: { mode: saved.mode, held: saved.held }, by: mode ? 'mode' : 'left', name: name || former,
  });
  await refreshModes();
  const lit = done.filter((d) => d.on).length;
  return { on: lit, off: done.length - lit, name, left: mode ? null : former, closed, spared, tabs };
}

// Schedules: a single alarm, set for the next change.
async function armClock({ modes, mode, hours }) {
  const at = nextChange(listModes(modes), mode, Date.now(), hours);
  if (Number.isFinite(at)) await chrome.alarms.create('modes', { when: at });
  else await chrome.alarms.clear('modes');
}

// Groups and extensions with hours: on when they start, off when they end. In between, you decide. A mode
// keeps the upper hand until you leave it, and an open site until the end of its visit.
async function runHours(now) {
  const saved = await rules();
  const due = Object.entries(saved.hours).map(([key, hours]) => [key, stand(hours, now)]).filter(([key, { mark: m }]) => saved.slots[key] !== m);
  if (!due.length || !saved.groups) return;
  await update('slots', (s) => { due.forEach(([key, { mark: m }]) => { s[key] = m; }); return s; });
  const exts = await listExtensions();
  let want = timed(due, saved);
  const mode = saved.mode && listModes(saved.modes).find((m) => m.id === saved.mode.id);
  if (mode) {
    const over = (lists) => asLists(new Map([...asMap(lists), ...want]));
    const usual = over(saved.mode.before);
    const goal = goals(mode, { ...saved, exts, normal: usual, locked: lockedIn(saved.locked) });
    want = new Map([...want].map(([id, on]) => [id, goal.has(id) ? goal.get(id) : on]));
    await chrome.storage.local.set({ mode: { ...saved.mode, before: usual, want: over(saved.mode.want) } });
  }
  const { on, off, held } = moves(want, { exts, held: saved.held, sites: wishes(Object.keys(saved.present), saved) });
  await chrome.storage.local.set({ held });
  if (on.length || off.length) await apply([{ on: false, ids: off }, { on: true, ids: on }], { groups: saved.groups, minuteries: saved.minuteries, by: 'hours' });
}

export async function runClock() {
  const now = Date.now() + 1000;
  await runHours(now);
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
  const [saved, { say }] = await Promise.all([load(), speaker()]);
  await armClock(saved);
  const modes = listModes(saved.modes).filter((m) => useful(m, saved.groups || []));
  const now = modes.find((m) => m.id === saved.mode?.id);
  const add = (item) => chrome.contextMenus.create({ contexts: ['action'], ...item }, () => chrome.runtime.lastError);
  await chrome.contextMenus.removeAll();
  const nested = modes.length > 4;
  if (nested) add({ id: 'modes', title: say('mode.title') });
  for (const m of modes) add({ id: `mode:${m.id}`, title: (nested ? nameOf(m, say) : say('mode.full', { name: nameOf(m, say) })).replace(/&/g, '&&'), type: 'checkbox', checked: m === now, ...(nested ? { parentId: 'modes' } : {}) });
  if (modes.length) add({ id: 'line', type: 'separator' });
  add({ id: 'hunt', title: say('foot.brokenHint') });
  await chrome.action.setTitle({ title: now ? `${NAME} (${nameOf(now, say)})` : NAME });
});

// Shortcut: the next mode, then the usual state.
export async function nextMode() {
  const { modes, mode, groups } = await load();
  const ids = listModes(modes).filter((m) => useful(m, groups || [])).map((m) => m.id);
  return enterMode(ids[ids.indexOf(mode?.id) + 1] || null);
}

// Shortcuts: the first modes of the list, one by one. Pressed again, the usual state.
export async function nthMode(n) {
  const { modes, mode, groups } = await load();
  const wanted = listModes(modes).filter((m) => useful(m, groups || []))[n - 1];
  return wanted ? enterMode(mode?.id === wanted.id ? null : wanted.id) : {};
}

// The mode to start Chrome in, unless a scheduled one is still running.
export async function bootMode() {
  const { modes, mode } = await load();
  const wanted = listModes(modes).find((m) => m.boot);
  if (wanted && mode?.id !== wanted.id && !(mode?.until > Date.now())) await enterMode(wanted.id);
}

// The name of the mode, for a moment, on the icon.
export async function flash(name) {
  await mark(name ? name.slice(0, 4) : 'OK');
  setTimeout(markNews, 2500);
}
