// Backup: there and back, size of the pieces, new computer, unknown file.
import assert from 'assert';
const area = () => {
  const d = {};
  return {
    d,
    get: async (k) =>
      k === null
        ? structuredClone(d)
        : typeof k === 'string'
          ? k in d
            ? { [k]: structuredClone(d[k]) }
            : {}
          : Object.fromEntries(Object.entries(k).map(([a, v]) => [a, a in d ? structuredClone(d[a]) : v])),
    set: async (o) => {
      Object.assign(d, structuredClone(o));
    },
  };
};
const exts = Array.from({ length: 80 }, (_, i) => ({
  id: String.fromCharCode(97 + (i % 26)).repeat(31) + String.fromCharCode(97 + Math.floor(i / 26)),
  name: `Extension ${i}`,
  description: '',
  type: 'extension',
  enabled: true,
  mayDisable: true,
}));
globalThis.chrome = {
  i18n: { getUILanguage: () => 'en' },
  runtime: { id: 'offtopus' },
  management: { getAll: async () => exts },
  storage: { local: area(), sync: area(), session: area() },
};
Object.defineProperty(globalThis, 'navigator', { value: { locks: { request: async (_n, f) => f() } }, configurable: true });
const { arrange, backUp, load, restore, restoreFromSync, snapshot, expand } = await import('../js/store.js');
let n = 0;
const ok = async (name, f) => {
  try {
    await f();
    n++;
  } catch (e) {
    console.log('FAILED', name, e.message.slice(0, 300));
  }
};
// Computer A: a custom group, extensions moved, rules
const groups = arrange(null, exts);
groups.push({
  id: 'gevening',
  name: 'Evening « é » <b>',
  color: 'bleu',
  glyph: 'star',
  items: exts.slice(0, 20).map((e) => e.id),
  mine: true,
});
groups.forEach((g) => {
  if (g.id !== 'gevening') g.items = g.items.filter((i) => !groups.at(-1).items.includes(i));
});
const homes = Object.fromEntries(groups.flatMap((g) => g.items.map((i) => [i, g.id])));
await chrome.storage.local.set({
  groups,
  homes,
  locked: { [exts[3].id]: true },
  minuteries: { [exts[4].id]: 60 },
  sites: { 'lemonde.fr': ['g:adblock', `e:${exts[5].id}`] },
  settings: { remind: true, notify: true, unusedDays: 90, autoReload: true },
  shops: { 'secret.fr': { ids: [] } },
  costs: { a: { mb: 3, host: 'private.fr' } },
});
await backUp();
const sync = chrome.storage.sync.d;
await ok('pieces under 8 KB', () => {
  for (const [k, v] of Object.entries(sync))
    assert.ok(k.length + Buffer.byteLength(JSON.stringify(v)) <= 8192, `${k} ${Buffer.byteLength(JSON.stringify(v))}`);
});
await ok('nothing about shops or measurements', () => {
  const t = JSON.stringify(sync);
  assert.ok(!/secret\.fr|private\.fr/.test(t));
});
await ok('permissions are not copied', async () => {
  const s = await snapshot();
  assert.deepEqual(s.settings, { unusedDays: 90, autoReload: true, lang: '' });
});
// Computer B: empty local storage
for (const k of Object.keys(chrome.storage.local.d)) delete chrome.storage.local.d[k];
await ok('new computer: everything comes back', async () => {
  assert.equal(await restoreFromSync(), true);
  const s = await load();
  const g = arrange(s.groups, exts, s.homes);
  assert.deepEqual(g.find((x) => x.id === 'gevening').items.sort(), groups.at(-1).items.sort());
  assert.equal(
    g.reduce((a, x) => a + x.items.length, 0),
    exts.length,
  );
  assert.deepEqual(s.sites, { 'lemonde.fr': ['g:adblock', `e:${exts[5].id}`] });
  assert.equal(s.settings.remind, false);
  assert.equal(s.settings.unusedDays, 90);
  assert.deepEqual(expand(['g:gevening', `e:${exts[5].id}`], g).length, 20);
});
await ok('uninstalled then installed again: same group', async () => {
  const s = await load();
  const fewer = arrange(arrange(s.groups, exts, s.homes), exts.slice(1), s.homes);
  assert.ok(!fewer.some((g) => g.items.includes(exts[0].id)));
  assert.ok(
    arrange(fewer, exts, s.homes)
      .find((g) => g.id === 'gevening')
      .items.includes(exts[0].id),
  );
});
for (const [name, c] of Object.entries({
  empty: null,
  other: { a: 1 },
  'missing groups': { offtopus: 1 },
  'broken groups': { offtopus: 1, groups: [{ id: 'x' }] },
  text: 'x',
  'wrong types': {
    offtopus: 1,
    groups: [{ id: 'other', name: 4, color: {}, glyph: 'zzz' }, null, 'x'],
    homes: 4,
    sites: { 'a.fr': 'x' },
    locked: [1],
    minuteries: 'z',
    settings: 3,
  },
}))
  await ok(`unknown file (${name})`, async () => {
    const before = JSON.stringify(chrome.storage.local.d);
    const r = await restore(c);
    if (r) {
      const s = await load();
      const g = arrange(s.groups, exts, s.homes);
      assert.ok(g.every((x) => typeof x.id === 'string' && typeof x.name === 'string' && typeof x.color === 'string'));
      Object.values(s.sites).forEach((k) => assert.ok(Array.isArray(k) && k.every((y) => typeof y === 'string')));
      assert.equal(typeof s.homes, 'object');
      assert.equal(typeof s.settings.unusedDays, 'number');
    } else assert.equal(JSON.stringify(chrome.storage.local.d), before);
  });
console.log(`${n} of 11 correct`);
if (n !== 11) process.exitCode = 1;
