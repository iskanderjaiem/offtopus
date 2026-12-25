import { ENOUGH, forget, learn, recent, sitesIn } from '../js/habits.js';
let ok = 0,
  failed = 0;
const is = (what, a, b) => {
  const good = JSON.stringify(a) === JSON.stringify(b);
  good ? ok++ : (failed++, console.log('FAILED', what, JSON.stringify(a), 'expected', JSON.stringify(b)));
};
const M = 60000,
  H = 60 * M,
  D = 24 * H,
  T0 = 1.8e12;
// A series of changes: [when, site, on, key]
const play = (list, from = {}) =>
  list.reduce((h, [at, site, on, key = 'e:w']) => learn(h, { site, key, on, ids: ['w'], now: T0 + at }), from);
const n = (h, site, key = 'e:w') => (h[site]?.[key] ? `${h[site][key].on ? 'on' : 'off'}${h[site][key].n}` : null);
is(
  'three purchases, turned off after each',
  n(
    play([
      [0, 'b', true],
      [20 * M, 'b', false],
      [2 * D, 'b', true],
      [2 * D + 30 * M, 'b', false],
      [6 * D, 'b', true],
    ]),
    'b',
  ),
  'on3',
);
is(
  'turned off from another site',
  [
    n(
      play([
        [0, 'b', true],
        [20 * M, 'mail', false],
        [2 * D, 'b', true],
        [2 * D + H, 'mail', false],
        [6 * D, 'b', true],
        [6 * D + H, 'mail', false],
      ]),
      'b',
    ),
    n(
      play([
        [0, 'b', true],
        [20 * M, 'mail', false],
        [2 * D, 'b', true],
        [2 * D + H, 'mail', false],
        [6 * D, 'b', true],
        [6 * D + H, 'mail', false],
      ]),
      'mail',
    ),
  ],
  ['on3', null],
);
is(
  'twice on the same day',
  n(
    play([
      [0, 'b', true],
      [20 * M, 'b', false],
      [5 * H, 'b', true],
    ]),
    'b',
  ),
  'on2',
);
is(
  'hesitation: on, off, on within a minute',
  n(
    play([
      [0, 'b', true],
      [10000, 'b', false],
      [20000, 'b', true],
    ]),
    'b',
  ),
  'on1',
);
is(
  'mistake corrected right away',
  n(
    play([
      [0, 'b', true],
      [20000, 'b', false],
    ]),
    'b',
  ),
  null,
);
is(
  'mistake corrected, second time',
  n(
    play([
      [0, 'b', true],
      [H, 'b', false],
      [2 * D, 'b', true],
      [2 * D + 20000, 'b', false],
    ]),
    'b',
  ),
  'on1',
);
is(
  'repeated clicks',
  n(
    play([
      [0, 'b', true],
      [10 * M, 'b', true],
      [20 * M, 'b', true],
      [30 * M, 'b', true],
    ]),
    'b',
  ),
  'on1',
);
is(
  'turned off by a timer in the meantime',
  n(
    play([
      [0, 'b', true],
      [3 * D, 'b', true],
      [5 * D, 'b', true],
    ]),
    'b',
  ),
  'on3',
);
is(
  'ad blocker turned off three times',
  n(
    play([
      [0, 'p', false],
      [H, 'p', true],
      [D, 'p', false],
      [D + H, 'p', true],
      [2 * D, 'p', false],
    ]),
    'p',
  ),
  'off3',
);
is(
  'changed your mind for good',
  n(
    play([
      [0, 'b', true],
      [2 * D, 'b', true],
      [5 * D, 'b', false],
    ]),
    'b',
  ),
  'off1',
);
is(
  'separate sites',
  [
    n(
      play([
        [0, 'a', true],
        [2 * D, 'b', true],
        [4 * D, 'c', true],
      ]),
      'a',
    ),
    n(
      play([
        [0, 'a', true],
        [2 * D, 'b', true],
        [4 * D, 'c', true],
      ]),
      'c',
    ),
  ],
  ['on1', 'on1'],
);
is(
  'forgotten after 90 days',
  n(
    play([
      [0, 'b', true],
      [2 * D, 'b', true],
      [95 * D, 'b', true],
    ]),
    'b',
  ),
  'on1',
);
is(
  'a forgotten site disappears',
  sitesIn(
    play([
      [0, 'b', true],
      [95 * D, 'c', true],
    ]),
  ),
  ['c'],
);
is('forty sites at most', sitesIn(play(Array.from({ length: 60 }, (_, i) => [i * H * 2, `s${i}`, true, `e:${i}`]))).length <= 41, true);
is(
  'the most recent ones stay',
  sitesIn(play(Array.from({ length: 60 }, (_, i) => [i * H * 2, `s${i}`, true, `e:${i}`]))).includes('s59'),
  true,
);
is(
  'separate keys',
  [
    n(
      play([
        [0, 'b', true, 'g:c'],
        [D, 'b', true, 'e:w'],
        [2 * D, 'b', true, 'g:c'],
      ]),
      'b',
      'g:c',
    ),
    n(
      play([
        [0, 'b', true, 'g:c'],
        [D, 'b', true, 'e:w'],
        [2 * D, 'b', true, 'g:c'],
      ]),
      'b',
    ),
  ],
  ['on2', 'on1'],
);
const h = play([
  [0, 'b', true],
  [D, 'b', true, 'g:c'],
]);
is('forget one key', sitesIn(forget(h, 'b', 'e:w')), ['b']);
is('forget the last one', sitesIn(forget(forget(h, 'b', 'e:w'), 'b', 'g:c')), []);
is('forget nothing', sitesIn(forget({}, 'x', 'y')), []);
is('the last change keeps what it affected', play([[0, 'b', true]])['*']['e:w'].ids, ['w']);
is('recent changes', [recent({ at: T0 }, T0 + 11 * H), recent({ at: T0 }, T0 + 13 * H), recent(undefined, T0)], [true, false, false]);
const base = play([[0, 'b', true]]);
const copy = JSON.stringify(base);
learn(base, { site: 'b', key: 'e:w', on: true, ids: [], now: T0 + 3 * D });
learn(base, { site: 'b', key: 'e:w', on: false, ids: [], now: T0 + 1000 });
is('does not modify its argument', JSON.stringify(base), copy);
is('threshold', ENOUGH, 3);
console.log(`${ok} of ${ok + failed} correct`);
process.exit(failed ? 1 : 0);
