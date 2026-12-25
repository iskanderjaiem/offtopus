// Changes made again by hand on the same site, to offer to make a rule of them. Pure functions.
//
// habits: { site: { key: { on, n, at } } }, and under “*” the last change made to each key, wherever
// it was: { on, at, ids }.

const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const APART = HOUR; // two changes closer than this count as one
const VISIT = 12 * HOUR; // within this time, the opposite change puts things back: it is not a preference
const KEPT = 90 * 24 * HOUR;
const SITES = 40;
export const ENOUGH = 3;

export const recent = (gesture, now) => Boolean(gesture) && now - gesture.at < VISIT;

// What has not been done again for a long time is forgotten.
export function prune(habits, now) {
  const { '*': last = {}, ...sites } = habits;
  const fresh = (all, limit) => Object.fromEntries(Object.entries(all).filter(([, h]) => now - h.at < limit));
  const newest = (all) => Math.max(...Object.values(all).map((h) => h.at));
  const kept = Object.entries(sites).map(([site, all]) => [site, fresh(all, KEPT)]).filter(([, all]) => Object.keys(all).length)
    .sort(([, a], [, b]) => newest(b) - newest(a)).slice(0, SITES);
  return { ...Object.fromEntries(kept), '*': fresh(last, VISIT) };
}

// ids: what this change has just affected.
export function learn(habits, { site, key, on, ids, now }) {
  const next = prune(habits, now);
  const last = next['*'][key];
  const was = next[site]?.[key];
  if (last && last.on !== on) {
    // Put back as before. If it happens right away, it was a mistake: that change does not count.
    delete next['*'][key];
    if (now - last.at < MINUTE && was?.on === last.on && was.at === last.at) {
      if (was.n > 1) next[site] = { ...next[site], [key]: { ...was, n: was.n - 1 } };
      else { const { [key]: _, ...rest } = next[site]; if (Object.keys(rest).length) next[site] = rest; else delete next[site]; }
    }
    return next;
  }
  next['*'][key] = { on, at: now, ids };
  const again = was?.on === on;
  if (again && now - was.at < APART) return next;
  next[site] = { ...next[site], [key]: { on, n: again ? was.n + 1 : 1, at: now } };
  return next;
}

export const forget = (habits, site, key) => {
  const { [key]: _, ...rest } = habits[site] || {};
  const { [site]: __, ...others } = habits;
  return Object.keys(rest).length ? { ...others, [site]: rest } : others;
};
export const sitesIn = (habits) => Object.keys(habits).filter((s) => s !== '*');
