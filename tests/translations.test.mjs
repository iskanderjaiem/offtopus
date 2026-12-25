// Every language has the same sentences as English, with the same blanks to fill, and each one can be written.
import { L, LANGS, speak } from '../js/lang.js';
import { GIVEN } from '../js/lang/build.js';

let checks = 0;
const wrong = [];
const check = (fine, message) => { checks++; if (!fine) wrong.push(message); };

// 1. The files of js/lang/
const SPARE = ['time.dayIn']; // only some languages need it
const leaves = (part, path = '') => Object.entries(part).flatMap(([k, v]) => (typeof v === 'string' ? [[path + k, v]] : leaves(v, `${path}${k}.`)));
const blanks = (text) => [...new Set([...text.matchAll(/\{(\w+)/g)].map((m) => m[1]))].filter((x) => x !== 'n' && x !== 'ext').sort().join();
const counts = (text) => /\{(?:n|ext)\}|\{n:[^}]*#/.test(text);
// These may leave out the number: one, or several, without saying how many.
const UNCOUNTED = /^(?:tabs\.|site\.needed|announce\.locked|clear\.|list\.)/;
const load = async (code) => (await import(`../js/lang/${code}.js`)).default;
const english = leaves(await load('en'));

for (const { code } of LANGS) {
  const text = await load(code);
  const mine = new Map(leaves(text));
  const { length: forms } = new Set([0, 1, 2, 3, 5, 10, 11, 20, 100].map((n) => new Intl.PluralRules(code.replace('_', '-')).select(n))).size > 1
    ? [...new Set([1, 2, 3, 5, 10, 11, 20, 100].map((n) => new Intl.PluralRules(code.replace('_', '-')).select(n)))] : [1, 2];
  for (const path of mine.keys()) check(english.some(([p]) => p === path) || SPARE.includes(path), `${code}: ${path} does not exist in English`);
  for (const [path, en] of english) {
    const said = mine.get(path);
    check(typeof said === 'string' && said.trim(), `${code}: ${path} is missing`);
    if (!said) continue;
    check(blanks(said) === blanks(en), `${code}: ${path} has {${blanks(said)}}, English has {${blanks(en)}}`);
    check(counts(said) || !counts(en) || UNCOUNTED.test(path), `${code}: ${path} does not say how many`);
    check(!/  |\s$/.test(said), `${code}: ${path} is badly cut: “${said}”`);
    const quotes = (sentence) => sentence.match(/[“”„«»「」]/g)?.length || 0;
    check(quotes(said) % 2 === 0 && (quotes(said) > 0 || !quotes(en)), `${code}: ${path} has a quote that does not close, or none: “${said}”`);
    for (const [, list] of said.matchAll(/\{\w+:([^}]*)\}/g)) check(list.split('|').length <= forms, `${code}: ${path} has more than ${forms} forms: “${list}”`);
    check(code === 'en' || said !== en || en.split(' ').length < 3 || /^\{/.test(en), `${code}: ${path} is still in English: “${said}”`);
    if (code === 'fr') check(!/[^\s\u00a0][?!;:»](?:\s|$)|[ ][?!;»]|«[^\u00a0]/.test(said), `fr: ${path} lacks a space before ? ! ; : or inside « »: “${said}”`);
  }
}

// 2. What the interface calls. The sentences that only fill blanks are listed in build.js, here are the others.
const N = [0, 1, 2, 3, 5, 11, 21, 100, 1234];
const each = (list) => list.map((x) => [x]);
const minutes = [1, 10, 59, 60, 61, 90, 120, 125, 1440, 2880, 7200, 10080, 43200];
const CALLS = {
  say: [], listOf: [[['Honey']], [['Honey', 'Widilo']], [['A', 'B', 'C']], [['A', 'B', 'C', 'D', 'E']]],
  both: [[['x']], [['x', 'y']]],
  duration: [...each(minutes), ...minutes.map((m) => [m, true])], seconds: each([0, 12, 340, 1400]), weight: each([0, 9, 80, 1500]),
  clock: each([0, 540, 1439]), ext: each(N), number: each(N), capital: [['abc']],
  'ask.on': each(N), 'ask.off': each(N), 'ask.here': each(N), 'ask.reads': each(N), 'ask.fresh': each(N),
  'announce.everything': [[''], ['VPN']], 'announce.always': [[true, 'Honey', 'a.com'], [false, 'Honey', 'a.com']], 'announce.visit': [[true, 'Honey', 'a.com'], [false, 'Honey', 'a.com']],
  'announce.already': [[true, 'Honey'], [false, '']], 'announce.enter': [['Demo'], ['Demo', 60]],
  'announce.will': [[true, ['Honey'], 0, 0], [false, ['Honey', 'Widilo'], 10, 0], [true, ['A', 'B', 'C', 'D'], 0, 90], [false, ['Honey'], 2880, 0]],
  'report.done': [[true, ['Honey'], 0], [false, ['Honey', 'Widilo'], 60]], 'report.later': [[true, ['Honey'], 10], [false, ['Honey', 'Widilo'], 1440]], 'report.freed': [['Done', 80]],
  'tabs.closed': N.slice(1).flatMap((n) => [[n], [n, true]]),
  'site.pin': [['on', 'a.com'], ['off', 'a.com']], 'site.needed': [[['a.com']], [['a.com', 'b.com']]],
  'site.ruled': [{ off: true }, { off: true, once: true }, { once: true }, { only: true }, {}].flatMap((r) => [[{ site: 'a.com', names: 'Honey', ...r }, ''], [{ site: 'a.com', names: 'Honey', ...r }, 'b.com']]),
  'tile.on': [['VPN']], 'tile.removed': [['VPN'], ['VPN', true]], 'row.flip': [[true, 'Honey'], [false, 'Honey']], 'menu.after': each(minutes),
  'mode.fresh': [], 'mode.enter': [['Demo']], 'mode.entered': [['Demo', 0, 0], ['Demo', 1, 0], ['Demo', 0, 2], ['Demo', 5, 21]], 'mode.until': [[1110]],
  'mode.presets.work': [['VPN']], 'mode.presets.shopping': [[''], ['VPN']],
  'past.by.mode': [['Demo']], 'past.by.left': [['Demo']], 'past.since': [[true, '18:30', 'timer'], [false, '18:30', 'timer']],
  'list.missing': each(N), 'hunt.left': each(N.slice(1)), 'hunt.changed': each([0, 1, 2.5, 90]), 'hunt.never': [['a.com']],
  'heat.late': [[1400]], 'heat.text': [[true], [false]], 'heat.weigh': each(N), 'heat.againHint': [[true], [false]], 'heat.slower': [[120]], 'heat.size': each(N),
  'card.gainedText': [['x', 0], ['x', 1], ['x', 30]], 'card.habit': [[true, 'Honey'], [false, 'Honey']], 'card.heavy': [['Honey', 0], ['Honey', 1], ['Honey', 2]],
  'card.heavyText': [[120, 80, 'a.com'], [0, 80, ''], [120, 0, 'a.com']], 'card.staleText': [[30, 0], [31, 80]], 'card.newcomerText': [['VPN', true], ['VPN', false]],
  'clear.left': each(N), 'clear.freed': [[80]], 'cart.where': [[true, 'a.com'], [false, 'a.com']], 'cart.on': [['Honey']], 'cart.always': [['a.com']], 'cart.end': [[1, true], [2, true], [1, false], [2, false]],
  'settings.shops': N.slice(1).flatMap((n) => [[n, 0], [n, 1]]), 'settings.days': each([7, 30, 90]),
};
const SAMPLE = { n: N, i: [1], names: ['Honey'], name: ['Honey'], who: ['Honey'], what: ['VPN'], word: ['blabla'], text: ['blabla'], site: ['a.com'], host: ['a.com'], time: ['18:30'], on: [0, 1, 3], off: [0, 1, 2], all: [3] };
for (const [part, sentences] of Object.entries(GIVEN)) {
  for (const [key, given] of Object.entries(sentences)) {
    let rows = [[]];
    for (const name of given.split(' ')) rows = rows.flatMap((row) => SAMPLE[name].map((x) => [...row, x]));
    CALLS[`${part}.${key}`] ??= rows;
  }
}

for (const { code } of LANGS) {
  await speak(code);
  const walk = (part, path) => Object.entries(part).forEach(([key, value]) => {
    const where = path + key;
    if (where === 'text') return;
    if (typeof value === 'object') { walk(value, `${where}.`); return; }
    if (typeof value !== 'function') return;
    if (where.startsWith('rights.')) { check(value(true).trim() && value(false).trim(), `${code}: ${where}`); return; }
    if (!CALLS[where]) { check(false, `this test has no example for ${where}`); return; }
    for (const args of CALLS[where]) {
      const said = String(value(...args));
      check(said.trim() && !/undefined|NaN|\bnull\b|\[object|[{}#|]|  /.test(said), `${code}: ${where}(${args.map((x) => JSON.stringify(x))}) says “${said}”`);
      // What it is given has to be in the sentence. A group may be left out: “1 extension”.
      for (const x of args.flat()) if (typeof x === 'string' && x.length > 1 && x !== 'on' && x !== 'off') check(said.toLowerCase().includes(x.toLowerCase()) || args[1]?.length > 1, `${code}: ${where} forgets “${x}”: “${said}”`);
    }
  });
  walk(L, '');
}

if (wrong.length) console.log([...new Set(wrong)].slice(0, 60).join('\n'));
console.log(`${checks - wrong.length} of ${checks} correct, in ${LANGS.length} languages`);
if (wrong.length) process.exitCode = 1;
