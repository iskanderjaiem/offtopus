// Modes: a full set of extensions, called back in one move. Like a phone's focus modes, leaving one
// puts everything back as it was. Pure functions: no action here.

import { named } from './lang.js';

// Ready to use, with nothing to set: the usual state, except for a few groups.
// on: one extension of the group must run. off: none. keep: everything goes off, except these groups.
export const READY = {
  work: { glyph: 'briefcase', off: ['cashback', 'media', 'social', 'games', 'crypto'] },
  shopping: { glyph: 'bag', on: ['cashback'], off: ['adblock'] },
  eco: { glyph: 'leaf', keep: ['adblock', 'vpn', 'security'] },
};

// modes: [{ id, name, glyph, auto }] or, once customised, [{ id, name, glyph, on, off, hours }].
export const listModes = (modes) => (modes || Object.keys(READY).map((id) => ({ id, name: '', glyph: READY[id].glyph, auto: true })))
  .map((m) => ({ ...m, name: named('modes', m) }));

const itemsIn = (groups, ids) => groups.filter((g) => ids.includes(g.id)).flatMap((g) => g.items);

// A ready-made mode that would change nothing here is not offered.
export function useful(mode, groups) {
  if (!mode.auto) return true;
  const { on, off, keep } = READY[mode.id];
  if (keep) return groups.some((g) => !keep.includes(g.id) && g.items.length);
  return itemsIn(groups, on || off).length > 0;
}

// The state of an extension, leaving aside what an open site changed for its visit.
export const resting = (e, held) => (held[e.id] ? held[e.id] === 'off' : e.enabled);
export const stateOf = (exts, held) => ({
  on: exts.filter((e) => resting(e, held)).map((e) => e.id),
  off: exts.filter((e) => !resting(e, held)).map((e) => e.id),
});

// The usual state, the one you get back when leaving: as before the modes, plus what was installed since.
export function normalState(mode, exts, held) {
  const now = stateOf(exts, held);
  if (!mode) return now;
  const known = new Set([...mode.before.on, ...mode.before.off]);
  const added = (ids) => ids.filter((id) => !known.has(id));
  return { on: [...mode.before.on, ...added(now.on)], off: [...mode.before.off, ...added(now.off)] };
}

// What a mode wants: { id: on or not }. An extension missing from the result stays as it is.
// normal: the state before the modes, { on, off }.
export function goals(mode, { exts, groups, locked, memory, normal }) {
  const list = mode.auto ? normal : mode;
  const known = new Map([...list.off.map((id) => [id, false]), ...list.on.map((id) => [id, true])]);
  const want = new Map();
  for (const e of exts) {
    if (known.has(e.id)) { want.set(e.id, known.get(e.id)); continue; }
    if (mode.auto) continue;
    // Installed since: off if its whole group is off, otherwise left alone.
    const others = (groups.find((g) => g.items.includes(e.id))?.items || []).filter((id) => known.has(id));
    if (others.length && !others.some((id) => known.get(id))) want.set(e.id, false);
  }
  if (mode.auto) {
    const { on = [], off = [], keep } = READY[mode.id];
    if (keep) { const spared = new Set(itemsIn(groups, keep)); exts.forEach((e) => { if (!spared.has(e.id)) want.set(e.id, false); }); }
    itemsIn(groups, off).forEach((id) => want.set(id, false));
    for (const g of groups.filter((x) => on.includes(x.id))) {
      if (g.items.some((id) => want.get(id))) continue;
      const usual = (memory[g.id] || []).filter((id) => g.items.includes(id));
      (usual.length ? usual : g.items).forEach((id) => want.set(id, true));
    }
  }
  // A protected extension is never turned off by a mode.
  for (const id of locked) if (want.get(id) === false) want.delete(id);
  return want;
}

export const asMap = ({ on, off }) => new Map([...off.map((id) => [id, false]), ...on.map((id) => [id, true])]);
export const asLists = (want) => ({ on: [...want].filter(([, v]) => v).map(([id]) => id), off: [...want].filter(([, v]) => !v).map(([id]) => id) });

// What has to change to get there. An open site keeps the upper hand until the end of its visit.
export function moves(want, { exts, held, sites }) {
  const next = { ...held };
  const on = [];
  const off = [];
  for (const e of exts) {
    if (!want.has(e.id)) continue;
    const goal = want.get(e.id);
    const now = sites.on.includes(e.id) ? true : sites.off.includes(e.id) ? false : goal;
    if (now === goal) delete next[e.id]; else next[e.id] = now ? 'on' : 'off';
    if (now && !e.enabled && e.mayEnable !== false) on.push(e.id);
    if (!now && e.enabled && e.mayDisable) off.push(e.id);
  }
  return { on, off, held: next };
}

// Was anything turned on or off since this mode started? A timer does not count.
export function changed(mode, { exts, held, timers }) {
  if (!mode) return false;
  const want = asMap(mode.want);
  return exts.some((e) => want.has(e.id) && !timers[e.id] && resting(e, held) !== want.get(e.id) && (want.get(e.id) ? e.mayEnable !== false : e.mayDisable));
}

// Schedules: { days: 'week' | 'end' | 'all', from, to } in minutes since midnight.
const DAYS = { week: [1, 2, 3, 4, 5], end: [6, 0], all: [0, 1, 2, 3, 4, 5, 6] };

// The current slot, or the next one.
export function slot({ days, from, to }, now) {
  const today = new Date(now);
  const at = (d, minutes) => +new Date(today.getFullYear(), today.getMonth(), today.getDate() + d, 0, minutes);
  for (let d = -1; d < 9; d++) {
    if (!DAYS[days].includes(new Date(at(d, 0)).getDay())) continue;
    const end = at(to > from ? d : d + 1, to);
    if (end > now) return { start: at(d, from), end };
  }
  return null;
}

// The next time a schedule starts, the current mode ends, or a group or an extension changes.
export function nextChange(modes, mode, now, hours = {}) {
  const starts = modes.filter((m) => m.hours).map((m) => { const s = slot(m.hours, now); return s.start > now ? s.start : slot(m.hours, s.end).start; });
  return Math.min(...starts, ...Object.values(hours).map((h) => stand(h, now).until), mode?.until > now ? mode.until : Infinity);
}

// The hours of a group or an extension: on during the slot, off until the next one. mark: the same as long
// as nothing has to change.
export function stand(hours, now) {
  const { start, end } = slot(hours, now);
  return start <= now ? { on: true, until: end, mark: start } : { on: false, until: start, mark: -start };
}

// What the hours that just changed ask for: { id: on or not }. An extension with its own hours does not
// follow those of its group, and a protected one is not turned off with its group.
export function timed(due, { hours, groups, locked }) {
  const want = new Map();
  for (const [key, { on }] of due.filter(([k]) => k[0] === 'g')) {
    for (const id of groups.find((g) => g.id === key.slice(2))?.items || []) if (!hours[`e:${id}`] && (on || !locked?.[id])) want.set(id, on);
  }
  for (const [key, { on }] of due.filter(([k]) => k[0] === 'e')) want.set(key.slice(2), on);
  return want;
}

// An icon based on the name you give it.
const HINTS = [
  ['briefcase', /\b(travail|boulot|bureau|pro|work|office|job|client\w*)\b/], ['bag', /\b(shopping|achats?|courses|soldes|shop|buy)\b/],
  ['leaf', /\b(eco|econom\w*|leger|batterie|battery|saver|light|calme|focus)\b/], ['book', /\b(etudes?|ecole|cours|fac|revision\w*|lecture|study|school|class|reading|exams?)\b/],
  ['game', /\b(jeux?|gam\w*|play)\b/], ['moon', /\b(soir\w*|nuit|night|evening|sleep)\b/], ['house', /\b(maison|perso\w*|famille|home|personal|family|week ?end)\b/],
  ['play', /\b(videos?|films?|series?|netflix|movies?|stream\w*|musique|music)\b/], ['screen', /\b(presentations?|presenter|demos?|reunions?|meetings?|visio|call)\b/], ['code', /\b(dev\w*|code|coding|debug)\b/],
];
export const glyphFor = (name) => HINTS.find(([, re]) => re.test(name))?.[0] || 'star';
