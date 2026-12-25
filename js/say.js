// The few words of the service worker: the menu of the icon, the question asked in a page, the weekly
// notification. It does not load the languages: Chrome gives it the right words from _locales. If you chose
// another language than Chrome's in the settings, the popup left the words in storage, see leaveWords.

import { filler, signsOf } from './lang/fill.js';

// Copied from js/lang/ to _locales/ by “npm run words”.
export const WORDS = [
  'ext', 'time.mb', 'modes.work', 'modes.shopping', 'modes.eco', 'mode.title', 'mode.full', 'foot.brokenHint',
  'card.stale', 'card.staleText', 'card.staleMb', 'card.yes', 'card.no',
  'hunt.ask', 'hunt.paused', 'hunt.left', 'hunt.last', 'hunt.yes', 'hunt.no', 'hunt.stop', 'hunt.loading',
];

export async function speaker() {
  const { words } = await chrome.storage.local.get({ words: null });
  const read = (key) => words?.texts[key] ?? chrome.i18n.getMessage(key.replace('.', '_'));
  const code = words?.code || chrome.i18n.getMessage('language') || 'en';
  const tag = code.replace('_', '-');
  const fill = filler(tag);
  const say = (key, values = {}) => fill(read(key), 'n' in values ? { ext: fill(read('ext'), values), ...values } : values);
  return { say, tag, space: signsOf(tag)[0] };
}
