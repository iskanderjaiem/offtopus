// What slows a page down: readings are never exact, and nobody may be accused by mistake.
import assert from 'assert';
import { findSlow, reloadAndRead } from '../js/measure.js';

let n = 0;
let failed = 0;
const test = async (name, f) => {
  n++;
  try { await f(); } catch (error) { failed++; console.log('FAILED', name, error.message); }
};

// Always the same “chance”, so that the test always says the same thing.
let seed = 1;
const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ids = Array.from({ length: 18 }, (_, i) => `e${i}`);

// A page on a busy computer: every reading is a little too long, one in eight far too long, and it gets
// worse as extensions go off and on.
function page(costs) {
  const seen = { readings: 0 };
  seen.read = async (off) => {
    seen.readings++;
    const exact = ids.reduce((all, id) => all + (off.includes(id) ? 0 : costs[id] || 0), 0);
    return Math.round(exact + 30 + chance() * 25 + seen.readings * 1.2 + (chance() < 0.12 ? 40 + chance() * 160 : 0));
  };
  return seen;
}
async function many(costs, times = 400) {
  let wrong = 0;
  let readings = 0;
  const found = {};
  for (let i = 0; i < times; i++) {
    const here = page(costs);
    const { slow } = await findSlow(ids, here.read);
    readings += here.readings;
    if ([...slow.keys()].some((id) => !costs[id])) wrong++;
    for (const [id, ms] of slow) (found[id] ||= []).push(ms);
  }
  return { wrong: wrong / times, readings: readings / times, found, times };
}

await test('nothing slow: nobody is accused, and it is over quickly', async () => {
  const { wrong, readings } = await many({});
  assert.equal(wrong, 0);
  assert.ok(readings < 6, `${readings} readings`);
});
await test('four slow ones: found, with about the right figures, and no one else', async () => {
  const costs = { e2: 300, e5: 165, e9: 80, e14: 60 };
  const { wrong, readings, found, times } = await many(costs);
  assert.ok(wrong < 0.01, `wrong ${wrong * 100}% of the time`);
  assert.ok(readings < 40, `${readings} readings`);
  for (const id of ['e2', 'e5']) {
    assert.ok(found[id].length > times * 0.98, `${id} found ${found[id].length} times`);
    const average = found[id].reduce((a, b) => a + b, 0) / found[id].length;
    assert.ok(Math.abs(average - costs[id]) < costs[id] * 0.15, `${id}: ${average} instead of ${costs[id]}`);
  }
});
await test('many light ones: they add up, but none of them is slow', async () => {
  const { wrong } = await many(Object.fromEntries(ids.slice(0, 10).map((id) => [id, 30])));
  assert.ok(wrong < 0.01);
});

// An extension at work before the page exists: Chrome counts no long frame, but the page answers late.
function browser({ first, frames = [], blind = false }) {
  let listener;
  const start = Date.now();
  let reloaded = Infinity;
  globalThis.chrome = {
    tabs: {
      onUpdated: { addListener: (f) => { listener = f; }, removeListener: () => {} },
      reload: async () => { reloaded = Date.now(); setTimeout(() => listener(1, { status: 'complete' }), 60); },
    },
    scripting: {
      executeScript: async ({ injectImmediately, args }) => {
        if (!injectImmediately) return [{ result: frames.filter(([at]) => at >= args[1]).map(([, ms]) => ms) }];
        if (blind) throw new Error('Cannot access contents of the page');
        // For a moment, the page that is about to leave still answers.
        return [{ result: Date.now() - reloaded > 30 ? { born: 2, begun: 10, at: 10 + first } : { born: 1, begun: 10, at: Date.now() - start + 9000 } }];
      },
    },
  };
}
await test('work done before the page exists counts too', async () => {
  browser({ first: 310, frames: [[900, 80]] });
  assert.deepEqual(await reloadAndRead(1), [310, 80]);
});
await test('and it is not counted twice', async () => {
  browser({ first: 310, frames: [[15, 305], [900, 80]] });
  assert.deepEqual(await reloadAndRead(1), [310, 80]);
});
await test('a page that does not answer is read as before', async () => {
  browser({ first: 310, frames: [[900, 80]], blind: true });
  assert.equal((await reloadAndRead(1)).reduce((a, b) => a + b, 0), 80);
});

console.log(`${n - failed} of ${n} correct`);
process.exit(failed ? 1 : 0);
