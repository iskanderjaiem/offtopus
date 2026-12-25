// Chrome reads the name, the shortcuts and the words of the service worker in _locales/.
import { readdirSync, readFileSync } from 'node:fs';
import { locales, written } from '../scripts/words.mjs';

const files = await locales();
const folders = readdirSync(new URL('../_locales/', import.meta.url)).filter((f) => !f.startsWith('.'));
const wrong = [];
let checks = 0;
const check = (fine, message) => { checks++; if (!fine) wrong.push(message); };

check(folders.sort().join() === Object.keys(files).sort().join(), `the folders of _locales/ are not those of js/lang/: ${folders.join(' ')}`);
for (const [folder, { url, messages }] of Object.entries(files)) {
  check(readFileSync(url, 'utf8') === written(messages), `_locales/${folder} is not up to date, run “npm run words”`);
  for (const [key, entry] of Object.entries(messages)) check(entry?.message?.trim(), `_locales/${folder}: ${key} is empty`);
  // The limits of the Chrome Web Store
  const size = (key) => [...(messages[key]?.message || '')].length;
  check(size('name') <= 75, `_locales/${folder}: the name has ${size('name')} characters, 75 at most`);
  check(size('description') <= 132, `_locales/${folder}: the summary has ${size('description')} characters, 132 at most`);
}
if (wrong.length) console.log(wrong.join('\n'));
console.log(`${checks - wrong.length} of ${checks} correct, in ${folders.length} folders`);
if (wrong.length) process.exitCode = 1;
