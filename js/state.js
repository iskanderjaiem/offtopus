// The state on screen and everything you can do. Views only read S and call these functions.

import { SORTING, arrange, catchUp, cluesHere, firstLocks, outdated, placesOf } from './arrange.js';
import { COLORS, headOf, keepsTabs, normalize } from './classify.js';
import { buildCatalog, parse, plan } from './commands.js';
import { insights } from './insights.js';
import { armTimers, markNews } from './actions.js';
import { freeMemory, wait } from './measure.js';
import { covers, hostOf } from './cart.js';
import { resume, worthAsking } from './declutter.js';
import { ENOUGH, forget, learn, recent } from './habits.js';
import { dropNames, readPast } from './history.js';
import { worksOn } from './hunt.js';
import { L, bareNames, named, speak } from './lang.js';
import { readList } from './list.js';
import { READY, changed, glyphFor, listModes, stateOf, useful } from './modes.js';
import { everywhere, waiting } from './rights.js';
import { WORDS } from './say.js';
import { backUp, bare, expand, listExtensions, load, lockSleepers, lockedIn, restore, restoreFromSync, snapshot, update, wishes } from './store.js';
import { tabsOfOthers } from './tabs.js';
import { report, ruled, when, whoIn } from './words.js';

const DAY = 86400000;

// popup.html says so itself. Asking the browser is not enough: Vivaldi answers that no popup is open, even
// from inside it.
export const IS_POPUP = document.documentElement.classList.contains('popup');

export const S = {
  exts: [], byId: new Map(), groups: [], locked: new Set(), costs: {}, page: null, changes: {}, minuteries: {}, timers: {},
  memory: {}, sites: {}, held: {}, shops: {}, dismissed: {}, settings: {}, since: 0, modes: null, mode: null, nicks: {}, fresh: {}, alerts: {}, habits: {}, wins: 0, newcomers: {}, invited: 0, tips: 0, hours: {}, stars: [], why: {}, names: {}, notes: {}, copies: [],
  view: 'home', query: '', open: null, voice: null, toast: null, menu: null, drag: null, renaming: null,
  weighing: null, hunt: null, cart: null, clear: null, halfway: null, tab: null, lost: 0, advice: null, ready: false, unread: false, unsynced: false,
  past: null, list: null, sight: null,
  find: false, map: false, deep: false, loose: false,
};

// The search bar takes the best place of the popup. With few extensions, all in sight, it starts put away:
// a magnifier stays, and the first letter typed brings it back.
const FEW = 10;
export const barAway = () => (S.settings.bar || (S.exts.length < FEW ? 'away' : 'shown')) === 'away';
export const barHidden = () => IS_POPUP && barAway() && !S.find && !S.query && !S.voice;

// With more groups than that, the map would be cut off at the bottom of the popup: it starts as a single
// line. Without the search bar, there is room for one more.
export const crowded = () => IS_POPUP && S.groups.filter((g) => g.items.length || g.mine).length > (barAway() ? 6 : 5);

let paint = () => {};
let queued = false;
export const onDraw = (fn) => { paint = fn; };
export function set(patch) {
  Object.assign(S, patch);
  if (queued) return;
  queued = true;
  queueMicrotask(() => { queued = false; paint(); });
}

export const groupOf = (id) => S.groups.find((g) => g.items.includes(id));
export const allModes = () => listModes(S.modes).map((m) => ({ ...m, name: named('modes', m) }));
export const modesHere = () => allModes().filter((m) => useful(m, S.groups));
export const catalog = () => buildCatalog(S.groups, S.exts, allModes());
// Asks the service worker, which owns every change. It answers with an error when Chrome refused.
export async function tell(type, message = {}) {
  const answer = await chrome.runtime.sendMessage({ type, ...message });
  if (answer?.error) throw new Error(answer.error);
  return answer;
}

export async function refresh() {
  let [saved, exts, { hunt }] = await Promise.all([load(), listExtensions(), chrome.storage.session.get({ hunt: null })]);
  if (!saved.groups && await restoreFromSync()) saved = await load();
  await speak(saved.settings.lang);
  const old = saved.sorting < SORTING;
  const late = saved.groups && outdated(saved.sorting);
  const placed = new Set(saved.groups?.flatMap((g) => g.items));
  const clues = late || exts.some((e) => !placed.has(e.id)) ? await cluesHere() : undefined;
  // A name you did not choose is not saved: it follows the language.
  let groups = arrange(bareNames('groups', saved.groups, old), exts, saved.homes, clues);
  const modes = bareNames('modes', saved.modes, old);
  if (late) groups = catchUp(groups, exts, clues);
  // The service worker can protect an extension at the same moment: they take turns.
  const locked = !saved.locked ? await update('locked', (l) => l || firstLocks(groups, exts)) : late ? await lockSleepers(exts) : saved.locked;
  const kept = bareNames('groups', groups);
  if (old || JSON.stringify(kept) !== JSON.stringify(saved.groups)) {
    // No room to write it down: it will be sorted the same way next time.
    await chrome.storage.local.set({ groups: kept, modes, sorting: SORTING, ...(late ? { homes: placesOf(groups, saved.homes) } : {}) }).catch(() => {});
    tell('modes'); // the icon's menu was waiting for them
  }
  await leaveWords(saved);
  // Paused for a weighing or a question, an extension still shows as on. Not the culprit.
  const shown = exts.map((e) => (saved.paused.includes(e.id) && hunt?.stage !== 'guilty' ? { ...e, enabled: true } : e));
  set({ ...saved, modes, exts: shown, byId: new Map(shown.map((e) => [e.id, e])), groups, locked: new Set(lockedIn(locked)), ready: true });
  if (S.clear?.ids) trimClear();
}

// The service worker does not load the languages, and Chrome only gives it the words of its own. If you chose
// another one, or if it has none in this language, leave it the few it needs.
async function leaveWords({ words }) {
  const code = L.file === chrome.i18n.getMessage('language') ? '' : L.file;
  const { version } = chrome.runtime.getManifest();
  if (code ? words?.code === code && words.version === version : !words) return;
  const at = (path) => path.split('.').reduce((part, key) => part[key], L.text);
  await chrome.storage.local.set({ words: code ? { code, version, texts: Object.fromEntries(WORDS.map((path) => [path, at(path)])) } : null });
  await tell('modes');
}

// What the service worker had to say, when it was the one to open the popup again.
export const SAID = {
  weighed: () => L.report.weighed, undone: () => L.report.undone, stopped: () => L.hunt.stopped,
  agreed: ({ setting }) => L.site.agreed[setting], ruled: ({ rules }) => ruled(rules),
};

export const allAdvice = () => insights({ ...S, now: Date.now(), groupOf: (id) => groupOf(id)?.id, unusedDays: S.settings.unusedDays });

// Message at the bottom

let toastTimer;
export function toast(text, actions = [], time = 7000) {
  set({ toast: { text, actions, time } });
  holdToast(false);
}
export function holdToast(hold) {
  clearTimeout(toastTimer);
  if (!hold) toastTimer = setTimeout(() => set({ toast: null }), S.toast?.time);
}

export const onSite = () => IS_POPUP && /^https?:/.test(S.tab?.url || '');
const reloadPage = () => ({ label: L.reload, run: () => { chrome.tabs.reload(S.tab.id); set({ toast: null }); } });
export const offerReload = (text = L.report.lit) => toast(text, [reloadPage()]);
const takeBack = (run) => ({ label: L.undo, run: () => { set({ toast: null }); run(); } });

let changing = null; // the change under way

// force: even if sleeping tabs are lost.
export function run(steps, unknown = [], byHand = true, force = false) {
  const change = carryOut(steps, unknown, byHand, force).finally(() => { if (changing === change) changing = null; });
  changing = change;
  return change;
}

async function carryOut(steps, unknown, byHand, force) {
  const cuts = steps.some((s) => !s.on && !s.delay && s.ids.length);
  // Turning off what a site had paused means you no longer want it to come back by itself.
  const over = steps.filter((s) => !s.on && !s.delay).flatMap((s) => (s.all ? S.exts.map((e) => e.id) : s.targets.flatMap(itemsOf))).filter((id) => S.held[id] === 'off');
  if (over.length) await update('held', (h) => { over.forEach((id) => { delete h[id]; }); return h; });
  const before = cuts ? await freeMemory() : 0;
  // Chrome only shows its window about new permissions after a click here.
  for (const id of steps.filter((s) => s.on && !s.delay).flatMap((s) => s.ids)) if (waiting(S.byId.get(id))) await chrome.management.setEnabled(id, true).catch(() => {});
  // The service worker does the rest: if the open tab closes, the popup goes with it.
  const result = await tell('apply', { steps, force });
  await refresh();
  const habit = byHand ? await learnFrom(steps, result) : null;
  const actions = [];
  if (result.done.length) {
    if (onSite() && S.settings.autoReload) chrome.tabs.reload(S.tab.id);
    else if (onSite()) actions.push(reloadPage());
    // Turned on or off while on a site: the right time to offer the rule.
    const [only] = steps;
    const mode = S.mode && modeChanged() && allModes().find((m) => m.id === S.mode.id);
    if (mode) actions.push({ label: L.mode.keepIn(mode.name), run: keepChanges });
    else if (habit) actions.push({ label: L.site.here, run: () => adopt(habit) });
    else if (onSite() && steps.length === 1 && !only.minutes && only.targets?.length === 1 && ruleHere(keysOf(only)[0]) !== (only.on ? 'on' : 'off')) {
      actions.push({ label: L.site.here, run: () => pin([{ site: siteHere(), keys: keysOf(only), names: whoIn(only) }]) });
    }
    actions.push({ label: L.undo, run: undoLast });
  }
  const { spared } = result;
  if (spared.length) actions.push({ label: L.tabs.anyway, run: () => run(order('off', { targets: asTargets(spared) }), [], false, true) });
  const told = steps.map((s) => ({ ...s, ids: s.ids.filter((id) => !spared.includes(id)) })).filter((s, i) => s.ids.length || !steps[i].ids.length);
  const text = report(told, result, S.byId, unknown);
  const more = say(tabsText(result), await missed(steps));
  toast(say(text, more), actions);
  if (habit) set({ advice: { ...habit, late: true } });
  if (cuts && result.done.length) countRelief(before, text, more, actions);
  return result;
}

const say = (...parts) => parts.filter(Boolean).join(L.stop);
// What happened to the tabs of the extensions that were just turned off.
const tabsText = ({ closed = 0, spared = [], off = 0, done = [] }) => say(
  closed && L.tabs.closed(closed, (off || done.filter((d) => !d.on).length) > 1),
  spared.length && L.tabs.spared(L.listOf(spared.map((id) => headOf(S.byId.get(id)?.name || '')))),
);

// The same change, made several times on the same site: it may as well be a rule

let gesture = null; // what it takes to forget the last one, if it is undone
const itemsIn = (key) => itemsOf({ type: key[0] === 'g' ? 'group' : 'ext', id: key.slice(2) }).filter((id) => S.byId.has(id));
export const nameOfKey = (key) => (key[0] === 'g' ? S.groups.find((g) => g.id === key.slice(2))?.name : headOf(S.byId.get(key.slice(2))?.name || ''));
// Refused three times: the question is not asked again, and nothing more is remembered.
const fedUp = () => Object.entries(S.dismissed).filter(([k, until]) => k.startsWith('habit:') && until > Date.now() + 365 * DAY).length >= ENOUGH;

async function learnFrom(steps, { done }) {
  const [only] = steps;
  gesture = null;
  if (!onSite() || steps.length !== 1 || only.minutes || only.delay || only.targets?.length !== 1 || !done.length || fedUp()) return null;
  const [key] = keysOf(only).map(bare);
  const now = Date.now();
  let before;
  set({ habits: await update('habits', (h) => { before = h; return learn(h, { site: siteHere(), key, on: only.on, ids: done.map((d) => d.id), now }); }) });
  gesture = { before, at: now };
  return habitHere(key);
}

// The rule to offer for the open site, if there is one.
export function habitHere(wanted) {
  const site = siteHere();
  if (!site || fedUp()) return null;
  const now = Date.now();
  for (const [key, { on, n }] of Object.entries(S.habits[site] || {})) {
    if (n < ENOUGH || (wanted && key !== wanted) || ruleHere(key) === (on ? 'on' : 'off') || S.dismissed[`habit:${site}:${key}`] > now || !itemsIn(key).length) continue;
    const last = S.habits['*']?.[key];
    const already = itemsIn(key).some((id) => S.byId.get(id).enabled) === on;
    // Already in this state, and not because of your last change: the rule would add nothing.
    if (already && !(last?.on === on && recent(last, now))) continue;
    return { kind: 'habit', key: `habit:${site}:${key}`, site, target: key, name: nameOfKey(key), on, n, done: already ? last.ids : [] };
  }
  return null;
}
export async function adopt({ site, target, name, on, done }) {
  set({ advice: null, habits: await update('habits', (h) => forget(h, site, target)) });
  await setRule(target, name, on ? 'on' : 'off', { only: on, done });
}
export const forgetHabits = () => { chrome.storage.local.set({ habits: {} }); set({ habits: {} }); };

// Permissions added by an update

// The request shows in Chrome's own window. Refusing it leaves everything as it is.
export async function agree(id) {
  try { await chrome.management.setEnabled(id, true); } catch { return; }
  await tell('apply', { steps: [{ on: true, ids: [id] }] });
  await refresh();
  if (onSite()) offerReload();
}
export const trust = async (id) => set({ advice: null, alerts: await update('alerts', (all) => { delete all[id]; return all; }) });
export async function sawNews() {
  if (Object.values(S.alerts).every((a) => a.seen)) return;
  await update('alerts', (all) => { Object.values(all).forEach((a) => { a.seen = true; }); return all; });
  await markNews();
}

// Turning off frees memory: measure it, and say it.
async function countRelief(before, text, more, actions) {
  await wait(1100);
  const mb = Math.round(await freeMemory(3) - before);
  if (mb >= 10 && S.toast?.text === say(text, more)) toast(say(L.report.freed(text, mb), more), actions);
}

// Turning off applies to every tab: if one of them needed it, say so.
async function missed(steps) {
  const cut = steps.filter((s) => !s.on && !s.delay).flatMap((s) => s.ids);
  const { present } = await chrome.storage.session.get({ present: {} });
  const sites = Object.keys(present).filter((s) => !covers(S.tab?.url || '', s) && wishes([s], S).on.some((id) => cut.includes(id)));
  return sites.length ? L.site.needed(sites) : '';
}

export async function undoLast() {
  // A change undone right away does not count.
  if (gesture && Date.now() - gesture.at < 60000) await update('habits', () => gesture.before);
  gesture = null;
  if (S.advice?.late) set({ advice: null });
  const { back, at } = await tell('undo');
  await refresh();
  tell('modes');
  toast(back ? L.report.undone : L.report.nothing, [...(back && onSite() ? [reloadPage()] : []), ...(at ? [{ label: L.redo, run: () => goBackTo(at) }] : [])]);
}

// The history

export const openHistory = async () => { set({ view: 'history', query: '', menu: null, toast: null, past: await readPast() }); };
export async function forgetPast() {
  set({ past: [], why: {} });
  await chrome.storage.local.set({ past: [], why: {} });
  await dropNames(S.exts); // the names of extensions that are gone were only there for the history
}
// Puts everything back as it was before a line.
export async function goBackTo(at) {
  const { busy, done = [] } = await tell('back', { at });
  if (busy) { toast(L.mode.busy); return; }
  await refresh();
  toast(done.length ? L.past.back(when(at)) : L.past.same, done.length ? [...(onSite() ? [reloadPage()] : []), { label: L.undo, run: undoLast }] : []);
}

const context = () => ({ exts: S.exts, groups: S.groups, locked: S.locked, memory: S.memory });
export const read = (text) => parse(text, catalog(), siteHere());
export const prepare = (cmd) => plan(cmd, context());
const itemsOf = (t) => (t.type === 'group' ? S.groups.find((g) => g.id === t.id)?.items || [] : [t.id]);
function keysOf(step) {
  const sign = step.on ? '' : '-';
  if (!step.all) return step.targets.map((t) => `${sign}${t.type === 'group' ? 'g' : 'e'}:${t.id}`);
  // “Everything except”: each whole group, or what is left of it.
  const spared = new Set(step.except.flatMap(itemsOf));
  return S.groups.filter((g) => g.items.length).flatMap((g) => (g.items.some((id) => spared.has(id))
    ? g.items.filter((id) => !spared.has(id) && !S.locked.has(id)).map((id) => `${sign}e:${id}`) : [`${sign}g:${g.id}`]));
}
export const placeProblem = (cmd) => {
  const place = cmd?.clauses?.find((c) => c.place?.startsWith('?'))?.place;
  if (!place) return null;
  return place === '?' ? L.bar.openFirst : L.bar.openSite(place.slice(1));
};
// Questions: the answer is a list of extensions.
const ANSWERS = {
  on: (e) => e.enabled,
  off: (e) => !e.enabled,
  reads: (e) => readsAll(e),
  fresh: (e) => S.fresh[e.id] > Date.now() - 7 * DAY,
  here: (e) => e.enabled && worksOn(S.sight?.warnings.get(e.id) || [], siteHere(), S.sight?.everywhere),
};
export const answerTo = (kind) => S.exts.filter(ANSWERS[kind]).sort((a, b) => b.enabled - a.enabled || headOf(a.name).localeCompare(headOf(b.name), L.code));
// What each of them can see, in Chrome's words. To recognise “every site” in any language, ask Chrome what
// it says of an extension that wants them all.
export async function lookAround() {
  const every = { manifest_version: 3, name: 'x', version: '1', host_permissions: ['<all_urls>'] };
  const [[everywhere], ...lists] = await Promise.all([
    chrome.management.getPermissionWarningsByManifest(JSON.stringify(every)).catch(() => []),
    ...S.exts.map((e) => chrome.management.getPermissionWarningsById(e.id).catch(() => [])),
  ]);
  set({ sight: { everywhere, warnings: new Map(S.exts.map((e, i) => [e.id, lists[i]])) } });
}
export const readsAll = (e) => everywhere(e) || Boolean(S.sight?.warnings.get(e?.id)?.includes(S.sight.everywhere));

export async function execute(cmd) {
  if (cmd.undo) return undoLast();
  if (cmd.ask === 'history') return openHistory();
  if (cmd.hunt) return askHunt();
  if (cmd.weigh) return startWeighing();
  if (cmd.mode) return cmd.mode.act === 'save' ? addMode(cmd.mode.name) : switchMode(cmd.mode.act === 'enter' ? cmd.mode.id : null, cmd.mode.minutes);
  const steps = prepare(cmd);
  const rules = steps.filter((s) => s.place);
  const others = steps.filter((s) => !s.place);
  if (others.length || !rules.length) await run(others, cmd.unknown);
  if (rules.length) await pin(rules.map((s) => ({ site: s.place, keys: keysOf(s), only: s.only && s.on, once: !s.lasting, names: whoIn(s) })));
  return null;
}

const order = (verb, extra) => prepare({ clauses: [{ verb, all: false, targets: [], except: [], unknown: [], minutes: 0, delay: 0, restore: false, ...extra }] });
const asTargets = (ids) => ids.filter((id) => S.byId.has(id)).map((id) => ({ type: 'ext', id, label: S.byId.get(id).name }));

export const flipExtension = (e) => run(order(e.enabled ? 'off' : 'on', { targets: asTargets([e.id]) }));
// Following a tip from Offtopus: it says nothing about the open site.
export const turnOff = (ids) => run(order('off', { targets: asTargets(ids) }), [], false);

// What the switch of a group is about to do. When only protected extensions are still on, there is
// nothing left to turn off: it turns the others back on.
export function turnsOff(g) {
  const exts = g.items.map((id) => S.byId.get(id)).filter(Boolean);
  return exts.some((e) => e.enabled && !S.locked.has(e.id) && e.mayDisable) || exts.every((e) => e.enabled);
}
export function flipGroup(g) {
  const off = turnsOff(g);
  return run(order(off ? 'off' : 'on', { targets: [{ type: 'group', id: g.id, label: g.name }], restore: !off }));
}

// “Turn everything off” becomes “Turn everything back on” as long as nothing was turned on since.
export function everythingOff() {
  const cut = (S.memory['*'] || []).filter((id) => S.byId.has(id));
  return cut.length > 0 && cut.every((id) => !S.byId.get(id).enabled);
}
// The button does what it says, to all that is on by then: a change may still be under way.
export async function flipAll() {
  const back = everythingOff();
  const before = changing;
  await before?.catch(() => {});
  const steps = order(back ? 'on' : 'off', { all: true, restore: back });
  // Pressed twice: the second time, there is nothing left to do, nor to say.
  if (!before || steps[0].ids.length) await run(steps);
}

// Weighing

// A VPN that goes off for a second is a lost connection: only weigh VPNs on request. And never weigh an
// extension that keeps tabs asleep.
export const weighable = () => S.exts.filter((e) => e.enabled && e.mayDisable && !S.locked.has(e.id) && !keepsTabs(e) && groupOf(e.id)?.id !== 'vpn')
  .sort((a, b) => everywhere(b) - everywhere(a));

export async function startWeighing(ids = weighable().map((e) => e.id)) {
  if (!ids.length || S.weighing) return;
  const tabId = onSite() ? S.tab.id : null;
  const host = tabId ? new URL(S.tab.url).hostname.replace(/^www\./, '') : null;
  set({ weighing: { percent: 0, now: [] }, menu: null, toast: null });
  await tell('weigh', { ids, tabId, host });
}
export const stopWeighing = () => tell('stop');

// Groups

export async function saveGroups(groups) {
  set({ groups });
  await chrome.storage.local.set({ groups: bareNames('groups', groups), homes: placesOf(groups, S.homes) });
  if (Object.keys(S.sites).length) tell('sites');
  await backUp();
}
// One place earlier: for the keyboard, or for those who would rather not drag.
function sooner(list, id, shown) {
  const at = list.findIndex((x) => x.id === id);
  const to = list.slice(0, at).findLastIndex(shown);
  return to < 0 ? list : [...list.slice(0, to), list[at], ...list.slice(to, at), ...list.slice(at + 1)];
}
export const groupSooner = (id) => saveGroups(sooner(S.groups, id, (g) => g.items.length || g.mine));
export const editGroup = (id, patch) => saveGroups(S.groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));

export function addGroup(items = []) {
  const used = S.groups.filter((g) => g.items.length).map((g) => g.color);
  const count = (c) => used.filter((u) => u === c).length;
  const color = [...COLORS].sort((a, b) => count(a) - count(b))[0];
  const group = { id: `g${Date.now().toString(36)}`, name: L.tile.add, color, glyph: 'star', items, mine: true };
  saveGroups([...S.groups.map((g) => ({ ...g, items: g.items.filter((id) => !items.includes(id)) })), group]);
  set({ renaming: group.id });
}

export function removeGroup(id) {
  const before = S.groups;
  const gone = before.find((g) => g.id === id);
  saveGroups(before.filter((g) => g.id !== id).map((g) => (g.id === 'other' ? { ...g, items: [...g.items, ...gone.items] } : g)));
  toast(L.tile.removed(gone.name, gone.items.length > 0), [takeBack(() => saveGroups(before))]);
}

export const moveTo = (extId, groupId) => saveGroups(S.groups.map((g) => {
  const items = g.items.filter((id) => id !== extId);
  return { ...g, items: g.id === groupId ? [...items, extId] : items };
}));

export async function resetGroups() {
  const before = S.groups;
  await saveGroups(arrange(null, S.exts, {}, await cluesHere()));
  toast(L.tile.sorted, [takeBack(() => saveGroups(before))]);
}

// A shorter name, or one that is easier to say. Empty: back to the real one.
export async function rename(id, name) {
  const { real, name: now } = S.byId.get(id);
  await update('nicks', (n) => { if (name && name !== (real || now)) n[id] = name.slice(0, 40); else delete n[id]; return n; });
  await refresh();
  await backUp();
}

export async function protect(id) {
  const locked = await update('locked', (l) => { const next = l || {}; next[id] = !next[id]; return next; });
  set({ locked: new Set(lockedIn(locked)) });
  await backUp();
}

// The ones to keep at hand
export async function star(id) {
  set({ stars: await update('stars', (list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])) });
  await backUp();
}

// Modes

export const modeChanged = () => changed(S.mode, S);

// empty id: back to the usual state.
export async function switchMode(id, minutes = 0) {
  set({ menu: null });
  gesture = null;
  const before = await freeMemory();
  const done = await tell('mode', { id, until: minutes ? Date.now() + minutes * 60000 : 0 });
  if (done.busy) { toast(L.mode.busy); return; }
  await refresh();
  const actions = [];
  if (done.on + done.off && onSite()) { if (S.settings.autoReload) chrome.tabs.reload(S.tab.id); else actions.push(reloadPage()); }
  if (done.name || done.left) actions.push({ label: L.undo, run: undoLast });
  const text = done.name ? L.mode.entered(done.name, done.on, done.off) : done.left ? L.mode.left(done.left) : L.report.nothing;
  toast(say(text, tabsText(done)), actions);
  if (done.off) countRelief(before, text, tabsText(done), actions);
}
export const flipMode = (m) => switchMode(S.mode?.id === m.id ? null : m.id);

async function saveModes(list, mode = S.mode) {
  const modes = bareNames('modes', list);
  await chrome.storage.local.set({ modes, mode });
  set({ modes, mode });
  await tell('modes');
  await refresh();
  await backUp();
}
const editMode = (id, patch, mode) => saveModes(allModes().map((m) => (m.id === id ? { ...m, ...patch } : m)), mode);

// A new mode remembers what is on now, and you are already in it. Say so: the button does not show it.
export async function addMode(name = '') {
  const now = stateOf(S.exts, S.held);
  const id = `m${Date.now().toString(36)}`;
  await saveModes([...allModes(), { id, name: name || L.mode.fresh, glyph: glyphFor(normalize(name)), ...now }], { id, before: S.mode?.before || now, want: now, until: 0 });
  if (name) { toast(L.mode.created(name)); return; }
  set({ renaming: id });
  toast(L.mode.remembers(now.on.length), [], 12000);
}
export async function renameMode(m, name) {
  await editMode(m.id, { name, glyph: m.auto ? m.glyph : glyphFor(normalize(name)) });
  if (m.name === L.mode.fresh) toast(L.mode.created(name));
}
export const setHours = (id, hours) => editMode(id, { hours });
// A single mode can be the one Chrome starts in.
export const setBoot = (id, boot) => saveModes(allModes().map((m) => ({ ...m, boot: m.id === id && boot ? true : undefined })));
export const orderModes = (modes) => saveModes(modes);
export const modeSooner = (id) => saveModes(sooner(allModes(), id, (m) => useful(m, S.groups)));

// The current mode remembers what changed since you entered it.
export async function keepChanges() {
  const now = stateOf(S.exts, S.held);
  const { id, name } = allModes().find((m) => m.id === S.mode.id);
  const before = [allModes(), S.mode];
  await editMode(id, { ...now, auto: false }, { ...S.mode, want: now });
  toast(L.mode.kept(name), [takeBack(() => saveModes(...before))]);
}

export async function removeMode(id) {
  const before = [allModes(), S.mode];
  const { name } = allModes().find((m) => m.id === id);
  await saveModes(allModes().filter((m) => m.id !== id), S.mode?.id === id ? null : S.mode);
  toast(L.mode.removed(name), [takeBack(() => saveModes(...before))]);
}

// What a mode contains, to explain it in its menu.
export function describeMode(m) {
  if (!m.auto) return L.mode.holds(...[m.on, m.off].map((ids) => ids.filter((id) => S.byId.has(id)).length));
  const off = S.groups.filter((g) => READY[m.id].off?.includes(g.id) && g.items.length).map((g) => g.name);
  return m.id === 'eco' ? L.mode.presets.eco : L.mode.presets[m.id](off.join(L.between));
}

// The clear-out: nothing changes before the end, and it can be left at any time.

export const clearCount = () => worthAsking(S).length;
export async function openClear() {
  const ids = worthAsking(S);
  if (S.advice?.kind === 'clear') set({ advice: null });
  if (!ids.length) { forgetAnswers(); toast(L.clear.nothing); return; }
  if (!S.sight) await lookAround();
  set({ view: 'clear', clear: resume(ids, S.halfway || {}), query: '', menu: null, toast: null });
}
export function answerClear(choice) {
  const { ids, at, answers, busy } = S.clear;
  if (busy) return;
  const next = { ids, at: Math.min(at + 1, ids.length - 1), answers: { ...answers, [ids[at]]: choice } };
  chrome.storage.session.set({ clear: { answers: next.answers } });
  set({ clear: next, halfway: next.answers });
  if (at + 1 === ids.length) finishClear();
}
export const backClear = () => set({ clear: { ...S.clear, at: Math.max(0, S.clear.at - 1) } });
export function leaveClear() {
  set({ view: 'home', clear: null });
  if (S.halfway) toast(L.clear.paused, [{ label: L.clear.resume, run: openClear }]);
}
function forgetAnswers() {
  chrome.storage.session.remove('clear');
  S.halfway = null;
}
export function dropClear() {
  forgetAnswers();
  return dismiss('clear', 36500);
}
// Turned off or uninstalled from elsewhere in the meantime: no question about it any more.
function trimClear() {
  const { ids, answers, busy } = S.clear;
  const left = ids.filter((id) => S.byId.get(id)?.enabled);
  if (busy || left.length === ids.length) return;
  if (left.length) set({ clear: resume(left, answers) }); else { forgetAnswers(); leaveClear(); }
}

export async function finishClear() {
  if (S.clear.busy) return;
  const { ids, answers } = S.clear;
  set({ clear: { ...S.clear, busy: true } });
  const done = await tell('clear', { ids, answers });
  if (done.busy) { set({ clear: { ids, answers, at: S.clear.at } }); toast(L.mode.busy); return; }
  S.halfway = null;
  await refresh();
  set({ clear: { done } });
  await backUp();
}
export function closeClear() {
  chrome.storage.session.remove('clear');
  set({ view: 'home', clear: null });
}
export async function reviveClear() {
  closeClear();
  await undoLast();
  await backUp();
}
// Ctrl+Z: the previous question, or everything back once it is over.
export function undoClear() {
  const { done } = S.clear;
  if (!done) backClear(); else if (done.before !== done.after) reviveClear();
}
// Chrome's window can close the popup: write down where we were, to come back to the list.
export async function uninstallAfter(id) {
  await chrome.storage.session.set({ clear: { done: S.clear.done, at: Date.now() } });
  await uninstall(id);
}

// Installed lately: do you need it all the time?
export const forgetNewcomer = async (id) => set({ advice: null, newcomers: await update('newcomers', (all) => { delete all[id]; return all; }) });

// The hint about dragging, shown a few times and never again once you have done it.
export const TIPS = 3;
export const sawTip = (n = S.tips + 1) => { S.tips = n; chrome.storage.local.set({ tips: n }); };

// Hunt: which extension breaks this page?

export const askHunt = () => { set({ hunt: { stage: 'intro' }, view: 'home', query: '', menu: null, toast: null }); };
export async function startHunt(ids) {
  const done = await tell('hunt', { tabId: S.hunt?.tabId || S.tab.id, host: S.hunt?.host || siteHere(), ids });
  if (done.started) { if (IS_POPUP) window.close(); return; }
  set({ hunt: null });
  toast(done.busy ? L.mode.busy : L.hunt.nobody);
}
export const answerHunt = (works) => tell('hunt-answer', { works });
export async function stopHunt() {
  await tell('hunt-stop');
  set({ hunt: null });
  await refresh();
  toast(L.hunt.stopped);
}
// choice: 'site' (never here), 'off' (off everywhere) or 'back' (back on).
export async function closeHunt(choice) {
  const { found, host } = S.hunt;
  await tell('hunt-end', { keepOff: choice === 'off' });
  set({ hunt: null });
  await refresh();
  if (choice === 'site') await pin([{ site: host, keys: found.map((id) => `-e:${id}`), names: L.listOf(found.map((id) => headOf(S.byId.get(id).name))) }]);
}

// Timer: like the light in a stairwell, the extension turns itself off.
export async function setMinuterie(ids, minutes) {
  const minuteries = await update('minuteries', (m) => { ids.forEach((id) => { if (minutes) m[id] = minutes; else delete m[id]; }); return m; });
  const timers = await update('timers', (t) => {
    for (const id of ids) {
      if (!minutes) { if (t[id] && !t[id].on) delete t[id]; } else if (S.byId.get(id)?.enabled) t[id] = { at: Date.now() + minutes * 60000, on: false };
    }
    return t;
  });
  await armTimers(timers);
  set({ minuteries, timers });
  await backUp();
}

// Hours: key is 'g:group' or 'e:id'. The service worker applies them right away.
export async function setHoursOf(key, hours) {
  await update('slots', (all) => { delete all[key]; return all; });
  set({ hours: await update('hours', (all) => { if (hours) all[key] = hours; else delete all[key]; return all; }) });
  await tell('modes');
  await refresh();
  await backUp();
}

export async function dismiss(key, days = 180) {
  const dismissed = await update('dismissed', (d) => { d[key] = Date.now() + days * DAY; return d; });
  set({ dismissed, advice: null });
}

// Put away for good. If it already was, it only closes again.
export async function foldBar() {
  const { bar } = S.settings;
  const known = barAway();
  set({ find: false, query: '' });
  if (known) return;
  await saveSettings({ bar: 'away' });
  toast(L.bar.away, [{ label: L.undo, run: () => { set({ toast: null }); saveSettings({ bar }); } }]);
}

export async function saveSettings(patch) {
  const settings = await update('settings', (s) => ({ ...s, ...patch }));
  set({ settings: { ...S.settings, ...settings } });
  await backUp();
}

// Features that need a permission from Chrome, asked for when you use them and not before.
const PERMISSION = { remind: 'webNavigation', sites: 'webNavigation', notify: 'notifications' };
export const allowed = (name) => Boolean(S.settings[name] && chrome[PERMISSION[name]]);
export async function allow(name, on) {
  if (!on) { await saveSettings({ [name]: false }); await release(); return; }
  if (await ask(PERMISSION[name], { setting: name })) await saveSettings({ [name]: true });
}

// A permission that nothing uses any more is given back.
async function release() {
  const unused = [!S.settings.remind && !Object.keys(S.sites).length && PERMISSION.sites, !S.settings.notify && PERMISSION.notify].filter(Boolean);
  await chrome.permissions.remove({ permissions: unused }).catch(() => {});
}

// Chrome's question closes the popup: first write down what to do with the answer, and the service
// worker will finish the job.
async function ask(permission, asking) {
  await chrome.storage.session.set({ asking });
  const yes = await chrome.permissions.request({ permissions: [permission] });
  await chrome.storage.session.remove('asking');
  return yes;
}

// Site rules

export const siteHere = () => (onSite() ? hostOf(S.tab.url) : null);
export const canWatchSites = () => Boolean(chrome.webNavigation);
// The rule of the open site for a group or an extension: 'on', 'off' or nothing.
export function ruleHere(key, place) {
  const here = canWatchSites() && siteHere();
  const found = here && Object.entries(S.sites).filter(([site]) => (place ? site === place : covers(S.tab.url, site))).flatMap(([, keys]) => keys).find((k) => bare(k) === bare(key));
  return found ? (found[0] === '-' ? 'off' : 'on') : null;
}
// The site, or the part of it, that this rule is about.
export const placeOf = (key) => (siteHere() && Object.keys(S.sites).filter((s) => covers(S.tab.url, s) && S.sites[s].some((k) => bare(k) === key)).sort((a, b) => b.length - a.length)[0]) || siteHere();

// rules: [{ site, keys, names, only, once, done }]
export async function pin(rules, agreed = false) {
  const asked = rules.map(({ only = false, once = false, ...r }) => ({ ...r, only, once, here: covers(S.tab?.url || '', r.site) }));
  if (!canWatchSites()) {
    // The first time, explain Chrome's question before asking it.
    if (!agreed) { set({ voice: { state: 'permit', go: () => pin(rules, true) }, view: 'home', query: '' }); return; }
    if (!(await ask(PERMISSION.sites, { rules: asked }))) { toast(L.site.refused); return; }
  }
  const wasOn = expand(asked.flatMap((r) => r.keys).filter((k) => k[0] !== '-'), S.groups).some((id) => S.byId.get(id)?.enabled);
  const results = await Promise.all(asked.map((r) => tell('pin', r)));
  await refresh();
  const actions = [];
  const [one] = asked;
  if (results.some((r) => r.ids.length) && onSite()) { if (S.settings.autoReload) chrome.tabs.reload(S.tab.id); else actions.push(reloadPage()); }
  if (asked.length === 1 && one.once) actions.push({ label: L.site.here, run: () => pin([{ ...rules[0], once: false }]) });
  else if (asked.length === 1 && !one.only && wasOn && one.here) actions.push({ label: L.site.elsewhere, run: () => pin([{ ...rules[0], only: true }]) });
  toast(ruled(asked, results.flatMap((r) => r.neededBy)), actions);
}

export async function unpin({ site, keys, names }) {
  await tell('unpin', { site, keys });
  await refresh();
  await release();
  toast(L.site.dropped(names, site));
}
export function setRule(key, names, wanted, { site = placeOf(key), ...extra } = {}) {
  return wanted ? pin([{ site, keys: [wanted === 'off' ? `-${key}` : key], names, ...extra }]) : unpin({ site, keys: [key], names });
}

// Copy in a file

export async function saveCopy() {
  const link = document.createElement('a');
  const exts = S.exts.filter((e) => e.installType === 'normal').map((e) => ({ id: e.id, name: headOf(e.real || e.name) }));
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ ...await snapshot(), exts }, null, 1)], { type: 'application/json' }));
  link.download = 'offtopus-groups.json';
  link.click();
  toast(L.settings.copySaved);
}
export async function openCopy(file) {
  let good = false;
  let copy;
  try { copy = JSON.parse(await file.text()); good = await restore(copy); } catch { /* unreadable file */ }
  if (good) { await refresh(); await saveGroups(S.groups); tell('modes'); }
  // On a new computer: the ones that are still missing.
  const exts = good && Array.isArray(copy.exts) ? copy.exts.filter((e) => /^[a-p]{32}$/.test(e?.id) && typeof e.name === 'string') : [];
  if (exts.some((e) => !S.byId.has(e.id))) set({ view: 'home', query: '', list: exts.map(({ id, name }) => ({ id, name: name.slice(0, 75) })) });
  toast(good ? L.settings.copyBack : L.settings.copyBad);
}

// The setup of an earlier day, with a way back to today's.
export async function openEarlier(at) {
  const [now, copy] = [await snapshot(), JSON.parse(S.copies.find((c) => c.at === at).text)];
  const put = async (c) => { await restore(c); await refresh(); await saveGroups(S.groups); tell('modes'); };
  await put(copy);
  toast(L.settings.copyBack, [takeBack(() => put(now))]);
}

// Saved as you type: closing the popup is enough.
export const writeNote = async (id, text) => set({ notes: await update('notes', (all) => { if (text.trim()) all[id] = text.slice(0, 200); else delete all[id]; return all; }) });
export const syncNotes = () => backUp();

// A list of extensions someone sent you, pasted in the search field: which ones are missing here?
export function openList(text) {
  const list = readList(text);
  if (list.length) set({ list, query: '', view: 'home', open: null, menu: null, toast: null });
  return list.length > 0;
}
export const openStore = (id, quietly = false) => chrome.tabs.create({ url: `https://chromewebstore.google.com/detail/${id}`, active: !quietly });

// The list, with everything needed to install it all again: for a colleague, another computer, a forum.
export async function copyList() {
  const link = (e) => (e.installType === 'normal' ? `https://chromewebstore.google.com/detail/${e.id}` : e.homepageUrl || '');
  const lines = S.groups.filter((g) => g.items.length).flatMap((g) => ['', g.name, ...g.items.map((id) => S.byId.get(id)).map((e) => `- ${headOf(e.real || e.name)} ${link(e)}`.trim())]);
  await navigator.clipboard.writeText([L.settings.listTitle, ...lines].join('\n'));
  toast(L.settings.listed(S.exts.length));
}

// Pages that open in a new tab

const open = (url) => chrome.tabs.create({ url });
const PROJECT = 'https://github.com/iskanderjaiem/offtopus';
export const openSource = () => open(PROJECT);
export const openIssue = () => open(`${PROJECT}/issues/new?template=bug.md`);
export const openChromeList = () => open('chrome://extensions');
export const openDetails = (id) => open(`chrome://extensions/?id=${id}`);
export const openOptions = (e) => open(e.optionsUrl);
export const openShortcuts = () => open('chrome://extensions/shortcuts');
export const openMicSettings = () => open(`chrome://settings/content/siteDetails?site=${encodeURIComponent(`chrome-extension://${chrome.runtime.id}/`)}`);
export const openReviews = () => open(`https://chromewebstore.google.com/detail/${chrome.runtime.id}/reviews`);
export const openFull = (at) => { open(`app.html${typeof at === 'string' ? at : ''}`); if (IS_POPUP) window.close(); };
export async function uninstall(id, sure = false) {
  if (!sure && keepsTabs(S.byId.get(id)) && await tabsOfOthers()) { toast(L.tabs.leaving, [{ label: L.tabs.leaveAnyway, run: () => uninstall(id, true) }]); return; }
  try { await chrome.management.uninstall(id, { showConfirmDialog: true }); await refresh(); } catch { /* refused in Chrome's window */ }
}
