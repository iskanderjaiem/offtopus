// Understands “turn off all cashback extensions”, typed or spoken.
// Pure functions: no action here, only interpretation. The words of each language are in speech/.

import { CATEGORIES, headOf, normalize } from './classify.js';
import { G, L } from './lang.js';

let tuned; // the grammar VERBS was made for
let VERBS;
function tune() {
  if (tuned === G) return;
  tuned = G;
  VERBS = new RegExp(`\\b(?:(${G.keep})|(${G.off})|(${G.on}))\\b`, 'g');
}

function takeDuration(s) {
  for (const [re, minutes] of G.durations) {
    const lead = new RegExp(`\\b${G.lead}${re.source.replace(/^\\b/, '')}`);
    const m = lead.exec(s) || re.exec(s);
    const value = m ? Math.min(minutes(re.exec(m[0])), 7 * 1440) : 0;
    if (value > 0) {
      const later = G.later.test(m[0]);
      return { minutes: later ? 0 : value, delay: later ? value : 0, rest: `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}` };
    }
  }
  return { minutes: 0, delay: 0, rest: s };
}

// Most languages go through word lists first, see speech/common.js.
const read = (text) => (G.read || normalize)(text);
const show = (text) => (G.show ? G.show(text) : text);
const clean = (s) => s.replace(G.filler, ' ').replace(/\s+/g, ' ').trim();
const singular = (s) => s.split(' ').map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ');
const tight = (s) => singular(s).replace(/ /g, '');

function similarity(a, b) {
  if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}

// Everything that can be named: the groups, each extension with its nickname, then the modes.
export function buildCatalog(groups, exts, modes = []) {
  tune();
  G.know?.([...groups.map((g) => g.name), ...exts.flatMap((e) => [e.name, headOf(e.name)]), ...modes.map((m) => m.name)].map(normalize));
  const entries = [];
  for (const g of groups) {
    const base = CATEGORIES.some((c) => c.id === g.id);
    const name = clean(read(g.name));
    const keys = new Set([name, ...(base ? G.alias[g.id] : [])]);
    if (!base || g.name !== L.groups[g.id]) {
      for (const w of name.split(' ')) if (w.length > 3) keys.add(w);
    }
    entries.push({ type: 'group', id: g.id, label: g.name, keys: [...keys].filter(Boolean) });
  }
  for (const e of exts) {
    const names = [e.name, headOf(e.name), e.shortName, e.real && headOf(e.real)];
    entries.push({ type: 'ext', id: e.id, label: e.name, keys: [...new Set(names.filter(Boolean).map(read))].filter((k) => k.length > 1) });
  }
  for (const m of modes) entries.push({ type: 'mode', id: m.id, label: m.name, keys: [read(m.name), ...(m.name === L.modes[m.id] ? G.mode.alias[m.id] : [])] });
  return entries;
}

function score(part, key) {
  if (part === key) return 100;
  if (tight(part) === tight(key)) return 97;
  if (part.length > 2 && key.startsWith(part + ' ')) return 88;
  if (key.length > 3 && part.startsWith(key + ' ')) return 86;
  const words = part.split(' ');
  const inKey = key.split(' ');
  // “chat gpt” for ChatGPT search
  if (part.length > 4 && inKey.some((_, i) => i && tight(inKey.slice(0, i).join(' ')) === tight(part))) return 87;
  if (part.length > 2 && words.every((w) => inKey.some((k) => k === w || (w.length > 3 && k.startsWith(w))))) return 82;
  // A name with the ending of its case: “Bitwardent”, “Bitwardenin”
  if (G.cases && part.length > 4 && words.every((w) => inKey.some((k) => k.length > 3 && w.startsWith(k) && w.length < k.length + 5))) return 81;
  return 0;
}

function resolve(part, raw, catalog) {
  const rank = (fn) => catalog
    .map((c) => ({ c, s: Math.max(0, ...c.keys.map(fn)) + (c.type === 'group' ? 1 : 0) }))
    .sort((a, b) => b.s - a.s);

  const [best, ...others] = rank((k) => score(part, k));
  if (best && best.s >= 80) {
    // “ublock” means both uBlock Origin and uBlock Origin Lite.
    if (best.c.type === 'ext' && best.s < 97) {
      return [best, ...others].filter((r) => r.c.type === 'ext' && r.s >= best.s - 6).map((r) => r.c);
    }
    return [best.c];
  }

  // Several groups named in a row: “vpn crypto cashback”.
  const found = [];
  let rest = ` ${part} `;
  const keys = catalog.flatMap((c) => c.keys.map((k) => ({ c, k })))
    .filter(({ c, k }) => k.length > (c.type === 'ext' ? 3 : 1))
    .sort((a, b) => b.k.length - a.k.length);
  for (const { c, k } of keys) {
    if (rest.includes(` ${k} `)) {
      rest = rest.replace(` ${k} `, '  ');
      if (!found.includes(c)) found.push(c);
    }
  }
  if (found.length) return found;

  const sounds = [G.sound(part), G.sound(raw)].filter((p) => p.length > 2);
  const [near] = rank((k) => Math.max(0, ...sounds.map((p) => similarity(p, G.sound(k)))) * 100);
  return near && near.s >= 75 ? [near.c] : [];
}

function targetsOf(text, catalog) {
  const found = [];
  const unknown = [];
  const whole = clean(text);
  if (!whole) return { found, unknown };
  const exact = catalog.find((c) => c.keys.some((k) => k === whole || clean(k) === whole));
  const parts = exact ? [text] : text.split(G.and);
  for (const p of parts) {
    const part = clean(p);
    if (!part) continue;
    const hits = resolve(part, p.trim(), catalog);
    if (hits.length) hits.forEach((h) => { if (!found.includes(h)) found.push(h); });
    else unknown.push(show(p.trim().replace(G.articles, '')));
  }
  return { found, unknown };
}

// Separates the place from the rest. site: the one in the open tab, if there is one.
function takePlace(raw, site) {
  const address = G.address.exec(raw);
  let s = read((address ? raw.replace(address[0], ' ') : raw).replace(/[,;+&/،、，；]/g, ` ${G.join} `));
  const always = s.search(G.always) >= 0;
  const only = s.search(G.only) >= 0;
  const never = s.search(G.never) >= 0;
  // “on youtube” means “here” when you are there.
  const label = site ? normalize(site.split('.').slice(-2)[0]) : '';
  const here = new RegExp(`\\b(?:${G.here}${label.length > 2 ? `|${G.onSite(label)}` : ''})\\b`);
  const named = always || only || never ? G.named : null;
  let place = null;
  if (address) { const [host, ...part] = address[1].split('/').filter(Boolean); place = [host.toLowerCase().replace(/^www\./, ''), ...part].join('/'); }
  else if (here.test(s)) { place = site || '?'; s = s.replace(here, ' '); } else if (named?.test(s)) { const [all, name = all] = named.exec(s); place = `?${name}`; s = s.replace(named, ' '); }
  s = s.replace(G.always, ' ');
  if (place) s = s.replace(G.only, ' ').replace(G.never, ' ');
  // Without “always” or “never”, “turn off the ad blocker here” only applies to this visit.
  const lasting = always || only || never || (place !== null && place !== site);
  return { s: s.replace(/\s+/g, ' ').trim(), place, only, never: never && place !== null, lasting };
}

// “Work mode”, “leave the mode”, “create a presentation mode”. “Dark mode” is not one of them.
function takeMode(raw, s, catalog) {
  const { word, leave, save, extra, nameIn } = G.mode;
  if (!word.test(s)) return null;
  if (catalog.some((c) => c.type !== 'mode' && c.keys.some((k) => word.test(k) && ` ${s} `.includes(` ${k} `)))) return null;
  const { minutes, rest } = takeDuration(s);
  const wanted = clean(rest.replace(extra, ' ').replace(VERBS, ' '));
  const [hit] = wanted ? resolve(wanted, wanted, catalog.filter((c) => c.type === 'mode')) : [];
  if (save.test(rest)) { const name = (nameIn(raw) || '').trim().slice(0, 24); return { act: 'save', name: name && name[0].toUpperCase() + name.slice(1) }; }
  if (leave.test(rest)) return { act: 'leave' };
  return hit ? { act: 'enter', id: hit.id, name: hit.label, minutes } : { act: 'enter', unknown: show(wanted) };
}

// Returns null if the sentence is not a command: it is then a search.
export function parse(sentence, catalog, site = null) {
  tune();
  const raw = sentence || '';
  const none = { undo: false, clauses: [], unknown: [] };
  const text = read(raw);
  const spoken = G.prepare(text);
  if (G.hunt.test(spoken)) return { ...none, hunt: true };
  if (G.weigh.test(spoken)) return { ...none, weigh: true };
  const ask = Object.keys(G.ask).find((kind) => G.ask[kind].test(text));
  if (ask) return { ...none, ask };
  const mode = takeMode(raw, spoken, catalog);
  if (mode && !mode.unknown && (mode.act !== 'enter' || mode.id)) return { ...none, mode };
  const things = catalog.filter((c) => c.type !== 'mode');
  const cmd = parseChange(raw, things, site);
  return mode?.unknown && (!cmd || cmd.unknown.length || !cmd.clauses.length) ? { ...none, mode } : cmd;
}

function parseChange(text, catalog, site) {
  const at = takePlace(text, site);
  let s = G.prepare(at.s);
  // “Never turn off” asks to turn on. “Never turn on” already asks to turn off.
  const reversed = at.never && !G.stopDoing.test(s);
  s = s.replace(G.stopDoing, G.offWord);
  if (!s) return null;
  if (G.undo.test(s)) return { undo: true, clauses: [], unknown: [] };

  let verbs = [...s.matchAll(VERBS)];
  // “Always the ad blocker here”, “no ad blocker here, ever”: no verb, but the intention is clear.
  const bare = !verbs.length && at.place;
  const without = at.never || G.without.test(s);
  if (bare && (at.lasting || without)) { s = `${without ? G.offWord : G.onWord} ${s.replace(G.without, ' ')}`; verbs = [...s.matchAll(VERBS)]; }
  if (!verbs.length) return null;

  const clauses = [];
  const early = takeDuration(s.slice(0, verbs[0].index));
  verbs.forEach((m, i) => {
    const end = i + 1 < verbs.length ? verbs[i + 1].index : s.length;
    const { minutes, delay, rest } = takeDuration(s.slice(m.index + m[0].length, end));
    const [head, ...tail] = rest.split(G.except);
    // “In ten minutes, turn off…”, “except my passwords, turn off everything”.
    if (!i) tail.push(...early.rest.split(G.except).slice(1));
    const { found, unknown } = targetsOf(head, catalog);
    const except = targetsOf(tail.join(` ${G.plus || G.join} `), catalog);
    // “Everything off” is the same as “turn off everything”.
    const every = G.every.test(head) || (!i && !clean(head) && G.every.test(s.slice(0, m.index))) || (verbs.length === 1 && G.extensions.test(head));
    const keep = Boolean(m[1]);
    const on = Boolean(m[3]) !== (reversed && !bare);
    const all = keep || (!found.length && !unknown.length && every);
    if (!found.length && !unknown.length && !all) return;
    clauses.push({
      verb: on ? 'on' : 'off',
      all,
      targets: keep ? [] : found,
      except: keep ? found : except.found,
      unknown: [...unknown, ...except.unknown],
      minutes: minutes || (i || delay ? 0 : early.minutes),
      delay: delay || (i || minutes ? 0 : early.delay),
      place: at.place,
      only: at.only,
      lasting: at.lasting,
      // “turn the VPNs back on” restores the ones that were running, “all” turns every one of them on.
      restore: on && G.again.test(m[0]) && (all || !G.every.test(head)),
    });
  });

  if (!clauses.length) return { undo: false, clauses: [], unknown: [], verb: verbs[0][3] ? 'on' : 'off' };
  return { undo: false, clauses, unknown: clauses.flatMap((c) => c.unknown) };
}

const whole = (cmd) => cmd && (cmd.undo || cmd.hunt || cmd.weigh || cmd.ask || (cmd.mode && !cmd.mode.unknown) || (cmd.clauses.length && !cmd.unknown.length));

// Among several transcripts, keeps the first one that is fully understood.
export function pickTranscript(alternatives, catalog, site = null) {
  const read = alternatives.map((text) => ({ text, cmd: parse(text, catalog, site) }));
  return read.find((r) => whole(r.cmd))
    || read.find((r) => r.cmd?.clauses.some((c) => c.targets.length || c.all))
    || read[0];
}

// Turns an understood sentence into lists of extensions to turn off and on.
export function plan(cmd, { exts, groups, locked, memory }) {
  const state = new Map(exts.map((e) => [e.id, e.enabled]));
  const byId = new Map(exts.map((e) => [e.id, e]));
  const itemsOf = (t) => (t.type === 'ext' ? [t.id] : groups.find((g) => g.id === t.id)?.items || []);
  const steps = [];
  for (const c of cmd.clauses) {
    const named = new Set(c.targets.filter((t) => t.type === 'ext').map((t) => t.id));
    const spared = new Set(c.except.flatMap(itemsOf));
    let ids = c.all ? exts.map((e) => e.id) : c.targets.flatMap(itemsOf);
    if (c.restore) {
      const kept = new Set((c.all ? ['*'] : c.targets.filter((t) => t.type === 'group').map((t) => t.id)).flatMap((k) => memory[k] || []));
      const back = ids.filter((id) => named.has(id) || (kept.has(id) && !state.get(id)));
      if (back.length) ids = back;
    }
    ids = [...new Set(ids)].filter((id) => byId.has(id) && !spared.has(id));
    const step = { on: c.verb === 'on', ids: [], locked: [], fixed: [], minutes: c.minutes, delay: c.delay, targets: c.targets, all: c.all, except: c.except, place: c.place, only: c.only, lasting: c.lasting, restore: c.restore };
    for (const id of ids) {
      const e = byId.get(id);
      if (state.get(id) === step.on) continue;
      if (!step.on && locked.has(id) && !named.has(id)) step.locked.push(id);
      else if (step.on ? e.mayEnable === false : !e.mayDisable) step.fixed.push(id);
      else { step.ids.push(id); state.set(id, step.on); }
    }
    steps.push(step);
  }
  return steps;
}
