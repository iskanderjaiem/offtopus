import { begin, answer, questionsLeft, halve, touches, suspicion } from '../js/hunt.js';
let failed = 0,
  n = 0;
const ok = (c, m) => {
  n++;
  if (!c) {
    failed++;
    console.log('FAILED', m);
  }
};
// Simulation: one or several extensions break the page. It works once they are all off.
const play = (weights, bad) => {
  let h = begin(weights),
    q = 0,
    max = questionsLeft(h);
  while (h.stage !== 'innocent') {
    const works = bad.every((b) => h.off.includes(b));
    if (h.stage === 'guilty' && works) break;
    if (h.stage !== 'guilty') q++;
    if (q > 60) return { q: 99 };
    const left = questionsLeft(h);
    const nx = answer(h, works);
    if (bad.length === 1 && !['guilty', 'innocent'].includes(nx.stage) && questionsLeft(nx) > left - 1) {
      console.log('the count went up', left, questionsLeft(nx));
      failed++;
    }
    h = nx;
  }
  return { q, max, h };
};
const stats = [];
for (let t = 0; t < 4000; t++) {
  const N = 1 + Math.floor(Math.random() * 30);
  const w = Object.fromEntries(
    Array.from({ length: N }, (_, i) => ['e' + i, 1 + Math.floor(Math.random() * 4) + (Math.random() < 0.12 ? 6 : 0)]),
  );
  const ids = Object.keys(w);
  const count = Math.random() < 0.75 ? 1 : Math.min(N, 2);
  const bad = [...ids].sort(() => Math.random() - 0.5).slice(0, count);
  const r = play(w, bad);
  ok(r.h?.stage === 'guilty' && r.h.found.slice().sort().join() === bad.slice().sort().join(), `found ${r.h?.found} instead of ${bad}`);
  if (count === 1) {
    ok(r.q <= r.max, `${r.q} questions, ${r.max} announced`);
    if (N >= 14 && N <= 20) stats.push(r.q);
  }
}
ok(play({ a: 1, b: 1, c: 1 }, ['z']).h.stage === 'innocent', 'innocent');
// The usual suspect first: an ad blocker among 18 extensions.
const weights = Object.fromEntries(Array.from({ length: 18 }, (_, i) => ['e' + i, 1]));
weights.blocker = 8;
const r = play(weights, ['blocker']);
console.log(
  `14 to 20 extensions: ${(stats.reduce((a, b) => a + b, 0) / stats.length).toFixed(1)} questions on average, ${Math.max(...stats)} at worst. Ad blocker guilty: ${r.q} questions`,
);
ok(touches([], 'nytimes.com') === false, 'no access');
ok(touches(['Read and change all your data on all websites'], 'nytimes.com') === true, 'every site');
ok(touches(['Read and change your data on www.youtube.com'], 'nytimes.com') === false, 'another site');
ok(touches(['Read and change your data on www.youtube.com'], 'youtube.com') === true, 'its own site');
ok(touches(['Read and change your data on all youtube.com sites'], 'music.youtube.com') === true, 'subdomain');
ok(
  touches(['Read and change your data on www.youtube.com', 'Block content on any page you visit'], 'nytimes.com') === true,
  'another permission',
);
ok(
  suspicion({ permissions: ['declarativeNetRequest'] }, { group: 'adblock', now: 1e12 }) >
    suspicion({ permissions: ['storage'] }, { group: 'productivity', now: 1e12 }) * 4,
  'suspicion',
);
console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
