// The clear-out: who gets a question, breaks, and what the answers change.
import assert from 'assert';
import { outcome, recall, resume, settle, worthAsking } from '../js/declutter.js';

let n = 0;
let failed = 0;
const ok = (what, f) => {
  n++;
  try {
    f();
  } catch (error) {
    failed++;
    console.log('FAILED', what, error.message.slice(0, 300));
  }
};

const ext = (id, more = {}) => ({ id, enabled: true, mayDisable: true, ...more });
const exts = [
  ext('notes'), ext('off', { enabled: false }), ext('office', { mayDisable: false }), ext('safe'), ext('visit'),
  ext('chat'), ext('blocker'), ext('tunnel'), ext('vault'), ext('night'),
];
const groups = [
  { id: 'adblock', items: ['blocker'] },
  { id: 'ai', items: ['chat'] },
  { id: 'productivity', items: ['notes', 'off', 'office', 'safe', 'visit', 'gone'] },
  { id: 'vpn', items: ['tunnel'] },
  { id: 'security', items: ['vault'] },
  { id: 'look', items: ['night'] },
];

ok('only the ones that run, that you can turn off, and that you have to think about', () => {
  assert.deepEqual(worthAsking({ exts, groups, locked: new Set(['safe']), held: { visit: 'on' } }), ['chat', 'notes']);
});

ok('a first time starts at the beginning', () => assert.deepEqual(resume(['a', 'b']), { ids: ['a', 'b'], answers: {}, at: 0 }));
ok('after a break, the first question without an answer', () => {
  assert.equal(resume(['a', 'b', 'c'], { a: 'keep', c: 'drop' }).at, 1);
});
ok('answers about extensions that are gone, or unknown answers, are left out', () => {
  assert.deepEqual(resume(['b', 'c'], { a: 'drop', b: 'maybe', c: 'some' }).answers, { c: 'some' });
});
ok('everything answered: back on the last question', () => assert.equal(resume(['a', 'b'], { a: 'keep', b: 'keep' }).at, 1));

ok('no answer changes nothing', () => {
  assert.deepEqual(outcome(['a', 'b', 'c', 'd'], { a: 'keep', b: 'some', c: 'drop' }), { keep: ['a'], some: ['b'], drop: ['c'], off: ['b', 'c'] });
});

ok('leaving a mode does not bring back what you no longer need', () => {
  const mode = { id: 'work', before: { on: ['a', 'b'], off: ['c'] }, want: { on: ['a'], off: ['b', 'c'] }, until: 0 };
  assert.deepEqual(settle(mode, ['a']), { id: 'work', before: { on: ['b'], off: ['c', 'a'] }, want: { on: [], off: ['b', 'c', 'a'] }, until: 0 });
});
ok('outside a mode, nothing to correct', () => assert.equal(settle(null, ['a']), null));

ok('a group that went off entirely only brings back the ones for now and then', () => {
  const two = [{ id: 'ai', items: ['a', 'b'] }, { id: 'media', items: ['c', 'd'] }, { id: 'dev', items: ['e'] }];
  assert.deepEqual(recall(two, (id) => id === 'd', ['b', 'c']), { ai: ['b'] });
});

console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
