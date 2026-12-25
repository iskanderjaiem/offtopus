// The language of the interface and of the voice: Chrome's, or the one chosen in the settings.
// A language is two files, its sentences (lang/) and its way of giving an order (speech/). Only the one in
// use is loaded. The service worker loads none: see say.js.

import { build } from './lang/build.js';
import { FORMER, LANGUAGES, RIGHT_TO_LEFT } from './lang/names.js';

export const NAME = 'Offtopus';
export const LANGS = Object.entries(LANGUAGES).map(([code, label]) => ({ code, label }));

export let L; // the sentences
export let G; // the words of an order
const known = {};
let wanted;

// What Chrome calls a language is not always the name of our file.
const ALSO = { nb: 'no', nn: 'no', iw: 'he', in: 'id', zh: 'zh_CN', 'zh-HK': 'zh_TW', 'zh-MO': 'zh_TW', 'zh-Hant': 'zh_TW' };
export function codeOf(tag) {
  const [base] = tag.split('-');
  return [ALSO[tag], tag.replace('-', '_'), ALSO[base], base].find((code) => LANGUAGES[code]);
}
export const browserLanguage = () => codeOf(globalThis.chrome?.i18n?.getUILanguage?.() || 'en') || 'en';

function use(code) {
  if (code !== wanted) return; // another language was chosen in the meantime
  ({ L, G } = known[code]);
}

// At once if the language is known. If not, wait for it.
export function speak(choice) {
  const code = LANGUAGES[choice] ? choice : browserLanguage();
  wanted = code;
  if (known[code]) return use(code);
  return Promise.all([import(`./lang/${code}.js`), import(`./speech/${code}.js`)]).then(([text, speech]) => {
    known[code] ??= { L: { ...build(code, text.default), text: text.default, file: code, dir: RIGHT_TO_LEFT.includes(code) ? 'rtl' : 'ltr' }, G: speech.default };
    use(code);
  });
}

// A group or a mode that was not renamed follows the language: its name is not saved. Until version 1.3.0 it
// was, in the language of the moment. old: this list comes from there.
export const named = (kind, { id, name }) => name || L[kind][id] || '';
export const bareNames = (kind, list, old) => list?.map((x) => (x.name === L[kind][x.id] || (old && FORMER[kind][x.id]?.includes(x.name)) ? { ...x, name: '' } : x)) ?? list;
