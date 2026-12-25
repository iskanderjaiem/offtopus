// The language of the interface and of the voice: Chrome's, or the one chosen in the settings.
// A language is two files, its sentences (lang/) and its way of giving a command (speech/), and a few
// names in lang/names.js.

import { LANGUAGES } from './lang/names.js';

export const NAME = 'Offtopus';
export const LANGS = Object.entries(LANGUAGES).map(([code, { label }]) => ({ code, label }));

// The popup only loads the language it needs. The background brings them all, see lang/all.js.
const LOAD = {
  de: () => Promise.all([import('./lang/de.js'), import('./speech/de.js')]),
  en: () => Promise.all([import('./lang/en.js'), import('./speech/en.js')]),
  es: () => Promise.all([import('./lang/es.js'), import('./speech/es.js')]),
  fr: () => Promise.all([import('./lang/fr.js'), import('./speech/fr.js')]),
  it: () => Promise.all([import('./lang/it.js'), import('./speech/it.js')]),
  pt: () => Promise.all([import('./lang/pt.js'), import('./speech/pt.js')]),
};

export let L; // the sentences
export let G; // the words of a command. The background never reads one.
const known = {};
let wanted;

export const teach = (code, sentences, grammar) => { known[code] = { sentences, grammar }; };

const browser = () => (globalThis.chrome?.i18n?.getUILanguage?.() || 'en').slice(0, 2);
function use(code) {
  if (code !== wanted) return; // another language was chosen in the meantime
  const k = known[code];
  k.ready ??= { ...LANGUAGES[code], ...k.sentences() };
  L = k.ready;
  G = k.grammar;
}

// At once if the language is known. If not, wait for it.
export function speak(choice) {
  const code = [choice, browser(), 'en'].find((c) => LANGUAGES[c]);
  wanted = code;
  if (known[code]) return use(code);
  return LOAD[code]().then(([lang, speech]) => { if (!known[code]) teach(code, lang.default, speech.default); use(code); });
}

// A group or a mode that was not renamed follows the language.
export const named = (kind, { id, name }) => (!name || Object.values(LANGUAGES).some((l) => l[kind][id] === name) ? L[kind][id] || name : name);
