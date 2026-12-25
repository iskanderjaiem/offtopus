// The end of the clear-out: applies every answer in one go, so that a single “undo” takes it all back.
// In the service worker: closing the popup in the middle must not leave the work half done.

import { apply } from './actions.js';
import { outcome, recall, settle } from './declutter.js';
import { freeMemory, wait } from './measure.js';
import { listExtensions, load, update } from './store.js';

const DAY = 86400000;
const lit = (exts) => exts.filter((e) => e.enabled).length;

export async function clearOut({ ids, answers }) {
  const [saved, exts] = await Promise.all([load(), listExtensions()]);
  const { keep, some, drop, off } = outcome(ids, answers);
  const free = off.length ? await freeMemory(3) : 0;
  let closed = 0;
  if (off.length) {
    const { groups, minuteries, mode } = saved;
    ({ closed } = await apply([{ on: false, ids: off }], { groups, minuteries, by: 'clear', back: { minuteries, mode } }));
    if (mode) await chrome.storage.local.set({ mode: settle(mode, off) });
    await update('minuteries', (m) => { some.forEach((id) => { m[id] = 60; }); return m; });
  }
  // Said once: the clean-up will not ask again about the ones you keep.
  await update('dismissed', (d) => { keep.forEach((id) => { d[`stale:${id}`] = Date.now() + 180 * DAY; }); d.clear = Date.now() + 36500 * DAY; return d; });
  const now = await listExtensions();
  const on = new Set(now.filter((e) => e.enabled).map((e) => e.id));
  await update('memory', (m) => ({ ...m, ...recall(saved.groups, (id) => on.has(id), some) }));
  const done = { before: lit(exts), after: lit(now), all: keep.length === ids.length, drop, closed, mb: 0 };
  await chrome.storage.session.set({ clear: { done, at: Date.now() } });
  if (off.length) weighGain(done, free);
  return done;
}

// Chrome gives the memory back little by little.
async function weighGain(done, free) {
  await wait(1100);
  const mb = Math.round(await freeMemory(3) - free);
  const { clear } = await chrome.storage.session.get({ clear: null });
  if (mb >= 10 && clear?.done) await chrome.storage.session.set({ clear: { ...clear, done: { ...clear.done, mb } } });
}
