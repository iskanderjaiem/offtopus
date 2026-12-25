// Everything stays in Chrome, on this computer.

import { CATEGORIES, COLORS, classify, keepsTabs } from './classify.js';
import { L, named, speak } from './lang.js';
import { READY } from './modes.js';

export const DEFAULTS = {
  since: 0, // first use
  groups: null, // [{ id, name, color, glyph, items, remind }]
  locked: null, // { id: true }: never turned off with their group. false: you said no
  costs: {}, // { id: { mb, ms, host, at } }
  page: null, // { ms, host, at }: what they all add together to a page
  changes: {}, // { id: last time it was turned on or off }
  minuteries: {}, // { id: minutes }: turn themselves off each time after being turned on
  timers: {}, // { id: { at, on } }: scheduled change
  memory: {}, // { group: [ids] }: what was running before the last switch-off
  homes: {}, // { id: group }: the place of each extension, even uninstalled
  sorting: 0, // version of the automatic sorting, see catchUp
  sites: {}, // { site: ['g:group', '-e:id'] }: on during the visit, or off with “-”
  held: {}, // { id: 'on' | 'off' }: turned on or off by a site, to be put back afterwards
  modes: null, // [{ id, name, glyph, on, off, hours }]: null until the starting modes are changed
  mode: null, // { id, before, want, until }: the current one, and the state to get back when leaving
  slots: {}, // { mode: start }: schedule slot already handled, so as not to enter it again once left
  nicks: {}, // { id: nickname }
  fresh: {}, // { id: date }: last installation or update
  rights: {}, // { id: [version, ...permissions] }: to see what an update adds
  alerts: {}, // { id: { added, at, seen } }: added permissions, to tell you about
  habits: {}, // changes made again on the same site, see habits.js
  wins: 0, // good turns: a rating is only asked for after several
  shops: {}, // { shop: { ids, never } }: only those where you answered
  dismissed: {}, // { tip: ignored until }
  noticed: {}, // { id: date }: already mentioned in a notification
  newcomers: {}, // { id: date }: installed lately, to ask how much you need them
  invited: 0, // since when the clear-out has been suggested
  tips: 0, // how many times the hint about dragging was shown
  lastNotice: 0,
  paused: [], // off during a weighing, to be turned back on whatever happens
  settings: { remind: false, notify: false, unusedDays: 60, autoReload: false, lang: '', newcomers: false },
};

export async function load() {
  const saved = await chrome.storage.local.get(DEFAULTS);
  saved.settings = { ...DEFAULTS.settings, ...saved.settings };
  speak(saved.settings.lang);
  return saved;
}

// The site rules, corrected by what is only asked for the current visit.
export async function rules() {
  const [saved, { present, passing }] = await Promise.all([load(), chrome.storage.session.get({ present: {}, passing: {} })]);
  const sites = { ...saved.sites };
  for (const [site, keys] of Object.entries(passing)) sites[site] = [...(sites[site] || []).filter((k) => !keys.some((n) => bare(n) === bare(k))), ...keys];
  return { ...saved, sites, present };
}

// The popup and the service worker sometimes write at the same time: one after the other.
export function update(key, change, area = chrome.storage.local, fallback = DEFAULTS[key]) {
  return navigator.locks.request(`offtopus:${key}`, async () => {
    const current = (await area.get({ [key]: fallback }))[key];
    const next = await change(structuredClone(current));
    if (next !== undefined) await area.set({ [key]: next });
    return next === undefined ? current : next;
  });
}

// A nickname replaces the name everywhere. real keeps the true one.
export async function listExtensions() {
  const [all, { nicks }] = await Promise.all([chrome.management.getAll(), chrome.storage.local.get({ nicks: {} })]);
  return all.filter((e) => e.type === 'extension' && e.id !== chrome.runtime.id).map((e) => (nicks[e.id] ? { ...e, name: nicks[e.id], real: e.name } : e));
}

const byName = (exts) => { const n = new Map(exts.map((e) => [e.id, e.name])); return (a, b) => n.get(a).localeCompare(n.get(b), L.code, { sensitivity: 'base' }); };

// Sorts new extensions, forgets the ones that were uninstalled. An extension that comes back goes to
// its former group.
export function arrange(groups, exts, homes = {}) {
  const first = !groups;
  const next = first
    ? CATEGORIES.map(({ id, color, glyph, remind = false }) => ({ id, name: L.groups[id], color, glyph, remind, items: [] }))
    : groups.map((g) => ({ ...g, name: named('groups', g), items: g.items.filter((id) => exts.some((e) => e.id === id)) }));
  const placed = new Set(next.flatMap((g) => g.items));
  for (const e of exts) {
    if (placed.has(e.id)) continue;
    (next.find((g) => g.id === homes[e.id]) || next.find((g) => g.id === classify(e)) || next.find((g) => g.id === 'other')).items.push(e.id);
  }
  if (first) next.forEach((g) => g.items.sort(byName(exts)));
  return next;
}

// Where each extension lives, even once uninstalled.
export const placesOf = (groups, homes) => ({ ...homes, ...Object.fromEntries(groups.flatMap((g) => g.items.map((id) => [id, g.id]))) });

// A new version of Offtopus can bring new groups and know more extensions. Only what was left in
// “Other” is sorted again: everything else stays where it is.
export const SORTING = 2;
export function catchUp(groups, exts) {
  const next = groups.map((g) => ({ ...g, items: [...g.items] }));
  const missing = CATEGORIES.filter(({ id }) => ['social', 'games'].includes(id) && !next.some((g) => g.id === id));
  next.splice(next.findIndex((g) => g.id === 'media') + 1 || next.length, 0, ...missing.map(({ id, color, glyph }) => ({ id, name: L.groups[id], color, glyph, remind: false, items: [] })));
  const other = next.find((g) => g.id === 'other');
  for (const e of exts.filter((x) => other?.items.includes(x.id))) {
    const home = next.find((g) => g.id === classify(e));
    if (!home || home === other) continue;
    other.items = other.items.filter((id) => id !== e.id);
    home.items.push(e.id);
  }
  return next;
}

// What a rule refers to: a whole group or an extension.
export const expand = (keys, groups) => [...new Set(keys.flatMap((k) => (k[0] === 'g' ? (groups || []).find((g) => g.id === k.slice(2))?.items || [] : [k.slice(2)])))];
export const bare = (key) => key.replace(/^-/, '');

// What the open sites ask for. One site needing an extension is enough to keep it on; when its group
// goes off, a protected extension is spared.
export function wishes(open, { sites, groups, locked }) {
  const keys = open.flatMap((site) => sites[site] || []);
  const on = expand(keys.filter((k) => k[0] !== '-'), groups);
  const cuts = keys.filter((k) => k[0] === '-').map(bare);
  return { on, off: expand(cuts, groups).filter((id) => !on.includes(id) && (!locked?.[id] || cuts.includes(`e:${id}`))) };
}

// Backup: the groups, the modes and the rules, never the visited sites or the measurements.
// Chrome syncs it between the computers of the same account.
const KEPT = ['groups', 'homes', 'sorting', 'locked', 'minuteries', 'sites', 'modes', 'nicks', 'settings'];
const PIECE = 7000; // a synced item cannot exceed 8 KB

export async function snapshot() {
  const { groups, ...rest } = Object.fromEntries(Object.entries(await load()).filter(([k]) => KEPT.includes(k)));
  if (!groups) return null;
  // These settings are agreed to on each computer.
  const { remind, notify, newcomers, ...settings } = rest.settings;
  return { offtopus: 1, ...rest, settings, groups: groups.map((g) => ({ ...g, items: [] })) };
}

export async function backUp() {
  const text = JSON.stringify(await snapshot());
  const pieces = Object.fromEntries(Array.from({ length: Math.ceil(text.length / PIECE) }, (_, i) => [`copie${i}`, text.slice(i * PIECE, (i + 1) * PIECE)]));
  await chrome.storage.sync.set({ copies: Object.keys(pieces).length, ...pieces }).catch(() => {}); // no account or no room: too bad
}

// The file can come from anywhere: only take what has the right shape.
const isText = (v) => typeof v === 'string';
const isIds = (v) => Array.isArray(v) && v.every(isText);
const only = (map, good) => Object.fromEntries(Object.entries(map && typeof map === 'object' ? map : {}).filter(([, v]) => good(v)));
const isHours = (h) => ['week', 'end', 'all'].includes(h?.days) && [h.from, h.to].every((m) => Number.isInteger(m) && m >= 0 && m < 1440);
const cleanModes = (modes) => (Array.isArray(modes) ? modes : []).filter((m) => isText(m?.id) && isText(m.name) && (m.auto ? m.id in READY : isIds(m.on) && isIds(m.off)))
  .map(({ id, name, glyph, auto, on, off, hours }) => ({ id, name: name.slice(0, 24), glyph: isText(glyph) ? glyph : 'star', ...(auto ? { auto: true } : { on, off }), ...(isHours(hours) ? { hours } : {}) }));

export async function restore(copy) {
  if (copy?.offtopus !== 1 || !Array.isArray(copy.groups)) return false;
  const groups = copy.groups.filter((g) => isText(g?.id) && isText(g.name)).map(({ id, name, color, glyph, remind, mine }) => ({
    id, name: name.slice(0, 24), color: COLORS.includes(color) ? color : COLORS[0], glyph: isText(glyph) ? glyph : 'star', remind: remind === true, mine: mine === true, items: [],
  }));
  if (!groups.some((g) => g.id === 'other')) return false;
  const { settings } = await load();
  const { unusedDays, autoReload, lang } = copy.settings || {};
  await chrome.storage.local.set({
    groups,
    homes: only(copy.homes, isText),
    sorting: Number(copy.sorting) || 0,
    locked: only(copy.locked, (v) => typeof v === 'boolean'),
    minuteries: only(copy.minuteries, Number.isFinite),
    sites: only(copy.sites, isIds),
    modes: copy.modes ? cleanModes(copy.modes) : null,
    nicks: only(copy.nicks, (v) => isText(v) && v.length <= 40),
    settings: { ...settings, unusedDays: Number.isFinite(unusedDays) ? unusedDays : settings.unusedDays, autoReload: autoReload === true, lang: isText(lang) ? lang : '' },
  });
  return true;
}

export async function restoreFromSync() {
  try {
    const { copies = 0, ...pieces } = await chrome.storage.sync.get(null);
    return copies ? await restore(JSON.parse(Array.from({ length: copies }, (_, i) => pieces[`copie${i}`]).join(''))) : false;
  } catch { return false; }
}

// At first, two kinds are protected from “turn everything off”: password managers, and the extensions
// that would close the tabs they put to sleep.
export function firstLocks(groups, exts) {
  const ids = [...(groups.find((g) => g.id === 'security')?.items || []), ...exts.filter(keepsTabs).map((e) => e.id)];
  return Object.fromEntries(ids.map((id) => [id, true]));
}
// The same for an extension that arrives later. If you took the protection off, it stays off.
export const lockSleepers = (exts) => update('locked', (locked) => {
  const fresh = locked ? exts.filter((e) => keepsTabs(e) && !(e.id in locked)) : [];
  fresh.forEach((e) => { locked[e.id] = true; });
  return fresh.length ? locked : undefined;
});
export const lockedIn = (locked) => Object.keys(locked || {}).filter((id) => locked[id]);

// Extensions of the groups to remind you of in the cart.
export const watchedIn = (groups) => (groups || []).filter((g) => g.remind).flatMap((g) => g.items);
