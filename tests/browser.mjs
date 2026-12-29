// Opens Offtopus in a real Chrome, with a throwaway profile, and uses it like a person would.
// npm run test:browser              tests this folder
// npm run test:browser -- <folder>  tests another one, such as the unzipped package
// Set CHROME_PATH if Chrome is not found.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const folder = resolve(process.argv[2] || fileURLToPath(new URL('..', import.meta.url)));
const { version, action } = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const load = (file) => import(pathToFileURL(join(folder, file)));

let n = 0;
let failed = 0;
const ok = (good, what) => {
  n++;
  if (!good) {
    failed++;
    console.log('FAILED', what);
  }
};

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const known = {
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    win32: windows.map((root) => join(root, 'Google/Chrome/Application/chrome.exe')),
  }[process.platform];
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  const paths = known || (process.env.PATH || '').split(delimiter).flatMap((dir) => names.map((name) => join(dir, name)));
  return paths.find((path) => existsSync(path));
}

const path = findChrome();
if (!path || !existsSync(path)) {
  console.log('Chrome was not found. Set CHROME_PATH to its location.');
  process.exit(1);
}

// One black pixel, for an icon.
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR42mNgAAAAAgAB5Sfe/AAAAABJRU5ErkJggg==', 'base64');
// Made-up extensions to sort and to turn off. The last one is protected: it keeps tabs asleep.
const temp = mkdtempSync(join(tmpdir(), 'offtopus-'));
const others = {
  'Quiet Page': 'Ad blocker for a calmer web',
  'Second Curtain': 'Another ad blocker',
  'Coin Jar: Cash Back': 'Coupons and cash back',
  'Napping Tabs': 'Puts your idle tabs to sleep',
};
const samples = Object.entries(others).map(([name, description], i) => {
  const sample = join(temp, `extension-${i}`);
  mkdirSync(sample);
  writeFileSync(join(sample, 'dot.png'), DOT);
  writeFileSync(join(sample, 'manifest.json'), JSON.stringify({ manifest_version: 3, name, description, version: '1.0', icons: { 16: 'dot.png' } }));
  return sample;
});

// Recent versions of Chrome only accept an unpacked extension through this pipe.
const flags = [
  '--headless=new',
  '--remote-debugging-pipe',
  '--enable-unsafe-extension-debugging',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-component-update',
  '--disable-default-apps',
];
if (process.env.CI) flags.push('--no-sandbox');
const chrome = spawn(path, [...flags, `--user-data-dir=${join(temp, 'profile')}`, 'about:blank'], {
  stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
});

const answers = new Map();
const errors = [];
let calls = 0;
const send = (method, params = {}, sessionId) =>
  new Promise((done, fail) => {
    const id = ++calls;
    answers.set(id, { done, fail, method });
    chrome.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
let rest = '';
chrome.stdio[3].on('error', () => {});
chrome.stdio[4].setEncoding('utf8').on('data', (text) => {
  const messages = (rest + text).split('\0');
  rest = messages.pop();
  for (const message of messages.map((m) => JSON.parse(m))) {
    const { id, error, result, method, params } = message;
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(params.entry.text);
    if (!answers.has(id)) continue;
    const { done, fail, method: asked } = answers.get(id);
    answers.delete(id);
    if (error) fail(new Error(`${asked}: ${error.message}`));
    else done(result);
  }
});

let over = false;
const stop = (message) => {
  over = true;
  if (message) {
    console.log('FAILED', message);
    if (errors.length) console.log(errors.join('\n'));
    process.exitCode = 1;
  }
  send('Browser.close').catch(() => {});
  setTimeout(() => chrome.kill('SIGKILL'), 5000).unref();
};
chrome.on('error', (error) => stop(error.message));
chrome.on('exit', () => {
  clearTimeout(limit);
  if (!over) {
    console.log('FAILED Chrome closed before the end');
    process.exitCode = 1;
  }
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});
const limit = setTimeout(() => stop('no answer after two minutes'), 120000);

async function openPage(url) {
  const { targetId } = await send('Target.createTarget', { url });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId);
  await send('Log.enable', {}, sessionId);
  const run = async (code) => {
    const expression = `(async () => (${code}))()`;
    const { result, exceptionDetails } = await send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true, userGesture: true },
      sessionId,
    );
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  // Waits until the page answers yes, for ten seconds at most.
  const until = async (code) => {
    for (let i = 0; i < 100; i++) {
      if (await run(code).catch(() => false)) return true;
      await wait(100);
    }
    return false;
  };
  // A key held down: Chrome repeats it.
  const hold = async (key, code, times) => {
    const event = { key, code: key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
    const text = key === 'Enter' ? '\r' : '';
    for (let i = 0; i < times; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', text, autoRepeat: i > 0, ...event }, sessionId);
      await wait(60);
    }
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event }, sessionId);
  };
  const letter = async (key) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key }, sessionId);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key }, sessionId);
  };
  // A word being written with an input method, as in Japanese.
  const compose = (text) => send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length }, sessionId);
  // Closed, then opened again. first: what runs before the page itself.
  const reopen = async (first = '') => {
    await send('Page.enable', {}, sessionId);
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: first }, sessionId);
    await run('(() => { window.closed_ = true; setTimeout(() => location.reload()); })()');
    const back = await until(`!window.closed_ && document.querySelectorAll('.group').length > 0`);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier }, sessionId);
    return back;
  };
  const dark = (on) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: on ? 'dark' : 'light' }] }, sessionId);
  const height = (px) =>
    send('Emulation.setDeviceMetricsOverride', { width: 400, height: px, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);
  const click = (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  return { run, until, hold, letter, compose, reopen, dark, height, click };
}

const enabled = (ids) => `(await Promise.all(${JSON.stringify(ids)}.map((id) => chrome.management.get(id)))).map((e) => e.enabled).join()`;
const GEAR = 'footer button:last-child';
// The change is over: the page shows what Chrome says.
const settled = `(await (async () => { const { S } = await import('./js/state.js'); const now = new Map((await chrome.management.getAll()).map((e) => [e.id, e.enabled])); return S.exts.every((e) => e.enabled === now.get(e.id)); })())`;

async function test() {
  const ids = [];
  for (const sample of samples) ids.push((await send('Extensions.loadUnpacked', { path: sample })).id);
  const { id } = await send('Extensions.loadUnpacked', { path: folder });
  const ads = ids.slice(0, 2);

  for (const [name, address] of Object.entries({ popup: action.default_popup, 'full page': 'app.html' })) {
    const page = await openPage(`chrome-extension://${id}/${address}`);
    ok(await page.until(`document.querySelectorAll('.group').length > 0`), `${name}: the groups show`);
    // Opened in a tab, Chrome says what Vivaldi always says: no popup is open.
    ok(
      await page.run(`!chrome.extension.getViews({ type: 'popup' }).length && document.documentElement.classList.contains('popup') === ${name === 'popup'}`),
      `${name}: it knows what it is without asking the browser`,
    );

    // A group goes off, then comes back
    const adblock = '.group[data-id="adblock"] .head .switch';
    ok(
      await page.run(`Boolean(document.querySelector('${adblock}') && document.querySelector('.group[data-id="cashback"]'))`),
      `${name}: extensions are sorted`,
    );
    await page.click(adblock);
    ok(await page.until(`${enabled(ids)} === 'false,false,true,true'`), `${name}: one switch turns off the whole group, and only it`);
    ok(await page.until(`document.querySelector('.toast')`), `${name}: a message says what happened`);
    await page.click(adblock);
    ok(await page.until(`${enabled(ads)} === 'true,true'`), `${name}: the same switch turns it back on`);
    await page.until(settled);

    // Holding Enter down is still one press
    await page.run(
      `(() => { window.flips = 0; const count = ({ id }) => { window.flips += id === '${ads[0]}'; }; chrome.management.onDisabled.addListener(count); chrome.management.onEnabled.addListener(count); document.querySelector('${adblock}').focus(); })()`,
    );
    await page.hold('Enter', 13, 9);
    await page.until('window.flips');
    await wait(400);
    ok((await page.run('window.flips')) === 1, `${name}: holding Enter down flips a switch once`);
    await page.until(settled);

    // Everything goes off, except what is protected, even while a group is still coming back on
    await page.run(`(() => { document.querySelector('${adblock}').click(); document.querySelector('footer button').click(); })()`);
    const all = (label) => page.until(`document.querySelector('footer button').textContent === '${label}'`);
    await all('Turn all back on');
    ok(await page.until(`${enabled(ids)} === 'false,false,false,true'`), `${name}: a protected extension stays on, and nothing else`);
    await page.click('footer button');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: everything comes back on`);

    // Off again, one turned on by hand, off once more: none is forgotten
    await all('Turn all off');
    await wait(300);
    await page.click('footer button');
    await all('Turn all back on');
    await page.run(`chrome.management.setEnabled('${ids[2]}', true)`);
    await all('Turn all off');
    await wait(300);
    await page.click('footer button');
    await all('Turn all back on');
    await page.click('footer button');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: turned off twice, everything still comes back`);
    await all('Turn all off');

    // The history: what changed, and the way back
    await page.until(settled);
    await page.click(adblock);
    await page.until(`document.querySelector('.toast p')?.textContent === '2 extensions turned off'`);
    await page.run(`import('./js/state.js').then((s) => s.openHistory())`);
    ok(await page.until(`document.querySelectorAll('.past .row').length > 3`), `${name}: the history lists every change`);
    ok(await page.run(`document.querySelector('.past .name').textContent.startsWith('Turned off Ad blockers')`), `${name}: with the name of the group`);
    await page.click('.past .row button');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: one press goes back to before a change`);
    await page.click('footer button');

    // A favorite is one press away
    ok(await page.run(`!document.querySelector('.stars')`), `${name}: no favorite, nothing more on the screen`);
    await page.run(`import('./js/state.js').then((s) => s.star('${ids[2]}'))`);
    await page.until(`document.querySelector('.star')`);
    await page.click('.star');
    ok(await page.until(`${enabled(ids)} === 'true,true,false,true'`), `${name}: a favorite goes off in one press`);
    await page.click('.star');
    await page.until(`${enabled(ids)} === 'true,true,true,true'`);
    await page.run(`import('./js/state.js').then((s) => s.star('${ids[2]}'))`);

    // Set hours: outside of them, the group goes off right away
    const later = `(() => { const now = new Date(); const from = (now.getHours() * 60 + now.getMinutes() + 120) % 1440; return { days: 'all', from, to: (from + 60) % 1440 }; })()`;
    await page.run(`import('./js/state.js').then((s) => s.setHoursOf('g:cashback', ${later}))`);
    ok(await page.until(`${enabled(ids)} === 'true,true,false,true'`), `${name}: outside its hours, a group is off`);
    await page.run(`import('./js/state.js').then((s) => s.setHoursOf('g:cashback', null))`);
    await page.click('.group[data-id="cashback"] .head .switch');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: without hours, it does as you say`);

    // Questions, and a pasted list
    const type = (text) =>
      page.run(
        `(() => { const field = document.getElementById('q'); field.value = ${JSON.stringify(text)}; field.dispatchEvent(new InputEvent('input', { bubbles: true })); })()`,
      );
    await type('what is on?');
    // Google Chrome can bring an extension of its own: how many are on is asked, not assumed.
    const on = await page.run(`(await chrome.management.getAll()).filter((e) => e.type === 'extension' && e.enabled && e.id !== chrome.runtime.id).length`);
    ok(on >= ids.length, `${name}: the made-up extensions are on`);
    ok(await page.until(`document.querySelector('.preview')?.textContent === '${on} extensions on'`), `${name}: a question gets a list`);
    await page.run(`import('./js/state.js').then((s) => s.rename(${JSON.stringify(ids[0])}, '高速翻訳'))`);
    await type('翻訳');
    ok(await page.until(`document.querySelector('.results .row .name')?.textContent.includes('高速翻訳')`), `${name}: a name in any alphabet can be found`);
    await page.run(`import('./js/state.js').then((s) => s.rename(${JSON.stringify(ids[0])}, ''))`);
    await type('');
    await page.run(
      `(() => { const data = new DataTransfer(); data.setData('text', 'Bird Song https://chromewebstore.google.com/detail/bird-song/abcdefghijklmnopabcdefghijklmnop'); document.getElementById('q').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); })()`,
    );
    ok(await page.until(`document.querySelector('.shared .name')?.textContent === 'Bird Song'`), `${name}: a pasted list shows what is missing`);
    await page.click('.shared .quiet');

    // The microphone panel, in each of its states
    const hears = (voice) => page.run(`import('./js/state.js').then((s) => s.set({ voice: ${JSON.stringify(voice)} }))`);
    for (const voice of [{ state: 'asking' }, { state: 'listening', text: '' }, { state: 'miss', text: 'off with it', message: 'What?' }, { state: 'error', error: 'network' }]) {
      await hears(voice);
      ok(await page.until(`document.querySelector('.voice .said')?.textContent.length > 4`), `${name}: the microphone panel speaks when it is “${voice.state}”`);
      await hears(null);
      await page.until(`!document.querySelector('.voice')`);
    }

    // Settings, in every language
    await page.click(GEAR);
    ok(await page.until(`document.querySelector('.settings')`), `${name}: the settings open`);
    ok(
      await page.run(`document.querySelector('.about h2').textContent === 'Offtopus ${version}'`),
      `${name}: the settings show the version`,
    );
    const choose = (lang) =>
      page.run(
        `(() => { const list = document.querySelector('.settings select option[value="fr"]').parentNode; list.value = '${lang}'; list.dispatchEvent(new Event('change', { bubbles: true })); })()`,
      );
    const { LANGUAGES, RIGHT_TO_LEFT } = await load('js/lang/names.js');
    for (const lang of [...Object.keys(LANGUAGES).filter((code) => code !== 'en'), 'en']) {
      const text = (await load(`js/lang/${lang}.js`)).default;
      await choose(lang);
      ok(
        await page.until(
          `document.querySelector('.settings h1').textContent === ${JSON.stringify(text.settings.title)} && document.documentElement.lang === '${lang.replace('_', '-')}' && document.documentElement.dir === '${RIGHT_TO_LEFT.includes(lang) ? 'rtl' : 'ltr'}'`,
        ),
        `${name}: the interface switches to ${lang}`,
      );
      // The service worker does not load the languages: it gets the words it needs.
      ok(
        await page.until(`(await chrome.storage.local.get('words')).words?.texts['hunt.ask'] === ${lang === 'en' ? undefined : JSON.stringify(text.hunt.ask)}`),
        `${name}: the service worker has its words in ${lang}`,
      );
    }

    // Nothing can be written any more: say it, and show what is really saved
    await page.run(
      `(() => { window.save = chrome.storage.local.set; chrome.storage.local.set = () => Promise.reject(new Error('no room, says the test')); })()`,
    );
    await choose('fr');
    ok(
      await page.until(`document.querySelector('.toast') && document.documentElement.lang === 'en'`),
      `${name}: a change that cannot be saved is not silent`,
    );
    await page.run(`(() => { chrome.storage.local.set = window.save; })()`);
    errors.splice(0, errors.length, ...errors.filter((e) => !e.includes('says the test')));

    // The links, without leaving the page
    await page.run(
      `(() => { window.opened = []; chrome.tabs.create = ({ url }) => { window.opened.push(url); }; document.querySelectorAll('.about button').forEach((b) => b.click()); })()`,
    );
    const project = 'https://github.com/iskanderjaiem/offtopus';
    ok(
      (await page.run('window.opened.join()')) === `${project}/issues/new?template=bug.md,${project}`,
      `${name}: the links lead to the project`,
    );

    // With an input method (Japanese, Chinese, Korean), Enter picks a word: the name is not finished
    const show = (patch) => page.run(`import('./js/state.js').then((s) => s.set(${JSON.stringify(patch)}))`);
    const naming = `document.activeElement.className === 'rename'`;
    await show({ view: 'home', renaming: 'adblock' });
    await page.until(naming);
    await page.run(
      `(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })); })()`,
    );
    await wait(100);
    ok(await page.run(naming), `${name}: a name typed with an input method is not cut short`);
    await page.run(`(() => { document.activeElement.value = 'Quiet'; })()`);
    await show({});
    await wait(100);
    ok(await page.run(`document.activeElement.value === 'Quiet'`), `${name}: a redraw does not erase the name being typed`);
    await page.hold('Escape', 27, 1);

    // Whatever height the browser gives the popup, and even if it changes its mind, the groups and the
    // bottom bar are in sight, and going down to the memory moves nothing else.
    for (const px of name === 'popup' ? [600, 480, 400, 300, 180, 600] : []) {
      await page.height(px);
      const edge = (what, side) => `Math.round(document.querySelector('${what}').getBoundingClientRect().${side})`;
      await page.run(`(() => { document.querySelector('main').scrollTop = 0; })()`);
      ok(
        await page.until(`innerHeight === ${px} && ${edge('footer', 'bottom')} === ${px} && ${edge('.group', 'top')} < ${edge('footer', 'top')}`),
        `popup: the groups and the bottom bar fit in ${px} pixels`,
      );
      const button = `Boolean(document.querySelector('.go-below'))`;
      ok(
        await page.until(`${button} === (document.querySelector('main').scrollHeight > document.querySelector('main').clientHeight + 6)`),
        `popup: the button that goes down is there only if something is out of sight, in ${px} pixels`,
      );
      if (await page.run(button)) await page.click('.go-below');
      await wait(500);
      ok(await page.run(`scrollY === 0 && ${edge('footer', 'bottom')} === ${px}`), `popup: going down stays inside, in ${px} pixels`);
    }
    if (name === 'popup') await quietly(page, show);
    await show({ view: 'settings' });
    await page.until(`document.querySelector('.settings')`);

    // The clear-out: nothing changes before the last answer, and everything can be put back
    await page.run(`[...document.querySelectorAll('.settings button')].find((b) => b.textContent === 'Declutter').click()`);
    ok(await page.until(`document.querySelectorAll('.answers > button').length === 3`), `${name}: the clear-out asks a question`);
    ok(await page.run(`${enabled(ids)} === 'true,true,true,true'`), `${name}: nothing changes before an answer`);
    // Coin Jar is not needed any more. Whatever else Chrome brought is kept.
    const asked = `document.querySelector('.answers')?.parentNode.querySelector('h1')?.textContent`;
    for (let title = await page.run(asked); title; title = await page.run(asked)) {
      await page.click(`.answers > button:nth-of-type(${title.includes('Coin Jar') ? 3 : 1})`);
      await page.until(`(${asked}) !== ${JSON.stringify(title)}`);
    }
    ok(await page.until(`document.querySelector('.ending') && ${enabled(ids)} === 'true,true,false,true'`), `${name}: only what you do not need goes off`);
    await page.click('.ending .pale');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: one button puts everything back`);

    const answer = `Promise.race([chrome.runtime.sendMessage({ type: 'modes' }), new Promise((done) => setTimeout(done, 5000, 'nothing'))])`;
    ok((await page.run(answer).catch(() => 'nothing')) !== 'nothing', `${name}: the service worker answers`);
  }
  ok(!errors.length, `no error in the console\n${errors.join('\n')}`);
}

// The popup keeps to what is useful: the search bar can be put away, and the memory fits in one line.
async function quietly(page, show) {
  const away = `document.querySelector('.bar').offsetHeight === 0`;
  const ready = `document.querySelector('.bar').offsetHeight > 40 && document.activeElement.id === 'q'`;
  await page.reopen();
  ok(await page.until(`${away} && document.querySelector('.find') && document.activeElement.id === 'q'`), 'popup: with few extensions, the search bar starts put away');
  await page.hold('ArrowDown', 40, 1);
  ok(await page.run(`document.activeElement === document.querySelector('.modes .enter')`), 'popup: from there, the arrows start with the first button');
  await page.click('.find');
  ok(await page.until(ready), 'popup: the magnifier brings it back, ready to type');
  await page.click('.fold');
  ok(await page.until(`${away} && !document.querySelector('.toast')`), 'popup: the arrow puts it away again, without a word');
  await page.letter('c');
  ok(await page.until(`${ready} && document.getElementById('q').value === 'c'`), 'popup: the first letter brings it back too, and is not lost');
  await page.reopen();
  await page.until(away);
  await page.compose('か');
  await page.compose('かい');
  ok(await page.until(`${ready} && document.getElementById('q').value === 'かい'`), 'popup: so does the first letter of a Japanese word');
  await page.reopen();

  await show({ view: 'settings', query: '', find: false });
  await page.until(`document.querySelector('.settings')`);
  const choice = `document.querySelector('.settings .switch[aria-label="Search bar"]')`;
  const saved = (bar) => page.until(`(await chrome.storage.local.get('settings')).settings.bar === '${bar}'`);
  await page.run(`(() => { ${choice}.scrollIntoView({ block: 'center' }); ${choice}.focus(); })()`);
  await page.click('.settings .switch[aria-label="Search bar"]');
  await saved('shown');
  await page.click('.settings .switch[aria-label="Search bar"]');
  await saved('away');
  await wait(200);
  ok(await page.run(`document.querySelector('main').scrollTop > 100 && document.activeElement === ${choice}`), 'popup: its switch does not move the settings');
  await page.click('.settings .switch[aria-label="Search bar"]');
  await saved('shown');
  await page.reopen();
  ok(await page.until(ready), 'popup: kept in the settings, it is there on opening');
  await page.click('.fold');
  ok(await page.until(`${away} && document.querySelector('.toast')?.textContent.includes('brings it back')`), 'popup: put away for good, it says how to find it again');
  await page.click('.toast-actions button');
  ok(await page.until(ready), 'popup: one press takes that back');
  await page.click('.fold');
  await page.until(away);
  await page.reopen();
  ok(await page.until(away), 'popup: put away, it stays away');

  ok(await page.run(`document.querySelector('.group[data-id="cashback"] .only')?.textContent === 'Coin Jar'`), 'popup: a group of one says which one');
  const edge = `getComputedStyle(document.querySelector('.mini img')).filter`;
  await page.dark(true);
  ok(await page.until(`${edge}.includes('drop-shadow(rgb(255, 255, 255)')`), 'popup: in the dark, a black icon gets a light edge');
  await page.dark(false);
  ok(await page.until(`${edge}.includes('rgba(0, 0, 0, 0)')`), 'popup: and nothing in the light');

  // Eight groups: the map would be cut off
  ok(await page.run(`!document.querySelector('.heat.line')`), 'popup: with few groups, the memory takes its room');
  await page.run(
    `(async () => { const { groups } = await chrome.storage.local.get('groups'); window.before = groups; const now = groups.filter((g) => g.items.length); while (now.length < 8) now.push({ id: 'g' + now.length, name: 'Mine', color: 'bleu', glyph: 'star', items: [], mine: true }); await chrome.storage.local.set({ groups: [...now, ...groups.filter((g) => !g.items.length)] }); })()`,
  );
  ok(await page.until(`document.querySelector('.heat.line') && document.querySelector('.new-tile.alone')`), 'popup: with eight groups, one line is enough for the memory');
  await page.click('.heat.line');
  ok(await page.until(`document.querySelector('.heat.intro .bright')`), 'popup: which opens in place');
  await page.run(`chrome.storage.local.set({ groups: window.before })`);
  await page.until(`!document.querySelector('.new-tile.alone')`);

  // A list can be pasted without looking for the search field. What is typed or pasted stays within reach.
  const paste = (text) =>
    page.run(`(() => { const data = new DataTransfer(); data.setData('text', ${JSON.stringify(text)}); document.querySelector('main').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); })()`);
  await page.reopen();
  await paste('Bird Song https://chromewebstore.google.com/detail/bird-song/abcdefghijklmnopabcdefghijklmnop');
  ok(await page.until(`document.querySelector('.shared .name')?.textContent === 'Bird Song'`), 'popup: a list can be pasted anywhere');
  await page.click('.shared .quiet');
  await paste('coin');
  ok(await page.until(`${ready} && document.querySelector('.results .name')?.textContent.includes('Coin Jar')`), 'popup: a pasted word is looked for');
  for (let i = 0; i < 4; i++) await page.hold('Backspace', 8, 1);
  await wait(200);
  ok(await page.run(`${ready} && document.getElementById('q').value === ''`), 'popup: once erased, the search bar is still there');

  // The name of a new mode is not hidden by the magnifier
  await page.reopen();
  await page.click('.add-mode');
  await page.until(`document.querySelector('.modes .rename')`);
  await wait(200);
  ok(
    await page.run(`document.querySelector('.modes .rename').getBoundingClientRect().right <= document.querySelector('.find').getBoundingClientRect().left + 1`),
    'popup: the name of a new mode shows in full, beside the magnifier',
  );
  await page.hold('Escape', 27, 1);
  await page.run(`(async () => { const s = await import('./js/state.js'); await s.removeMode(s.allModes().at(-1).id); s.set({ toast: null }); })()`);

  // Behind the puzzle piece, it would be forgotten
  const hidden = `chrome.extension.getViews = () => [window]; chrome.action.getUserSettings = async () => ({ isOnToolbar: false });`;
  const card = `document.querySelector('.card h2')?.textContent === 'Keep Offtopus in sight'`;
  await page.reopen(`${hidden} Object.defineProperty(navigator, 'userAgent', { value: navigator.userAgent + ' Edg/127.0.0.0' });`);
  await wait(300);
  ok(!(await page.run(card)), 'popup: in Edge, which has no pin, it does not speak of one');
  await page.reopen(hidden);
  ok(await page.until(card), 'popup: not pinned, it says how to be');
  await page.click('.card .shut');
  await page.until(`(await chrome.storage.local.get('dismissed')).dismissed.pin`);
  await page.reopen(hidden);
  ok(!(await page.run(card)), 'popup: closed once, it does not ask again');
  await page.reopen();
}

test()
  .then(() => {
    console.log(`${n - failed} of ${n} correct`);
    if (failed) process.exitCode = 1;
    stop();
  })
  .catch((error) => stop(error.message));
