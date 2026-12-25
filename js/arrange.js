// Puts each extension in its group. Only for the popup: the service worker does not name groups.

import { CATEGORIES, classify, keepsTabs } from './classify.js';
import { L, browserLanguage, named } from './lang.js';

const byName = (exts) => { const n = new Map(exts.map((e) => [e.id, e.name])); return (a, b) => n.get(a).localeCompare(n.get(b), L.code, { sensitivity: 'base' }); };

// The clues for the language of the browser, which is the one of the descriptions. Those of the first six
// languages are in classify.js. The others are only read when there is something to sort.
const cluesIn = () => [browserLanguage(), L.file].find((code) => !['en', 'fr', 'de', 'es', 'it', 'pt'].includes(code));
export const cluesHere = async () => { const code = cluesIn(); return code && (await import(`./clues/${code}.js`)).default; };

// Sorts new extensions, forgets the ones that were uninstalled. An extension that comes back goes to
// its former group.
export function arrange(groups, exts, homes = {}, clues = undefined) {
  const first = !groups;
  const next = first
    ? CATEGORIES.map(({ id, color, glyph, remind = false }) => ({ id, name: L.groups[id], color, glyph, remind, items: [] }))
    : groups.map((g) => ({ ...g, name: named('groups', g), items: g.items.filter((id) => exts.some((e) => e.id === id)) }));
  const placed = new Set(next.flatMap((g) => g.items));
  for (const e of exts) {
    if (placed.has(e.id)) continue;
    (next.find((g) => g.id === homes[e.id]) || next.find((g) => g.id === classify(e, clues)) || next.find((g) => g.id === 'other')).items.push(e.id);
  }
  if (first) next.forEach((g) => g.items.sort(byName(exts)));
  return next;
}

// Where each extension lives, even once uninstalled.
export const placesOf = (groups, homes) => ({ ...homes, ...Object.fromEntries(groups.flatMap((g) => g.items.map((id) => [id, g.id]))) });

// A new version of Offtopus can bring new groups and know more extensions. Only what was left in
// “Other” is sorted again: everything else stays where it is. Version 2 brought two groups, version 3 the
// clues of 24 languages.
export const SORTING = 3;
export const outdated = (sorting) => sorting < 2 || (sorting < 3 && Boolean(cluesIn()));
export function catchUp(groups, exts, clues) {
  const next = groups.map((g) => ({ ...g, items: [...g.items] }));
  const missing = CATEGORIES.filter(({ id }) => ['social', 'games'].includes(id) && !next.some((g) => g.id === id));
  next.splice(next.findIndex((g) => g.id === 'media') + 1 || next.length, 0, ...missing.map(({ id, color, glyph }) => ({ id, name: L.groups[id], color, glyph, remind: false, items: [] })));
  const other = next.find((g) => g.id === 'other');
  for (const e of exts.filter((x) => other?.items.includes(x.id))) {
    const home = next.find((g) => g.id === classify(e, clues));
    if (!home || home === other) continue;
    other.items = other.items.filter((id) => id !== e.id);
    home.items.push(e.id);
  }
  return next;
}

// At first, two kinds are protected from “turn everything off”: password managers, and the extensions
// that would close the tabs they put to sleep.
export function firstLocks(groups, exts) {
  const ids = [...(groups.find((g) => g.id === 'security')?.items || []), ...exts.filter(keepsTabs).map((e) => e.id)];
  return Object.fromEntries(ids.map((id) => [id, true]));
}
