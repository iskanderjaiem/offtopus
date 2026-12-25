// The hunt: find the extension that breaks a page with as few questions as possible.
// Pure functions. At each step, the extensions in off are paused, the page reloads, and we ask if it works.

const sum = (list) => list.reduce((a, b) => a + b, 0);

// Splits a batch into two parts that are about equally likely to contain the culprit.
export function halve(ids, weights) {
  const sorted = [...ids].sort((a, b) => weights[b] - weights[a]);
  const half = sum(sorted.map((id) => weights[id])) / 2;
  const part = [];
  let total = 0;
  for (const id of sorted) if (!part.length || total + weights[id] <= half) { part.push(id); total += weights[id]; }
  return part.length === sorted.length ? part.slice(0, -1) : part;
}

// weights: { id: suspicion }. Everything is turned off first, to know if an extension is involved at all.
export function begin(weights) {
  const set = Object.keys(weights);
  return { stage: 'all', weights, set, kept: [], found: [], off: set };
}

// set: where a culprit hides. kept: turned off too, because one of them might be another culprit.
// found: already unmasked. If some kept are left at the end, another one may still break the page: the
// verdict says so, and carrying on is enough.
function next(h, set, kept, found) {
  if (set.length === 1) { const guilty = [...found, set[0]]; return { ...h, stage: 'guilty', set, kept, found: guilty, off: guilty }; }
  const cut = halve(set, h.weights);
  return { ...h, stage: 'split', set, kept, found, cut, off: [...found, ...kept, ...cut] };
}

export function answer(h, works) {
  if (h.stage === 'all') return works ? next(h, h.set, [], []) : { ...h, stage: 'innocent', off: [] };
  if (h.stage === 'split') {
    return works ? next(h, h.cut, h.kept, h.found) : next(h, h.set.filter((id) => !h.cut.includes(id)), [...h.kept, ...h.cut], h.found);
  }
  return works || !h.kept.length ? h : next(h, h.kept, [], h.found);
}

// How many questions are left, at worst, if there is a single culprit.
export function questionsLeft(h) {
  const worst = (set) => {
    if (set.length < 2) return 0;
    const cut = halve(set, h.weights);
    return 1 + Math.max(worst(cut), worst(set.filter((id) => !cut.includes(id))));
  };
  return h.stage === 'all' ? 1 + worst(h.set) : worst(h.set);
}

const DAY = 86400000;
const BLOCKS = ['declarativeNetRequest', 'declarativeNetRequestWithHostAccess', 'webRequest', 'webRequestBlocking'];

// A blocker breaks pages more often than a notepad does, and an extension updated yesterday more often
// than any other.
export function suspicion(e, { group, fresh, now, ms = 0 }) {
  const can = (list) => (e.permissions || []).some((p) => list.includes(p));
  return 1 + (group === 'adblock' ? 5 : 0) + (can(BLOCKS) ? 2 : 0) + (group === 'look' ? 2 : 0) + (now - (fresh || 0) < 7 * DAY ? 4 : 0) + (ms > 45 ? 1 : 0);
}

// Chrome describes what an extension can do. No access, or only to other sites: not a suspect.
const sitesIn = (text) => text.match(/(?:[a-z0-9-]+\.)+[a-z]{2,}/gi);
const names = (warning, host) => sitesIn(warning)?.some((site) => host === site || host.endsWith(`.${site.replace(/^www\./, '')}`) || `www.${host}` === site);
export const touches = (warnings, host) => warnings.some((w) => !sitesIn(w) || names(w, host));
// The same without the doubt: everywhere is what Chrome says of an extension that reads every page.
export const worksOn = (warnings, host, everywhere) => warnings.some((w) => w === everywhere || names(w, host));
