// Turning an extension off closes its tabs: they are noted, then reopened once.
import assert from 'assert';

const area = () => {
  const d = {};
  return {
    d,
    get: async (wanted) => Object.fromEntries(Object.entries(wanted).map(([key, value]) => [key, structuredClone(key in d ? d[key] : value)])),
    set: async (some) => Object.assign(d, structuredClone(some)),
  };
};
let closed = []; // what Chrome remembers, the last one first
let opened = [];
let shown = 0;
let tabs = [];
const pages = { notepad: ['n1', 'n2'], sleepy: ['s1'], plain: [] };
globalThis.chrome = {
  i18n: { getUILanguage: () => 'en' },
  runtime: { id: 'offtopus' },
  storage: { local: area(), session: area(), sync: area() },
  management: { setEnabled: async (id, on) => { if (!on) closed.unshift(...pages[id]); } },
  sessions: {
    getRecentlyClosed: async () => closed.slice(0, 25).map((sessionId) => ({ tab: { sessionId } })),
    restore: async (id) => {
      if (id === 'lost') throw new Error('Invalid session id');
      opened.push(id);
    },
  },
  tabs: { query: async ({ active } = {}) => (active ? tabs.slice(0, 1) : tabs), update: async (id) => { shown = id; } },
  scripting: {
    executeScript: async ({ target }) => {
      const { url } = tabs.find((t) => t.id === target.tabId);
      if (url === 'other') throw new Error('Cannot access a chrome-extension:// URL of different extension');
      if (url === 'chrome') throw new Error('Cannot access a chrome:// URL');
    },
  },
};
Object.defineProperty(globalThis, 'navigator', { value: { locks: { request: async (_name, f) => f() } }, configurable: true });
const { reopen, shut, tabsOfOthers, takeTabs, wouldLose } = await import('../js/tabs.js');
const { keepsTabs } = await import('../js/classify.js');

let n = 0;
let failed = 0;
const ok = async (what, f) => {
  n++;
  try {
    await f();
  } catch (error) {
    failed++;
    console.log('FAILED', what, error.message.slice(0, 300));
  }
};
const open = (count, url = 'other') => Array.from({ length: count }, (_, i) => ({ id: i + 1, url }));

for (const [name, description, sleeps] of [
  ['The Great Suspender', '', true],
  ['Tiny Suspender', 'Automatically suspends unused tabs', true],
  ['Dormouse', 'Hibernate the tabs you do not use', true],
  ['Marmotte', 'Met vos onglets en veille', true],
  ['Tab Suspender (Tab Unloader)', '', true],
  ['OneTab', 'Save up to 95% memory and reduce tab clutter', false],
  ['Suspense Timer', 'Countdown for your meetings', false],
  ['Never Sleep', 'Keeps your computer awake', false],
]) await ok(`puts tabs to sleep or not: ${name}`, () => assert.equal(keepsTabs({ name, description }), sleeps));

await ok('only counts the tabs of other extensions', async () => {
  tabs = [{ id: 1, url: 'web' }, { id: 2, url: 'other' }, { id: 3, url: 'chrome' }, { id: 4, url: 'other' }];
  assert.equal(await tabsOfOthers(), 2);
});
await ok('refuses to turn off a tab suspender when Chrome could not reopen everything', async () => {
  tabs = open(25);
  assert.equal(await wouldLose({ name: 'Tab Suspender' }), false);
  tabs = open(26);
  assert.equal(await wouldLose({ name: 'Tab Suspender' }), true);
  assert.equal(await wouldLose({ name: 'Notepad' }), false);
});

await ok('notes the tabs that close, and nobody else’s', async () => {
  closed = ['mine'];
  assert.equal(await shut('notepad'), 2);
  assert.equal(await shut('plain'), 0);
  assert.equal(await shut('sleepy'), 1);
  assert.deepEqual(Object.keys(chrome.storage.session.d.shut), ['notepad', 'sleepy']);
});
await ok('gives them back once', async () => {
  assert.deepEqual(await takeTabs((id) => id === 'notepad'), ['n1', 'n2']);
  assert.deepEqual(await takeTabs((id) => id === 'notepad'), []);
  assert.deepEqual(await takeTabs(() => true), ['s1']);
});
await ok('weighed twice: the tabs of both times', async () => {
  closed = [];
  await shut('notepad', true);
  pages.notepad = ['n3'];
  await shut('notepad', true);
  assert.deepEqual(await takeTabs((_, noted) => noted.paused), ['n3', 'n1', 'n2']);
});

await ok('reopens in order, skips what is gone, and goes back to your tab', async () => {
  tabs = [{ id: 7, url: 'web' }];
  await reopen(['s1', 'lost', 'n1']);
  assert.deepEqual(opened, ['s1', 'n1']);
  assert.equal(shown, 7);
});

console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
