// Every language has exactly the same sentences as English, with the same shape, and each one can be written.
import { LANGS, L, speak } from '../js/lang.js';

const shape = (v) => (typeof v === 'function' ? 'function' : Array.isArray(v) ? `list${v.length}` : typeof v);

// What the sentences are given, from the names of their parameters in English
const SAMPLES = {
  n: [0, 1, 2, 3, 21], on: [true, false], off: [0, 1, 2], all: [1, 3], i: [1], many: [true, false], full: [true, false],
  names: [['Widilo'], ['Widilo', 'Honey'], ['A', 'B', 'C', 'D', 'E']], name: ['Widilo'], who: ['Widilo'], word: ['blabla'], text: ['Done'], group: ['Cashback'], what: ['VPN'],
  site: ['example.com'], shop: ['example.com'], host: ['example.com'], sites: [['a.com'], ['a.com', 'b.com']], needed: ['', 'a.com'], except: ['', 'VPN'],
  minutes: [0, 10, 60, 90, 1440, 2880], delay: [0, 10, 1440, 2880], at: [540, 1439], ms: [0, 120, 1400], mb: [0, 150], rest: [0, 3], days: [0, 1, 2.5, 90], months: [1, 5], never: [0, 1],
  page: [true, false], reload: [true, false], can: ['read'], slow: [0, 1, 2], always: [true, false], cart: [true, false], cause: ['you'], time: ['9:00'], rule: ['on', 'off'],
};
const RULED = [{ off: true }, { off: true, once: true }, { once: true }, { only: true }, {}].map((r) => ({ site: 'a.com', names: 'Widilo', ...r }));

function* combine(lists) {
  if (!lists.length) { yield []; return; }
  for (const first of lists[0]) for (const rest of combine(lists.slice(1))) yield [first, ...rest];
}

let checks = 0;
const wrong = [];
await speak('en');
const en = L;
const params = (fn) => /^\(?([^)=]*?)\)?\s*=>/.exec(fn.toString())?.[1].split(',').map((p) => p.trim()).filter(Boolean) || [];
// These take one text where others take a list
const TEXT = ['past.', 'site.', 'card.twinsText', 'hunt.guilty', 'hunt.more', 'settings.without', 'heat.others', 'tabs.spared'];

function samplesFor(where, fn) {
  if (where === 'site.ruled') return [RULED, ['', 'a.com']];
  return params(fn).map((p) => {
    if (p === 'names' && TEXT.some((t) => where.startsWith(t))) return ['Widilo'];
    if (p === 'off' && where === 'tile.off') return [1];
    if (p === 'off' && where.startsWith('mode.presets')) return ['VPN'];
    if (p === 'days' && where !== 'card.gainedText' && where !== 'hunt.changed') return [30, 90];
    if (!SAMPLES[p]) throw new Error(`no sample for “${p}” in ${where}`);
    return SAMPLES[p];
  });
}

function compare(code, theirs, ours, path) {
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(ours)])) {
    checks++;
    const where = path ? `${path}.${k}` : k;
    if (!(k in theirs) || !(k in ours)) { wrong.push(`${code}: ${where} ${k in ours ? 'is missing' : 'does not exist in English'}`); continue; }
    const [a, b] = [theirs[k], ours[k]];
    if (shape(a) !== shape(b)) { wrong.push(`${code}: ${where} is a ${shape(a)}, not a ${shape(b)}`); continue; }
    if (typeof b === 'function') {
      if (['plural', 'listOf', 'duration', 'seconds', 'weight'].includes(where)) continue;
      for (const args of combine(samplesFor(where, b))) {
        checks++;
        let text;
        try { text = a(...args); } catch (error) { text = `${error}`; }
        if (typeof text !== 'string' || !text || /undefined|NaN|null|\[object|Error|  /.test(text)) wrong.push(`${code}: ${where}(${args.map((x) => JSON.stringify(x))}) says “${text}”`);
      }
    } else if (typeof b === 'object') compare(code, a, b, where);
    else if (typeof b === 'string' && (!a || a !== a.trim())) wrong.push(`${code}: ${where} is empty or badly cut`);
  }
}
for (const { code } of LANGS) { await speak(code); compare(code, L, en, ''); }
if (wrong.length) console.log(wrong.slice(0, 40).join('\n'));
console.log(`${checks - wrong.length} of ${checks} correct, in ${LANGS.length} languages`);
if (wrong.length) process.exitCode = 1;
