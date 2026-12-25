// Orders in a language, from lists of words. Each word it knows becomes a mark: “wyłącz reklamy tutaj”
// reads “_off _g_adblock _here”. What has no mark is a name. The marks then follow the same rules in every
// language: see commands.js.
//
// In the lists, commas separate the words and “*” stands for any ending. The keys:
// off, on, back (turn back on), keep (keep only), undo, all, extensions, and, not (except), but (the same,
// after what it spares), here, at (on a site), always, only, never, without, in (a delay), minute, hour, day,
// week, half (half an hour), quarter, mode, leave, create, normal, broken, weigh, history, what, reads,
// fresh, skip (words that say nothing), 1 to 60 (numbers in words, and “2 _hour” for one word that says “two
// hours”), and groups: other names for the groups.

import { normalize } from '../classify.js';

const LETTER = '[\\p{L}\\p{M}\\p{N}_]';
const escaped = (text) => text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
const TIME = '(?:(\\d+) )?_(minute|hour|day|week)(?: (?:_and )?(\\d+) _minute)?(?: _in\\b)?';
const MINUTES = { minute: 1, hour: 60, day: 1440, week: 10080 };
const VERB = /\b_(?:keep|off|back|on)\b/g;
const DUST = new RegExp(`${TIME}|\\b_(?:at|and|in|half|quarter)\\b`, 'g');

// spaced: false for a language that writes without spaces. ends: endings that follow an apostrophe, a hyphen
// or a colon after a name. glue: a letter that means “and” at the start of a word. counted: “hour” alone
// says nothing, it takes “one hour”.
export function orders(words, { spaced = true, ends = '', glue = '', counted = false } = {}) {
  const { groups, ...marks } = words;
  const phrases = new Map();
  const add = (list, mark) => {
    for (const phrase of (list || '').split(',').map((p) => p.trim()).filter(Boolean)) {
      const plain = phrase.split(/\s+/).map((w) => normalize(w) + (w.endsWith('*') ? '*' : '')).join(' ');
      if (plain && !phrases.has(plain)) phrases.set(plain, mark);
    }
  };
  for (const [id, list] of Object.entries(groups)) add(list, `_g_${id}`);
  for (const [mark, list] of Object.entries(marks)) add(list, /^\d/.test(mark) ? mark : mark === 'skip' ? '' : `_${mark}`);

  let known = ''; // the names on this computer: without spaces, nothing else says where a name ends
  let search;
  let stems; // the phrases with a “*”
  const pattern = (phrase) => escaped(phrase).replaceAll('\\*', '[\\p{L}\\p{M}]*');
  function prepare() {
    const list = [...phrases.keys(), ...(spaced ? [] : known.split('\n').filter((n) => n && !phrases.has(n)))].sort((a, b) => b.length - a.length);
    stems = list.filter((p) => p.includes('*')).map((p) => [new RegExp(`^${pattern(p)}$`, 'u'), phrases.get(p)]);
    const any = list.map(pattern).join('|');
    search = new RegExp(spaced ? `(?<!${LETTER})(${glue || '(?!)'})??(${any})(?!${LETTER})` : `()(${any})`, 'gu');
  }
  const tail = ends && new RegExp(`(?<=[\\p{L}\\p{N}])['’:-](?:${ends.split(' ').join('|')})(?![\\p{L}\\p{N}])`, 'giu');

  const read = (text) => {
    if (!search) prepare();
    const plain = normalize(tail ? text.replace(tail, '') : text)
      .replace(/(?<=[a-z0-9])(?=[^\x00-\x7f ])|(?<=[^\x00-\x7f ])(?=[a-z0-9])|(?<=\d)(?=[a-z])/g, ' '); // “10min”, “uBlockを”
    return plain.replace(search, (_, and, word) => {
      const mark = phrases.get(word) ?? stems.find(([re]) => re.test(word))?.[1] ?? word;
      return ` ${and ? '_and ' : ''}${mark} `;
    }).replace(/\s+/g, ' ').replace(/\b([2-5])0 ([1-9])(?= _(?:minute|hour|day)\b)/, '$1$2') // “twenty five”
      .replace(counted ? /(?<!\d )_(?:minute|hour|day|week)\b/g : /(?!)/, '').trim();
  };

  // The verb first, whatever the language does: “A _off _and B _on” becomes “_off A _and _on B”.
  const reorder = (s) => {
    const verbs = [...s.matchAll(VERB)];
    if (!verbs.length) return s;
    const bare = (part) => part.replace(DUST, ' ').trim();
    const last = verbs.at(-1);
    const after = s.slice(last.index + last[0].length);
    const first = s.slice(0, verbs[0].index);
    let from = 0;
    const clauses = bare(first) && (!bare(after) || /^_not\b/.test(bare(after)))
      ? verbs.map((m, i) => { const what = s.slice(from, m.index); from = m.index + m[0].length; return [m[0], what + (m === last ? after : '')]; })
      : verbs.map((m, i) => [`${i ? '' : first}${m[0]}`, s.slice(m.index + m[0].length, verbs[i + 1]?.index)]);
    // “X _but _all”, “_all X _but”, “_not X _all” and “_not X _but _all” say the same as “_all _not X”.
    const spare = (what) => what
      .replace(/^(.*?)\b_not\b(.*?)\s*\b_but\b/, '$1_not$2')
      .replace(/^(.*?\b_all\b)\s*(.+?)\s*\b_but\b(.*)$/, '$1$3 _not $2')
      .replace(/^(.*?)\s*\b_but\b(.*)$/, '$2 _not $1')
      .replace(/^(?=.*\b_all\b)\s*(_not\b.*?)\s*_all\b(.*)$/, '_all $2 $1');
    return clauses.map(([verb, what]) => `${verb} ${spare(what)}`).join(' ').replace(/\s+/g, ' ').trim();
  };

  const firstOf = (list) => (list || '').split(',')[0].trim().replaceAll('*', '');
  return {
    read, cases: spaced,
    know(names) { const all = names.join('\n'); if (!spaced && all !== known) { known = all; search = null; } },
    // Back to words, to say what was not understood.
    show: (s) => s.replace(/\b_(g_)?(\w+)\b/g, (_, group, key) => firstOf(group ? groups[key] : marks[key])).replace(/\s+/g, ' ').trim(),
    alias: Object.fromEntries(Object.keys(groups).map((id) => [id, [`_g_${id}`]])),
    off: '_off', on: '_back|_on', keep: '_keep',
    again: /^_back/,
    undo: /^_undo\b/,
    except: /\b_not\b/,
    every: /\b_all\b/,
    extensions: /\b_extensions\b/,
    join: firstOf(words.and), plus: '_and',
    and: /\b_and\b/,
    articles: /(?!)/g,
    filler: /\b_(?:all|extensions|at|in|and|what|here)\b/g,
    here: '_here',
    onSite: (label) => `_at ${label}|${label} _at`,
    address: /((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
    named: /(?<=\b_at )[a-z0-9]{3,}\b|\b[a-z0-9]{3,}(?= _at\b)/,
    always: /\b_always\b/g, only: /\b_only\b/g, never: /\b_never\b/g,
    without: /^_without\b|\b_without$/,
    stopDoing: /(?!)/,
    offWord: '_off', onWord: '_on',
    lead: '_in ',
    later: /\b_in\b/,
    durations: [
      [/\b(?:(\d+) )?_hour (?:_and )?_half\b(?: _in\b)?/, (m) => Number(m[1] || 1) * 60 + 30],
      [/\b_half\b(?: _in\b)?/, () => 30],
      [/\b_quarter\b(?: _in\b)?/, () => 15],
      [new RegExp(`\\b${TIME}`), (m) => Number(m[1] || 1) * MINUTES[m[2]] + Number(m[3] || 0)],
    ],
    prepare: reorder,
    sound: (s) => s.replace(/ /g, '').replace(/(.)\1+/gu, '$1'),
    mode: {
      alias: { work: [], shopping: [], eco: [] },
      word: /\b_(?:mode|normal)\b/,
      leave: /\b_normal\b|\b_(?:leave|off)\b.*\b_mode\b|\b_mode\b.*\b_(?:leave|off)\b/,
      save: /\b_create\b.*\b_mode\b|\b_mode\b.*\b_create\b/,
      extra: /\b_(?:mode|leave|create|normal|only)\b/g,
      nameIn: (raw) => {
        const left = read(raw).replace(/\b_\w+/g, ' ').trim().split(/\s+/);
        return raw.trim().split(/\s+/).filter((w) => left.includes(normalize(w))).join(' ') || left.join(' ');
      },
    },
    hunt: /\b_broken\b/,
    weigh: /\b_weigh\b/,
    ask: {
      history: /^(?:_\w+ )*_history$/,
      reads: /\b_reads\b/,
      here: /^(?=.*\b_what\b)(?=.*\b_here\b)/,
      fresh: /\b_fresh\b/,
      off: /^(?=.*\b_what\b)(?=.*\b_off\b)/,
      on: /^(?=.*\b_what\b)(?=.*\b_on\b)/,
    },
  };
}
