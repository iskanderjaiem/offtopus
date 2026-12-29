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
const { SORTING, arrange, catchUp, firstLocks, placesOf } = await import('../js/arrange.js');
const { bareNames, named } = await import('../js/lang.js');
const { backUp, expand, load, lockSleepers, lockedIn, restore, restoreFromSync, snapshot } = await import('../js/store.js');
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
  assert.deepEqual(s.settings, { unusedDays: 90, autoReload: true, lang: '', theme: '', bar: '' });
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
// An update of Offtopus that knows more extensions
const app = (id, name, description = '') => ({ id, name, description, type: 'extension', enabled: true, mayDisable: true });
const older = [app('chat', 'WhatsApp Web Plus'), app('dino', 'Dino Game'), app('mine', 'Reddit Enhancement Suite'), app('odd', 'Thingamajig')];
const former = arrange(null, []).filter((g) => !['social', 'games'].includes(g.id));
former.find((g) => g.id === 'other').items = ['chat', 'dino', 'odd'];
former.find((g) => g.id === 'productivity').items = ['mine'];
await ok('new groups after an update: only what was in “Other” moves', () => {
  const next = catchUp(former, older);
  const where = Object.fromEntries(next.flatMap((g) => g.items.map((id) => [id, g.id])));
  assert.deepEqual(where, { chat: 'social', dino: 'games', mine: 'productivity', odd: 'other' });
  const order = next.map((g) => g.id);
  assert.deepEqual(order.slice(order.indexOf('media'), order.indexOf('media') + 3), ['media', 'social', 'games']);
  assert.equal(former.length + 2, next.length);
  assert.deepEqual(placesOf(next, { chat: 'other', gone: 'dev' }), { ...where, gone: 'dev' });
});
await ok('the catch-up happens once, on every computer', async () => {
  await chrome.storage.local.set({ groups: former, sorting: SORTING });
  assert.equal((await snapshot()).sorting, SORTING);
  await restore({ offtopus: 1, groups: former });
  assert.equal((await load()).sorting, 0);
});

// Until 1.3.0, the usual names were saved, in the language of the moment.
await ok('a name you did not choose follows the language', async () => {
  const names = (kind, list, old) => bareNames(kind, list, old).map((x) => x.name || `(${named(kind, { ...x, name: '' })})`);
  const list = [{ id: 'security', name: 'Mots de passe' }, { id: 'ai', name: 'AI' }, { id: 'dev', name: 'Workshop' }, { id: 'gmine', name: 'Passwords' }];
  assert.deepEqual(names('groups', list, true), ['(Passwords)', '(AI)', 'Workshop', 'Passwords']);
  assert.deepEqual(names('modes', [{ id: 'work', name: 'Travail' }, { id: 'eco', name: 'Zen' }], true), ['(Work)', 'Zen']);
  assert.equal(bareNames('modes', null, true), null);
});
await ok('a name you did choose stays, even if it is the usual one of another language', () =>
  assert.deepEqual(bareNames('groups', [{ id: 'security', name: 'Mots de passe' }]), [{ id: 'security', name: 'Mots de passe' }]));

const sleeper = app('zzz', 'Sleepy Tabs', 'Puts your idle tabs to sleep');
await ok('protected at first: passwords, and tabs put to sleep', () => {
  const list = [app('vault', 'Bitwarden Password Manager'), sleeper, app('chat', 'WhatsApp Web Plus')];
  assert.deepEqual(firstLocks(arrange(null, list), list), { vault: true, zzz: true });
});
await ok('a protection you removed does not come back', async () => {
  await chrome.storage.local.set({ locked: { a: true } });
  await lockSleepers([sleeper]);
  assert.deepEqual(lockedIn((await load()).locked), ['a', 'zzz']);
  await chrome.storage.local.set({ locked: { a: true, zzz: false } });
  await lockSleepers([sleeper]);
  assert.deepEqual(lockedIn((await load()).locked), ['a']);
});

// Chrome weighs a synced item once it is written as JSON, where “<” takes six letters.
const weight = (key, value) => key.length + Buffer.byteLength(JSON.stringify(value).replaceAll('<', '<<<<<<'));
await ok('names in any alphabet: small enough pieces, and nothing lost', async () => {
  const names = ['広告ブロッカー', '🐙🐙🐙🐙🐙', '<<<<<<<<', '"\\"\\"\\"', 'Блокировщик', 'مانع الإعلانات'];
  const ids = exts.flatMap((e) => ['', 'x', 'y'].map((end) => e.id + end));
  const nicks = Object.fromEntries(ids.map((id, i) => [id, [...names[i % names.length].repeat(6)].slice(0, 20).join('')]));
  await chrome.storage.local.set({ groups: arrange(null, exts), nicks });
  const synced = area();
  chrome.storage.sync = synced;
  await backUp();
  const pieces = Object.entries(synced.d);
  assert.ok(pieces.length > 5);
  for (const [key, value] of pieces) assert.ok(weight(key, value) <= 8192, `${key} ${weight(key, value)}`);
  // An emoji cut in two would be lost on the way.
  for (const [key, value] of pieces) assert.ok(typeof value === 'number' || value.isWellFormed(), key);
  await chrome.storage.local.set({ nicks: {} });
  assert.equal(await restoreFromSync(), true);
  assert.deepEqual((await load()).nicks, nicks);
  assert.equal((await load()).unsynced, false);
});
await ok('too much for Chrome to sync: it is written down, then forgotten', async () => {
  const refuse = (message) => {
    chrome.storage.sync.set = async () => {
      throw new Error(message);
    };
  };
  refuse('QUOTA_BYTES quota exceeded');
  await backUp();
  assert.equal((await load()).unsynced, true);
  refuse('This request exceeds the MAX_WRITE_OPERATIONS_PER_MINUTE quota.');
  await backUp();
  assert.equal((await load()).unsynced, false);
});
console.log(`${n} of 19 correct`);
if (n !== 19) process.exitCode = 1;
