// The sentences that tell what changed. The words themselves are in lang/.

import { headOf } from './classify.js';
import { L } from './lang.js';

export const timeLeft = (at) => L.duration((at - Date.now()) / 60000);

const nameOf = (byId) => (id) => headOf(byId.get(id)?.name || '');
const labels = (list) => L.listOf(list.map((t) => (t.type === 'ext' ? headOf(t.label) : t.label)));
export const whoIn = (step) => (step.all ? L.announce.everything(step.except.length ? labels(step.except) : '') : labels(step.targets));

// When, in a few words: “14:32”, “yesterday, 18:02”, “Dec 22”.
export function when(at, now = Date.now()) {
  const day = (t) => new Date(t).toLocaleDateString('sv');
  const time = new Date(at).toLocaleTimeString(L.code, { hour: 'numeric', minute: '2-digit' });
  if (day(at) === day(now)) return time;
  return day(at) === day(now - 86400000) ? L.past.yesterday(time) : new Date(at).toLocaleDateString(L.code, { day: 'numeric', month: 'short' });
}
// “Today”, “Yesterday”, “Monday, December 21”.
export function dayOf(at, now = Date.now()) {
  const day = (t) => new Date(t).toDateString();
  if (day(at) === day(now)) return L.past.today;
  return day(at) === day(now - 86400000) ? L.past.day : new Date(at).toLocaleDateString(L.code, { weekday: 'long', day: 'numeric', month: 'long' });
}
export const causeOf = ({ by, name }) => (['mode', 'left'].includes(by) ? L.past.by[by](name) : L.past.by[by]);
// Next to an extension: since when, and what asked for it.
export const since = (on, why) => L.past.since(on, when(why.at), causeOf(why));

// What Enter is about to do.
export function announce(step, byId) {
  const names = step.ids.map(nameOf(byId));
  if (step.place) {
    if (step.on && step.only) return L.announce.only(whoIn(step), step.place);
    return L.announce[step.lasting ? 'always' : 'visit'](step.on, whoIn(step), step.place);
  }
  if (names.length) return L.announce.will(step.on, names, step.delay, step.minutes);
  if (step.locked.length) return L.announce.locked(L.listOf(step.locked.map(nameOf(byId))), step.locked.length);
  if (step.fixed.length) return L.announce.fixed(L.listOf(step.fixed.map(nameOf(byId))));
  return L.announce.already(step.on, step.all ? '' : labels(step.targets));
}

// What just happened.
export function report(steps, { failed }, byId, unknown = []) {
  const lines = [];
  for (const step of steps) {
    const names = step.ids.filter((id) => !failed.some((f) => f.id === id)).map(nameOf(byId));
    if (!names.length) { if (!step.ids.length) lines.push(announce(step, byId)); continue; }
    if (step.locked.length) lines.push(L.report.kept(L.listOf(step.locked.map(nameOf(byId))), step.locked.length));
    lines.push(step.delay ? L.report.later(step.on, names, step.delay) : L.report.done(step.on, names, step.minutes));
  }
  if (failed.length) lines.push(L.report.refused(L.listOf(failed.map((f) => nameOf(byId)(f.id)))));
  if (unknown.length) lines.push(L.bar.nothing(unknown[0]));
  return lines.join(L.stop);
}

// A site rule, and what it changes elsewhere.
export const ruled = (rules, neededBy = []) => rules
  .map((r) => L.site.ruled({ ...r, off: r.keys[0]?.[0] === '-' }, neededBy.length ? L.site.needed(neededBy) : '')).join(L.stop);
