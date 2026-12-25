// A list of extensions someone sent: every link to the Store counts, with a readable name.
import assert from 'assert';
import { readList } from '../js/list.js';

let n = 0;
let failed = 0;
const ok = (what, text, expected) => {
  n++;
  try {
    assert.deepEqual(readList(text).map((e) => `${e.name}=${e.id[0]}`), expected);
  } catch (error) {
    failed++;
    console.log('FAILED', what, error.message.slice(0, 300));
  }
};
const A = 'abcdefghijklmnopabcdefghijklmnop';
const P = 'ponmlkjihgfedcbaponmlkjihgfedcba';
const store = 'https://chromewebstore.google.com/detail';

ok('as copied from Offtopus', `My Chrome extensions:\n\nAd blockers\n- Bird Song ${store}/${A}\n- Quiet River ${store}/${P}`, ['Bird Song=a', 'Quiet River=p']);
ok('a bare link: the name in the address', `${store}/quiet-river-radio/${P}?hl=fr&utm_source=x`, ['Quiet river radio=p']);
ok('the former address of the Store', `https://chrome.google.com/webstore/detail/bird-song/${A}`, ['Bird song=a']);
ok('numbers, bullets and punctuation around a name', `1. Bird Song: ${store}/${A}\n• Quiet River (${store}/${P})`, ['Bird Song=a', 'Quiet River=p']);
ok('several on the same line', `Bird Song ${store}/${A} Quiet River ${store}/${P}`, ['Bird Song=a', 'Quiet River=p']);
ok('the same one twice', `${store}/bird-song/${A}\n${store}/${A}`, ['Bird song=a']);
ok('a name in another alphabet', `${store}/%E5%BA%83%E5%91%8A/${A}`, ['広告=a']);
ok('a badly written address does not break anything', `${store}/%E5%BA/${A}`, ['=a']);
ok('no link, no list', 'turn off ad blockers', []);
ok('another site, or an id that cannot exist', `https://example.com/detail/${A}\n${store}/zzzz`, []);

console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
