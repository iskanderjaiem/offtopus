// What went on or off, when, and what asked for it: you, a mode, a timer, a site… One line per gesture.
// It stays on this computer, for thirty days, and never says which site was open.

import { headOf } from './classify.js';
import { update } from './store.js';

const DAY = 86400000;
const KEPT = 30 * DAY;
const MOST = 250;
// Close together and for the same reason, changes share a line.
const GAP = { updated: 3600000, elsewhere: 5000, site: 5000, leave: 5000, timer: 5000 };

const minus = (a = [], b = []) => a.filter((id) => !b.includes(id));
const plus = (a = [], b = []) => [...new Set([...a, ...b])];

// lines: the last one first. { at, by, name, group, on: [ids], off: [ids] }, or { at, by, ids } for what
// was installed, updated or removed.
export function add(lines, line) {
  const recent = lines.filter((l) => line.at - l.at < KEPT).slice(0, MOST - 1);
  const [last, ...older] = recent;
  if (!last || last.by !== line.by || last.name !== line.name || line.at - last.at > (GAP[line.by] || 0)) return [line, ...recent];
  if (line.ids) return [{ ...last, at: line.at, ids: plus(last.ids, line.ids) }, ...older];
  // Turned on then off again: nothing happened.
  const merged = { ...last, at: line.at, on: plus(minus(last.on, line.off), minus(line.on, last.off)), off: plus(minus(last.off, line.on), minus(line.off, last.on)) };
  return merged.on.length || merged.off.length ? [merged, ...older] : older;
}

// How things were just before a line: { id: on or not }, for everything that changed since.
export function before(lines, at) {
  const was = new Map();
  for (const l of lines) {
    if (l.at < at) break;
    (l.on || []).forEach((id) => was.set(id, false));
    (l.off || []).forEach((id) => was.set(id, true));
  }
  return was;
}

const past = (change) => update('past', change, chrome.storage.local, []);
export const readPast = async () => (await chrome.storage.local.get({ past: [] })).past;

// Writes a line, and next to each extension the reason for its current state.
export async function note({ by, name, group, on = [], off = [], ids }) {
  if (!on.length && !off.length && !ids?.length) return 0;
  const at = Date.now();
  const line = ids ? { at, by, ids } : { at, by, ...(name ? { name } : {}), ...(group ? { group } : {}), on, off };
  await past((lines) => add(lines, line));
  if (!ids) await update('why', (why) => { [...on, ...off].forEach((id) => { why[id] = { at, by, ...(name ? { name } : {}) }; }); return why; });
  return at;
}

// An extension that is gone no longer has a name: keep it while it is still here.
export const knowNames = (exts) => update('names', (names) => {
  const next = { ...names };
  for (const e of exts) next[e.id] = { name: headOf(e.real || e.name), store: e.installType === 'normal' };
  return JSON.stringify(next) === JSON.stringify(names) ? undefined : next;
});
export async function dropNames(exts) {
  const here = new Set([...exts.map((e) => e.id), ...(await readPast()).flatMap((l) => l.ids || [...l.on, ...l.off])]);
  await update('names', (names) => Object.fromEntries(Object.entries(names).filter(([id]) => here.has(id))));
}
