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
// for a while, so as not to count in the middle of things.
export function readFrames(calm) {
  return new Promise((done) => {
    const found = [];
    let timer;
    const finish = () => done(found.filter((ms) => ms >= 45));
    const later = () => { clearTimeout(timer); timer = setTimeout(finish, calm); };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.scripts.length) found.push(Math.round(e.renderStart ? e.renderStart - e.startTime : e.duration));
        later();
      }).observe({ type: 'long-animation-frame', buffered: true });
    } catch { /* old version of Chrome */ }
    later();
    setTimeout(finish, 6000);
  });
}

export async function framesOf(tabId, calm = 100) {
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId }, func: readFrames, args: [calm] });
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

export async function reloadAndRead(tabId) {
  await reload(tabId);
  await wait(100);
  return framesOf(tabId, 500); // many extensions start right after the page has loaded
}

// Finds the slow ones without testing each extension: turn off a whole group, and only dig, half by
// half, where the page gets faster. read(ids) reloads the page without these extensions and returns
// its total delay. We compare totals, not single long frames: Chrome sometimes runs two extensions in
// a row, and their frames become one.
// Returns the slow ones, and the delay of them all together: ten light extensions add up too.
export const SLOW_FROM = 50;

export async function findSlow(ids, read) {
  const slow = new Map();
  // Two readings, and a third one to settle it when they disagree.
  const sure = async (off) => {
    const seen = [await read(off), await read(off)];
    if (Math.abs(seen[0] - seen[1]) > Math.max(40, 0.15 * Math.max(...seen))) seen.push(await read(off));
    return median(seen);
  };
  let base = await sure([]); // the page with everything on, except those already found
  if (base < SLOW_FROM) return { slow, total: 0 };
  const all = base;
  let floor = Infinity; // the page without any extension
  for (let round = 0; round < 3; round++) {
    const known = [...slow.keys()];
    if (round) base = await sure(known);
    floor = Math.min(floor, await read(ids));
    if (base - floor < (round ? 90 : SLOW_FROM)) break; // only crumbs are left
    const saved = async (group) => {
      const now = await read([...known, ...group]);
      // Turning off never slows a page down: if the page is slower, the reference was too low.
      if (now > base + Math.max(40, 0.15 * base)) base = median([base, now, await read(known)]);
      return Math.max(0, base - now);
    };
    const dig = async (group, gain) => {
      if (gain < SLOW_FROM) return;
      if (group.length === 1) { slow.set(group[0], gain); return; }
      const half = group.slice(0, group.length >> 1);
      const here = Math.min(gain, await saved(half));
      await dig(half, here);
      await dig(group.slice(half.length), gain - here);
    };
    await dig(ids.filter((id) => !slow.has(id)), base - floor);
    // Before accusing: the page must be faster again, twice in a row, with only this one turned off.
    for (const id of slow.keys()) {
      if (known.includes(id)) continue;
      const enough = Math.max(SLOW_FROM * 0.8, slow.get(id) * 0.5, base * 0.08);
      const alone = [];
      while (alone.length < 2 && alone.every((ms) => ms >= enough)) alone.push(await saved([id]));
      if (alone.every((ms) => ms >= enough)) slow.set(id, Math.min(...alone)); else slow.delete(id);
    }
    if (round && slow.size === known.length) break; // nothing new, even after a second search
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
