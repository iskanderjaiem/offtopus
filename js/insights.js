// Spots what is costly or no longer used. Pure functions, no action, no notification.

import { QUIET, twinOf } from './classify.js';

const DAY = 86400000;
export const SLOW = 150; // ms added to a page: you can feel it
export const NOTICEABLE = 45; // below this, Chrome itself does not count a long frame
export const BIG = 120; // MB

export function insights({ now, exts, groupOf, since, changes, costs, dismissed, minuteries, locked, unusedDays }) {
  const found = [];
  const add = (kind, ids, extra) => {
    const key = `${kind}:${[...ids].sort().join('+')}`;
    if ((dismissed[key] || 0) < now) found.push({ key, kind, ids, ...extra });
  };
  const free = exts.filter((e) => e.mayDisable && !locked.has(e.id));

  for (const e of free.filter((x) => x.enabled)) {
    const { mb = 0, ms = 0, host } = costs[e.id] || {};
    if ((ms >= SLOW || mb >= BIG) && !minuteries[e.id]) { add('heavy', [e.id], { mb, ms, host }); continue; }
    // Chrome does not say if an extension is useful. Ask, once, about the ones left untouched for a long time.
    const days = Math.floor((now - Math.max(changes[e.id] || 0, since || now)) / DAY);
    if (days >= unusedDays && !QUIET.has(groupOf(e.id))) add('stale', [e.id], { days, mb });
  }

  const twins = new Map();
  for (const e of exts.filter((x) => x.enabled)) {
    const t = twinOf(e);
    if (t) twins.set(t.id, [...(twins.get(t.id) || []), e.id]);
  }
  for (const [twin, ids] of twins) if (ids.length > 1) add('twins', ids, { twin });

  for (const e of free.filter((x) => !x.enabled)) {
    const days = Math.floor((now - Math.max(changes[e.id] || 0, since || now)) / DAY);
    if (days >= 150 && !['cashback', 'vpn'].includes(groupOf(e.id))) add('forgotten', [e.id], { days });
  }

  const order = ['heavy', 'twins', 'stale', 'forgotten'];
  return found.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (b.ms || 0) - (a.ms || 0) || (b.mb || 0) - (a.mb || 0));
}
