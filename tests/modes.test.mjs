import assert from 'assert';
import { asLists, asMap, changed, goals, listModes, moves, nextChange, slot, stand, stateOf, timed, useful } from '../js/modes.js';
let n = 0,
  failed = 0;
const ok = (name, f) => {
  n++;
  try {
    f();
  } catch (e) {
    failed++;
    console.log('FAILED', name, e.message.slice(0, 400));
  }
};
const E = (id, enabled = true, o = {}) => ({ id, name: id, enabled, mayDisable: true, ...o });
const base = () => [E('ads'), E('ads2', false), E('notes'), E('wid', false), E('igr', false), E('video'), E('vpn'), E('pass'), E('ai')];
const groups = [
  { id: 'adblock', items: ['ads', 'ads2'] },
  { id: 'productivity', items: ['notes'] },
  { id: 'cashback', items: ['wid', 'igr'] },
  { id: 'media', items: ['video'] },
  { id: 'vpn', items: ['vpn'] },
  { id: 'security', items: ['pass'] },
  { id: 'ai', items: ['ai'] },
  { id: 'other', items: [] },
];
const [work, shop, eco] = listModes(null);
const nothing = { on: [], off: [] };
const go = (mode, exts, { held = {}, locked = new Set(['pass']), memory = {}, normal = stateOf(exts, held), sites = nothing } = {}) => {
  const w = goals(mode, { exts, groups, locked, memory, normal });
  return { w, ...moves(w, { exts, held, sites }) };
};
const after = (exts, m) => exts.map((e) => ({ ...e, enabled: m.on.includes(e.id) ? true : m.off.includes(e.id) ? false : e.enabled }));
ok('names of the modes', () =>
  assert.deepEqual(
    listModes(null).map((m) => m.name),
    ['Work', 'Shopping', 'Eco'],
  ),
);
ok('work turns off videos, nothing else', () => {
  const r = go(work, base());
  assert.deepEqual([r.on, r.off], [[], ['video']]);
});
ok('shopping turns on cashback and turns off the ad blocker', () => {
  const r = go(shop, base());
  assert.deepEqual([r.on.sort(), r.off], [['igr', 'wid'], ['ads']]);
});
ok('shopping: only the usual cashback', () => {
  const r = go(shop, base(), { memory: { cashback: ['wid'] } });
  assert.deepEqual(r.on, ['wid']);
});
ok('shopping: one cashback already on is enough', () => {
  const e = base();
  e[4].enabled = true;
  const r = go(shop, e);
  assert.deepEqual(r.on, []);
});
ok('eco keeps ad blockers, VPN and passwords', () => {
  const r = go(eco, base());
  assert.deepEqual([r.on, r.off.sort()], [[], ['ai', 'notes', 'video']]);
});
ok('from eco to work: starts again from the usual state', () => {
  const a = base();
  const normal = stateOf(a, {});
  const b = after(a, go(eco, a));
  const r = go(work, b, { normal });
  assert.deepEqual([r.on.sort(), r.off], [['ai', 'notes'], []]);
});
ok('leaving puts everything back', () => {
  const a = base();
  const normal = stateOf(a, {});
  const b = after(a, go(eco, a));
  const m = moves(asMap(normal), { exts: b, held: {}, sites: nothing });
  assert.deepEqual(
    after(b, m).map((e) => e.enabled),
    a.map((e) => e.enabled),
  );
});
ok('a protected one is never turned off', () => {
  const r = go(eco, base(), { locked: new Set(['pass', 'ai']) });
  assert.ok(!r.off.includes('ai'));
});
ok('a custom mode is exact', () => {
  const r = go({ id: 'x', on: ['wid', 'ads'], off: ['ads2', 'notes', 'igr', 'video', 'vpn', 'ai'] }, base());
  assert.deepEqual([r.on, r.off.sort()], [['wid'], ['ai', 'notes', 'video', 'vpn']]);
});
ok('new extension: follows its group', () => {
  const e = [...base(), E('img')];
  const g = groups.map((x) => (x.id === 'media' ? { ...x, items: ['video', 'img'] } : x));
  const w = goals({ id: 'x', on: ['ads'], off: ['video'] }, { exts: e, groups: g, locked: new Set(), memory: {}, normal: nothing });
  assert.equal(w.get('img'), false);
});
ok('new extension on its own: left alone', () => {
  const w = goals(
    { id: 'x', on: ['ads'], off: ['video'] },
    { exts: [...base(), E('fresh')], groups: [...groups, { id: 'g1', items: ['fresh'] }], locked: new Set(), memory: {}, normal: nothing },
  );
  assert.ok(!w.has('fresh'));
});
ok('new one in a divided group: left alone', () => {
  const g = [{ id: 'adblock', items: ['ads', 'ads2', 'n'] }];
  const w = goals(
    { id: 'x', on: ['ads'], off: ['ads2'] },
    { exts: [E('ads'), E('ads2'), E('n')], groups: g, locked: new Set(), memory: {}, normal: nothing },
  );
  assert.ok(!w.has('n'));
});
// An open site keeps the upper hand
ok('a site wants it: stays on, goes off after the visit', () => {
  const r = go(eco, base(), { sites: { on: ['video'], off: [] } });
  assert.ok(!r.off.includes('video'));
  assert.equal(r.held.video, 'on');
});
ok('a site refuses it: stays off, back on afterwards', () => {
  const e = base();
  e[0].enabled = false;
  const r = go({ id: 'x', on: ['ads'], off: [] }, e, { held: { ads: 'off' }, sites: { on: [], off: ['ads'] } });
  assert.deepEqual(r.on, []);
  assert.equal(r.held.ads, 'off');
});
ok('turned on by a site and wanted by the mode: stays on', () => {
  const e = base();
  e[3].enabled = true;
  const r = go({ id: 'x', on: ['wid'], off: [] }, e, { held: { wid: 'on' }, sites: { on: ['wid'], off: [] } });
  assert.ok(!('wid' in r.held));
});
ok('usual state, without what sites changed', () => {
  const e = base();
  e[3].enabled = true;
  assert.ok(stateOf(e, { wid: 'on' }).off.includes('wid'));
});
ok('set by a company: left alone', () => {
  const e = base();
  e[5].mayDisable = false;
  const r = go(work, e);
  assert.deepEqual(r.off, []);
});
// Changed
ok('changed or not', () => {
  const a = base();
  const r = go(work, a);
  const b = after(a, r);
  const mode = { id: 'work', want: asLists(r.w) };
  assert.equal(changed(mode, { exts: b, held: {}, timers: {} }), false);
  const c = b.map((e) => (e.id === 'ads' ? { ...e, enabled: false } : e));
  assert.equal(changed(mode, { exts: c, held: {}, timers: {} }), true);
  assert.equal(changed(mode, { exts: c, held: {}, timers: { ads: { at: 1, on: true } } }), false);
  assert.equal(changed(mode, { exts: c, held: { ads: 'off' }, timers: {} }), false);
});
ok('useful', () => {
  assert.equal(
    useful(shop, [
      { id: 'cashback', items: [] },
      { id: 'adblock', items: ['a'] },
    ]),
    false,
  );
  assert.equal(useful(work, groups), true);
  assert.equal(
    useful(eco, [
      { id: 'adblock', items: ['a'] },
      { id: 'ai', items: [] },
    ]),
    false,
  );
});
// Schedules
const T = (s) => +new Date(s);
const h = { days: 'week', from: 540, to: 1080 };
ok('current slot', () => {
  const s = slot(h, T('2026-12-23T10:00'));
  assert.deepEqual([s.start, s.end], [T('2026-12-23T09:00'), T('2026-12-23T18:00')]);
});
ok('in the evening: tomorrow morning', () => assert.equal(slot(h, T('2026-12-23T18:00')).start, T('2026-12-24T09:00')));
ok('Friday evening: Monday', () => assert.equal(slot(h, T('2026-12-25T19:00')).start, T('2026-12-28T09:00')));
ok('weekend', () => assert.equal(slot({ days: 'end', from: 600, to: 1200 }, T('2026-12-23T10:00')).start, T('2026-12-26T10:00')));
ok('at night, across two days', () => {
  const s = slot({ days: 'all', from: 1320, to: 360 }, T('2026-12-23T02:00'));
  assert.deepEqual([s.start, s.end], [T('2026-12-22T22:00'), T('2026-12-23T06:00')]);
});
process.env.TZ = 'Europe/Paris';
ok('daylight saving time', () => {
  const s = slot({ days: 'all', from: 540, to: 1080 }, +new Date(2026, 2, 29, 0, 30));
  assert.equal(new Date(s.start).getHours(), 9);
  assert.equal(new Date(s.end).getHours(), 18);
});
ok('next change', () => {
  const m = [{ id: 'a', hours: h }, { id: 'b' }];
  assert.equal(nextChange(m, null, T('2026-12-23T08:00')), T('2026-12-23T09:00'));
  assert.equal(nextChange(m, { until: T('2026-12-23T18:00') }, T('2026-12-23T10:00')), T('2026-12-23T18:00'));
  assert.equal(nextChange([], null, 1), Infinity);
});
// Hours of a group or an extension
const night = { days: 'all', from: 1320, to: 360 };
ok('on during the slot, off until the next one', () => {
  assert.deepEqual(stand(h, T('2026-12-23T10:00')), { on: true, until: T('2026-12-23T18:00'), mark: T('2026-12-23T09:00') });
  assert.deepEqual(stand(h, T('2026-12-23T18:00')), { on: false, until: T('2026-12-24T09:00'), mark: -T('2026-12-24T09:00') });
  assert.equal(stand(night, T('2026-12-23T02:00')).on, true);
});
ok('the mark only moves when something has to change', () => {
  assert.equal(stand(h, T('2026-12-23T10:00')).mark, stand(h, T('2026-12-23T17:59')).mark);
  assert.notEqual(stand(h, T('2026-12-23T10:00')).mark, stand(h, T('2026-12-24T10:00')).mark);
});
ok('the next alarm takes these hours into account', () => assert.equal(nextChange([], null, T('2026-12-23T10:00'), { 'g:media': h }), T('2026-12-23T18:00')));
ok('a protected extension does not go off with its group', () => {
  const want = timed([['g:cashback', { on: false }]], { hours: {}, groups, locked: { wid: true } });
  assert.deepEqual([...want], [['igr', false]]);
  assert.equal(timed([['g:cashback', { on: true }]], { hours: {}, groups, locked: { wid: true } }).get('wid'), true);
});
ok('an extension with its own hours does not follow its group', () => {
  const hours = { 'g:cashback': h, 'e:igr': night };
  assert.deepEqual([...timed([['g:cashback', { on: true }]], { hours, groups, locked: {} })], [['wid', true]]);
  assert.deepEqual([...timed([['e:igr', { on: false }], ['g:gone', { on: true }]], { hours, groups, locked: {} })], [['igr', false]]);
});
console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
