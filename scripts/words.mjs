// Copies the few words of the service worker from js/lang/ to _locales/, where Chrome reads them for it.
// Run it with “npm run words” after a change in js/lang/. See js/say.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { LANGUAGES } from '../js/lang/names.js';
import { WORDS } from '../js/say.js';

// Where Chrome's folders do not have the name of our file
const FOLDERS = { pt: ['pt_BR', 'pt_PT'], no: ['no', 'nb'] };

export async function locales() {
  const files = {};
  for (const code of Object.keys(LANGUAGES)) {
    const { default: text } = await import(`../js/lang/${code}.js`);
    const words = Object.fromEntries(WORDS.map((key) => [key.replace('.', '_'), { message: key.split('.').reduce((part, k) => part[k], text) }]));
    for (const folder of FOLDERS[code] || [code]) {
      const url = new URL(`../_locales/${folder}/messages.json`, import.meta.url);
      const { name, description, listen, nextMode, all, mode1, mode2, mode3 } = JSON.parse(readFileSync(url, 'utf8'));
      files[folder] = { url, code, messages: { name, description, listen, nextMode, all, mode1, mode2, mode3, language: { message: code }, ...words } };
    }
  }
  return files;
}
export const written = (messages) => `${JSON.stringify(messages, null, 2)}\n`;

if (process.argv[1]?.endsWith('words.mjs')) {
  const files = Object.values(await locales());
  for (const { url, messages } of files) writeFileSync(url, written(messages));
  console.log(`${files.length} folders written`);
}
