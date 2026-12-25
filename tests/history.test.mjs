// The history: one line per gesture, and the way back to just before any of them.
import assert from 'assert';
import { add, before } from '../js/history.js';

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
const DAY = 86400000;
const NOW = 100 * DAY;
const line = (at, by, on = [], off = [], more = {}) => ({ at, by, on, off, ...more });

ok('one line per gesture, the last one first', () => {
  const lines = add(add([], line(NOW, 'you', [], ['a'])), line(NOW + 10, 'you', ['a']));
  assert.deepEqual(lines.map((l) => l.at), [NOW + 10, NOW]);
});
ok('changes made elsewhere, close together: a single line', () => {
  const lines = add(add([], line(NOW, 'elsewhere', [], ['a'])), line(NOW + 900, 'elsewhere', [], ['b']));
  assert.deepEqual(lines, [line(NOW + 900, 'elsewhere', [], ['a', 'b'])]);
});
ok('off then on again, all at once: nothing happened', () => {
  assert.deepEqual(add(add([], line(NOW, 'elsewhere', [], ['a'])), line(NOW + 900, 'elsewhere', ['a'])), []);
});
ok('later, or for another reason: another line', () => {
  const one = add([], line(NOW, 'elsewhere', [], ['a']));
  assert.equal(add(one, line(NOW + 9000, 'elsewhere', [], ['b'])).length, 2);
  assert.equal(add(one, line(NOW + 10, 'timer', [], ['b'])).length, 2);
});
ok('updates of the same hour share a line', () => {
  const lines = add(add([], { at: NOW, by: 'updated', ids: ['a'] }), { at: NOW + 60000, by: 'updated', ids: ['b', 'a'] });
  assert.deepEqual(lines, [{ at: NOW + 60000, by: 'updated', ids: ['a', 'b'] }]);
});
ok('thirty days, and no more than 250 lines', () => {
  assert.equal(add([line(NOW - 31 * DAY, 'you', ['a'])], line(NOW, 'you', ['b'])).length, 1);
  assert.equal(add([line(NOW - 29 * DAY, 'you', ['a'])], line(NOW, 'you', ['b'])).length, 2);
  let lines = [];
  for (let i = 0; i < 400; i++) lines = add(lines, line(NOW + i, 'you', ['a']));
  assert.equal(lines.length, 250);
});
ok('before a line: what the oldest change since then says', () => {
  const lines = [line(4, 'you', ['a'], ['c']), line(3, 'mode', [], ['a', 'b']), { at: 2, by: 'new', ids: ['z'] }, line(1, 'you', ['b'])];
  assert.deepEqual([...before(lines, 3)].sort(), [['a', true], ['b', true], ['c', true]]);
  assert.deepEqual([...before(lines, 1)].sort(), [['a', true], ['b', false], ['c', true]]);
  assert.equal(before(lines, 5).size, 0);
});
// Any gestures, then back to any of them: exactly as it was.
ok('any gestures, back to any moment', () => {
  let seed = 11;
  const any = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const now = Object.fromEntries(ids.map((id) => [id, any(2) === 0]));
  const seen = [];
  let lines = [];
  for (let at = 1; at < 200; at++) {
    const some = ids.filter(() => any(3) === 0);
    const [on, off] = [some.filter((id) => !now[id]), some.filter((id) => now[id])];
    if (!some.length) continue;
    seen.push([at, { ...now }]);
    lines = add(lines, line(at, 'you', on, off));
    some.forEach((id) => { now[id] = !now[id]; });
  }
  for (const [at, was] of seen) {
    const back = { ...now, ...Object.fromEntries(before(lines, at)) };
    assert.deepEqual(back, was);
  }
});

console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
