// The clear-out: your running extensions go by one at a time, and you say which ones you still need.
// Nothing changes before the end. Pure functions.

import { QUIET } from './classify.js';

export const MANY = 8; // with fewer than that, no need to suggest it
export const CHOICES = ['keep', 'some', 'drop']; // always on, now and then, no longer needed

// The ones worth a question, in the order of the groups. Not those that work without you thinking about
// them, nor the protected ones, nor what an open site turned on for the time of a visit.
export function worthAsking({ exts, groups, locked, held }) {
  const byId = new Map(exts.map((e) => [e.id, e]));
  return groups.filter((g) => !QUIET.has(g.id)).flatMap((g) => g.items).filter((id) => {
    const e = byId.get(id);
    return e?.enabled && e.mayDisable && !locked.has(id) && !held[id];
  });
}

// Where to start again after a break. What was uninstalled or turned off since is left out.
export function resume(ids, answers = {}) {
  const kept = Object.fromEntries(Object.entries(answers).filter(([id, a]) => ids.includes(id) && CHOICES.includes(a)));
  const at = ids.findIndex((id) => !kept[id]);
  return { ids, answers: kept, at: at < 0 ? ids.length - 1 : at };
}

export function outcome(ids, answers) {
  const [keep, some, drop] = CHOICES.map((c) => ids.filter((id) => answers[id] === c));
  return { keep, some, drop, off: [...some, ...drop] };
}

// In a mode, leaving puts everything back as it was: what you no longer need must not come back.
export function settle(mode, off) {
  const without = ({ on, off: already }) => ({ on: on.filter((id) => !off.includes(id)), off: [...already, ...on.filter((id) => off.includes(id))] });
  return mode && { ...mode, before: without(mode.before), want: without(mode.want) };
}

// A group that is now entirely off: its switch will only bring back the ones you use now and then.
export function recall(groups, isOn, some) {
  const found = groups.map((g) => [g.id, g.items.filter((id) => some.includes(id))]).filter(([gid, ids]) => ids.length && !groups.find((g) => g.id === gid).items.some(isOn));
  return Object.fromEntries(found);
}
