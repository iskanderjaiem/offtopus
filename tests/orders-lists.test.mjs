// The languages whose orders come from word lists, see js/speech/common.js. The same thirteen orders in each
// of them, on top of every sentence the interface suggests.
import { readFileSync } from 'node:fs';
import { speak } from '../js/lang.js';
import { LANGUAGES } from '../js/lang/names.js';

const ORDERS = JSON.parse(readFileSync(new URL('orders.json', import.meta.url)));
const failed = [];
let all = 0;
for (const code of Object.keys(LANGUAGES)) if (!ORDERS[code] && !['en', 'fr', 'de', 'es', 'it', 'pt'].includes(code)) failed.push(`${code}: no orders in tests/orders.json`);
for (const code of Object.keys(ORDERS)) {
  await speak(code);
  const { ALL, but, judge } = await import(`./orders.mjs?${code}`);
  const want = [
    `-${but('nrd')}`, '-abk,ubo ; +urb', '-ytb in 10min', '+hon 120min', '-adblock@nytimes.com always', '-crypto@nytimes.com', 'undo', 'mode leave',
    'ask on', 'ask reads', 'hunt', 'ask history', '-btw',
  ];
  const result = judge(ORDERS[code].map((sentence, i) => [sentence, want[i]]));
  all += result.all;
  for (const { sentence, want: expected, got } of result.wrong) failed.push(`${code}: “${sentence}”\n   expected ${expected}\n   got      ${got}`);
}
if (failed.length) console.log(failed.join('\n'));
console.log(`${all - failed.length} of ${all} correct, in ${Object.keys(ORDERS).length} languages`);
if (failed.length) process.exitCode = 1;
