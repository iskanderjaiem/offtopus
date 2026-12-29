// Weighs extensions: the memory they take, the delay they add to a page.
//
// Chrome keeps these figures to itself. So we compare with and without: turning an extension off gives
// its memory back to the computer, and the page reloads without it.

export const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)];

export async function freeMemory(reads = 1) {
  const values = [];
  for (let i = 0; i < reads; i++) {
    if (i) await wait(45);
    values.push((await chrome.system.memory.getInfo()).availableCapacity / 1048576);
  }
  return median(values);
}

// Two gaps: when it goes off and when it comes back. They disagree if the extension was already asleep.
export const agree = (d1, d2) => Math.abs(d1 - d2) <= Math.max(14, 0.25 * Math.max(d1, d2));
export const settle = (gaps) => {
  const sorted = [...gaps].sort((a, b) => a - b);
  const middle = sorted.length > 2 ? sorted.slice(1, -1) : sorted;
  return Math.max(0, Math.round(middle.reduce((a, b) => a + b, 0) / middle.length));
};

// Runs in the page. For each long frame of more than 50 ms, Chrome lists the scripts of the site, but
// not those of extensions: a long frame with no script is theirs. Wait until the page has been calm
// for a while, so as not to count in the middle of things. from: what came earlier is counted elsewhere.
export function readFrames(calm, from) {
  return new Promise((done) => {
    const found = [];
    let timer;
    const finish = () => done(found.filter((ms) => ms >= 45));
    const later = () => { clearTimeout(timer); timer = setTimeout(finish, calm); };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.scripts.length) found.push(Math.round((e.renderStart || e.startTime + e.duration) - Math.max(e.startTime, from)));
        later();
      }).observe({ type: 'long-animation-frame', buffered: true });
    } catch { /* old version of Chrome */ }
    later();
    setTimeout(finish, 6000);
  });
}

export async function framesOf(tabId, calm = 100, from = 0) {
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId }, func: readFrames, args: [calm, from] });
  return result || [];
}

export const sum = (list) => list.reduce((a, b) => a + b, 0);

// Reloads a page and waits until it has finished, but not forever.
export async function reload(tabId, limit = 10000) {
  const loaded = new Promise((done) => {
    const watch = (id, change) => { if (id === tabId && change.status === 'complete') { chrome.tabs.onUpdated.removeListener(watch); done(); } };
    chrome.tabs.onUpdated.addListener(watch);
    setTimeout(() => { chrome.tabs.onUpdated.removeListener(watch); done(); }, limit);
  });
  await chrome.tabs.reload(tabId);
  await loaded;
}

// Chrome does not count long frames yet when a page has just been born, which is when ad blockers and
// dark modes do their work. So we knock at its door: it can only answer once they are done.
const answer = () => ({ born: performance.timeOrigin, begun: performance.timing.domLoading - performance.timeOrigin, at: performance.now() });
const knock = (tabId) => chrome.scripting.executeScript({ target: { tabId }, func: answer, injectImmediately: true }).then(([{ result }]) => result, () => null);

export async function reloadAndRead(tabId) {
  const old = await knock(tabId);
  let over = !old;
  let first = null;
  const loaded = reload(tabId).finally(() => { over = true; });
  while (!first && !over) {
    const now = await knock(tabId);
    if (now && now.born !== old.born) first = now; else await wait(5);
  }
  await loaded;
  await wait(100);
  const start = first ? Math.max(0, Math.round(first.at - first.begun)) : 0;
  return [start, ...await framesOf(tabId, 500, first?.at)]; // many extensions start right after the page has loaded
}

// Finds the slow ones without testing each extension: turn off a whole group, and only dig, half by
// half, where the page gets faster. read(ids) reloads the page without these extensions and returns
// its total delay. We compare totals, not single long frames: Chrome sometimes runs two extensions in
// a row, and their frames become one.
// Whatever else the computer is doing can only add time. So of several readings the lowest is the right
// one, a big saving can be trusted at once, and a small one deserves a second look.
// Returns the slow ones, and the delay of them all together: ten light extensions add up too.
export const SLOW_FROM = 50;

export async function findSlow(ids, read) {
  const slow = new Map();
  let base = Math.min(await read([]), await read([])); // the page with everything on, except those already found
  if (base < SLOW_FROM) return { slow, total: 0 };
  const all = base;
  let floor = Infinity; // the page without any extension
  for (let round = 0; round < 3; round++) {
    const known = [...slow.keys()];
    if (round) base = Math.min(await read(known), await read(known));
    floor = Math.min(floor, await read(ids));
    const crumbs = round ? Math.max(90, 0.2 * (all - floor)) : SLOW_FROM; // not worth another minute
    if (base - floor < crumbs) floor = Math.min(floor, await read(ids));
    if (base - floor < crumbs) break;
    const suspects = new Map(); // and what each one seems to cost
    const saved = async (group, hope) => {
      let now = await read([...known, ...group]);
      if (base - now < hope - 40) now = Math.min(now, await read([...known, ...group]));
      return Math.max(0, base - now);
    };
    const dig = async (group, gain) => {
      if (gain < SLOW_FROM) return;
      if (group.length === 1) { suspects.set(group[0], gain); return; }
      const half = group.slice(0, group.length >> 1);
      const here = Math.min(gain, await saved(half, gain));
      await dig(half, here);
      await dig(group.slice(half.length), gain - here);
    };
    await dig(ids.filter((id) => !slow.has(id)), base - floor);
    if (!suspects.size) break;
    // Before accusing: turned off alone, does it make the page faster? The page with everything on is
    // read again around it, since a computer does not stay the same for a whole minute.
    let on = await read(known);
    const off = new Map();
    for (const id of suspects.keys()) off.set(id, await read([...known, id]));
    on = Math.min(on, await read(known));
    for (const [id, hope] of suspects) if (on - off.get(id) < hope - 25) off.set(id, Math.min(off.get(id), await read([...known, id])));
    on = Math.min(on, await read(known));
    for (const id of suspects.keys()) if (on - off.get(id) >= Math.max(40, on * 0.08)) slow.set(id, on - off.get(id));
    if (slow.size === known.length) break; // nothing new
  }
  return { slow, total: Math.max(0, all - floor) };
}

// Weighs one extension. toggle(on) turns it on or off.
export async function weigh(toggle) {
  const gaps = [];
  for (const rest of [450, 1100]) {
    const before = await freeMemory(3);
    await toggle(false);
    await wait(260);
    const without = await freeMemory(3);
    gaps.push(without - before);
    await toggle(true);
    await wait(rest);
    gaps.push(without - await freeMemory(3));
    // Going off and coming back tell the same story: no need to start again.
    if (agree(gaps.at(-2), gaps.at(-1))) break;
  }
  return settle(gaps);
}
