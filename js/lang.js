// The language of the interface and of the voice: Chrome's, or the one chosen in the settings.
// A language is two files: its sentences (lang/) and its way of giving a command (speech/).

import fr from './lang/fr.js';
import en from './lang/en.js';

const ALL = { en, fr };
export const NAME = 'Offtopus';
export const LANGS = Object.entries(ALL).map(([code, { label }]) => ({ code, label }));

const browser = () => (globalThis.chrome?.i18n?.getUILanguage?.() || 'en').slice(0, 2);
export let L = ALL[browser()] || en;
export function speak(code) { L = ALL[code] || ALL[browser()] || en; }

// A group or a mode that was not renamed follows the language.
export const named = (kind, { id, name }) => (!name || Object.values(ALL).some((l) => l[kind][id] === name) ? L[kind][id] || name : name);
