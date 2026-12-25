// From the plain text of a language to what the interface calls: how to count, to list names, to tell a
// time. The text itself is in the other files of this folder.

import { filler, signsOf } from './fill.js';

// What most sentences are given, in the order the interface gives it. The others are written below.
export const GIVEN = {
  bar: { nothing: 'word', nobody: 'word', noMode: 'word', openSite: 'site' },
  voice: { quote: 'text' },
  announce: { locked: 'who n', fixed: 'who', only: 'who site', save: 'name' },
  report: { kept: 'who n', refused: 'who' },
  tabs: { spared: 'names' },
  site: { menu: 'site', dropped: 'names site' },
  tile: { count: 'on all', more: 'name', off: 'name on all' },
  row: { more: 'name', managed: 'name' },
  mode: { full: 'name', more: 'name', leave: 'name', left: 'name', kept: 'name', created: 'name', removed: 'name', remembers: 'n', keepIn: 'name', holds: 'on off' },
  past: { yesterday: 'time', on: 'names', off: 'names', new: 'names', updated: 'names', gone: 'names', back: 'time' },
  list: { title: 'n' },
  hunt: { paused: 'n', guilty: 'names', guiltyText: 'n', back: 'n', more: 'names' },
  heat: { count: 'n', on: 'host', others: 'n names', picture: 'n' },
  card: { gained: 'name', asks: 'name', habitText: 'n site', hourly: 'name', twins: 'n what', twinsText: 'names', keep: 'name', stale: 'name', forgotten: 'name n', newcomer: 'name' },
  clear: { offer: 'n', offerText: 'n', halfway: 'n', at: 'i n', ask: 'name', were: 'n', closed: 'n' },
  settings: { without: 'names', forgetSite: 'site', listed: 'n' },
};

export function build(code, T) {
  const tag = code.replace('_', '-');
  const [space, comma, stop] = signsOf(tag);
  const fill = filler(tag);
  const ext = (n) => fill(T.ext, { n });
  const say = (text, values = {}) => fill(text, 'n' in values ? { ext: ext(values.n), ...values } : values);

  const and = new Intl.ListFormat(tag, { type: 'conjunction' });
  const between = and.formatToParts(['a', 'b', 'c'])[1].value;
  const listOf = (names, max = 3) => (names.length <= max ? and.format(names) : say(T.others, { names: names.slice(0, max - 1).join(between), n: names.length - max + 1 }));

  // Pieces of a sentence rather than names: Chinese and Japanese put a comma there.
  const both = (pieces) => (space ? and.format(pieces) : pieces.join(comma));

  const mb = (n) => say(T.time.mb, { n });
  const weight = (n) => (n < 10 ? `< ${mb(10)}` : mb(n));
  const seconds = (ms) => { const digits = ms < 1000 ? 2 : 1; return say(T.time.second, { n: (ms / 1000).toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits }) }); };
  // later: “in 2 days”. Some languages do not say it like “for 2 days”.
  const duration = (minutes, later) => {
    const m = Math.max(1, Math.round(minutes));
    if (m < 60) return say(T.time.min, { n: m });
    if (m >= 1440) return say((later && T.time.dayIn) || T.time.day, { n: Math.round(m / 1440) });
    return m % 60 ? say(T.time.both, { h: Math.floor(m / 60), m: (m % 60).toLocaleString(tag, { minimumIntegerDigits: 2 }) }) : say(T.time.hour, { n: m / 60 });
  };
  const clock = (minutes) => new Date(2000, 0, 1, 0, minutes).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' });
  const ago = (days) => (days < 1 ? T.ago.today : days < 2 ? T.ago.yesterday : say(T.ago.days, { n: Math.floor(days) }));

  const L = { ...T };
  for (const [part, sentences] of Object.entries(GIVEN)) {
    L[part] = { ...T[part] };
    for (const [key, given] of Object.entries(sentences)) {
      const names = given.split(' ');
      L[part][key] = (...values) => say(T[part][key], Object.fromEntries(names.map((name, i) => [name, values[i]])));
    }
  }

  const { announce: A, report: R, site: S, mode: M, hunt: H, heat: W, card: C, clear: D, settings: P } = T;
  const turn = (on, name) => say(on ? T.turnOn : T.turnOff, { name });
  const who = (names) => (names.length === 1 ? names[0] : ext(names.length));
  // A whole word in capitals loses its accents in Greek, a first letter does not.
  const capital = (text) => text.charAt(0).toLocaleUpperCase(tag === 'el' ? 'en' : tag) + text.slice(1);
  const during = (text, minutes) => (minutes ? say(text, { time: duration(minutes) }) : '');

  Object.assign(L, {
    code: tag, space, comma, stop, between, say, listOf, both, duration, seconds, weight, clock, ext,
    number: (n) => n.toLocaleString(tag),
    capital,
    unit: T.time.mb.replace('{n}', '').trim(),
  });
  L.ask = {
    history: T.ask.history,
    ...Object.fromEntries(['on', 'off', 'here', 'reads', 'fresh'].map((kind) => [kind, (n) => (n ? say(T.ask[kind], { n }) : T.ask[`none${kind[0].toUpperCase()}${kind.slice(1)}`])])),
  };
  Object.assign(L.announce, {
    everything: (names) => (names ? say(A.allBut, { names }) : A.all),
    always: (on, w, site) => say(on ? A.alwaysOn : A.alwaysOff, { who: w, site }),
    visit: (on, w, site) => say(on ? A.visitOn : A.visitOff, { who: w, site }),
    already: (on, w) => say(on ? A.alreadyOn : A.alreadyOff, { who: w || A.every }),
    will: (on, names, delay, minutes) => say(on ? A.on : A.off, {
      who: who(names),
      list: names.length === 1 ? '' : say(A.list, { names: listOf(names) }),
      when: delay ? say(A.delay, { time: duration(delay, true) }) : during(A.during, minutes),
    }),
    enter: (name, minutes) => say(A.enter, { name, when: during(A.during, minutes) }),
  });
  Object.assign(L.report, {
    done: (on, names, minutes) => say(on ? R.on : R.off, { who: who(names), n: names.length, when: during(R.during, minutes) }),
    later: (on, names, delay) => say(on ? R.laterOn : R.laterOff, { who: who(names), n: names.length, time: duration(delay, true) }),
    freed: (text, n) => say(R.freed, { text, mb: mb(n) }),
  });
  L.tabs.closed = (n, many) => say(many ? T.tabs.closedMany : T.tabs.closed, { n });
  Object.assign(L.site, {
    pin: (rule, site) => say(rule === 'on' ? S.pinOn : S.pinOff, { site }),
    needed: (sites) => say(S.needed, { sites: listOf(sites), n: sites.length }),
    ruled: ({ site, only, once, off, names }, needed) => say(S.ruled[off ? (needed ? 'waiting' : once ? 'visitOff' : 'off') : once ? 'visit' : only ? 'only' : 'on'], { site, names, needed }),
  });
  L.tile.on = (name) => turn(true, name);
  L.tile.removed = (name, full) => say(full ? T.tile.removedFull : T.tile.removed, { name });
  L.row.flip = (on, name) => turn(!on, name);
  L.menu = { ...T.menu, after: (minutes) => say(T.menu.after, { time: duration(minutes, true) }) };
  Object.assign(L.mode, {
    fresh: M.add,
    enter: (name) => L.announce.enter(name),
    entered: (name, on, off) => say(M.entered, { name, what: on || off ? both([on && say(M.enteredOn, { n: on }), off && say(M.enteredOff, { n: off })].filter(Boolean)) : M.enteredSame }),
    until: (minutes) => say(M.until, { time: clock(minutes) }),
    presets: { work: (off) => say(M.presets.work, { off }), shopping: (off) => (off ? say(M.presets.shoppingOff, { off }) : M.presets.shopping), eco: M.presets.eco },
  });
  Object.assign(L.past, {
    everything: A.all,
    by: { ...T.past.by, mode: (name) => say(T.past.by.mode, { name }), left: (name) => say(T.past.by.left, { name }) },
    since: (on, time, cause) => say(on ? T.past.sinceOn : T.past.sinceOff, { time, cause }),
  });
  L.list.missing = (n) => (n ? say(T.list.missing, { n }) : T.list.complete);
  Object.assign(L.hunt, {
    left: (n) => (n > 1 ? say(H.left, { n }) : H.last),
    changed: (days) => say(H.changed, { ago: ago(days) }),
    never: (site) => say(S.pinOff, { site }),
  });
  Object.assign(L.heat, {
    stop: H.stop,
    late: (ms) => say(W.late, { time: seconds(ms) }),
    text: (reload) => (reload ? `${W.text}${space}${W.textReload}` : W.text),
    weigh: (n) => (n ? say(W.weigh, { n }) : W.nothing),
    againHint: (here) => (here ? W.againHere : W.againOpen),
    slower: (ms) => say(W.slower, { time: seconds(ms) }),
    size: (n) => (n ? say(W.sizeRest, { n }) : W.size),
  });
  L.rights = { ...Object.fromEntries(Object.entries(T.rights).map(([key, text]) => [key, () => text])), cookies: (all) => (all ? T.rights.allCookies : T.rights.cookies) };
  Object.assign(L.card, {
    gainedText: (can, days) => say(C.gainedText, { can, ago: ago(days) }),
    habit: (on, name) => say(on ? C.habitOn : C.habitOff, { name }),
    heavy: (name, slow) => say(slow === 2 ? C.slowsYours : slow ? C.slowsAll : C.heavy, { name }),
    heavyText: (ms, n, host) => capital(say(C.heavyText, {
      what: both([ms && say(C.heavySlow, { time: seconds(ms) }), n && say(C.heavyMb, { mb: mb(n) })].filter(Boolean)),
      where: host ? say(C.heavyWhere, { host }) : '',
    })),
    staleText: (n, size) => say(size ? C.staleMb : C.staleText, { n, mb: mb(size) }),
    newcomerText: (group, all) => say(C.newcomerText, { group, reads: all ? C.newcomerReads : '' }),
  });
  L.clear.left = (n) => (n ? say(D.left, { n }) : D.none);
  L.clear.freed = (n) => say(D.freed, { mb: mb(n) });
  L.cart = {
    ...T.cart,
    where: (cart, shop) => say(cart ? T.cart.cart : T.cart.payment, { shop }),
    on: (name) => turn(true, name),
    always: (shop) => say(S.pinOn, { site: shop }),
    end: (n, always) => say(always ? T.cart.endLeaving : T.cart.end, { n }),
  };
  Object.assign(L.settings, {
    past: T.past.title,
    shops: (n, never) => say(never ? P.shopsNever : P.shops, { n, never }),
    days: (n) => duration(n * 1440, true),
  });
  return L;
}
