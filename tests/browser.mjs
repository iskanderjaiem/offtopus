// Opens Offtopus in a real Chrome, with a throwaway profile, and uses it like a person would.
// npm run test:browser              tests this folder
// npm run test:browser -- <folder>  tests another one, such as the unzipped package
// Set CHROME_PATH if Chrome is not found.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = resolve(process.argv[2] || fileURLToPath(new URL('..', import.meta.url)));
const { version } = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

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
  writeFileSync(join(sample, 'manifest.json'), JSON.stringify({ manifest_version: 3, name, description, version: '1.0' }));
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
const limit = setTimeout(() => stop('no answer after a minute'), 60000);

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
  return { run, until, click: (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`) };
}

const enabled = (ids) => `(await Promise.all(${JSON.stringify(ids)}.map((id) => chrome.management.get(id)))).map((e) => e.enabled).join()`;
const GEAR = 'footer button:last-child';

async function test() {
  const ids = [];
  for (const sample of samples) ids.push((await send('Extensions.loadUnpacked', { path: sample })).id);
  const { id } = await send('Extensions.loadUnpacked', { path: folder });
  const ads = ids.slice(0, 2);

  for (const [name, address] of Object.entries({ popup: 'app.html?popup', 'full page': 'app.html' })) {
    const page = await openPage(`chrome-extension://${id}/${address}`);
    ok(await page.until(`document.querySelectorAll('.group').length > 0`), `${name}: the groups show`);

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

    // Everything goes off, except what is protected
    await page.click('footer button');
    ok(await page.until(`${enabled(ids)} === 'false,false,false,true'`), `${name}: a protected extension stays on`);
    await page.click('footer button');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: everything comes back on`);

    // Settings, in both languages
    await page.click(GEAR);
    ok(await page.until(`document.querySelector('.settings')`), `${name}: the settings open`);
    ok(
      await page.run(`document.querySelector('.about h2').textContent === 'Offtopus ${version}'`),
      `${name}: the settings show the version`,
    );
    for (const [lang, title] of Object.entries({ fr: 'Réglages', en: 'Settings' })) {
      await page.run(
        `(() => { const list = document.querySelector('.settings select[aria-label="Language"], .settings select[aria-label="Langue"]'); list.value = '${lang}'; list.dispatchEvent(new Event('change', { bubbles: true })); })()`,
      );
      ok(
        await page.until(
          `document.querySelector('.settings h1').textContent === '${title}' && document.documentElement.lang === '${lang}'`,
        ),
        `${name}: the interface switches to ${lang}`,
      );
    }

    // The links, without leaving the page
    await page.run(
      `(() => { window.opened = []; chrome.tabs.create = ({ url }) => { window.opened.push(url); }; document.querySelectorAll('.about button').forEach((b) => b.click()); })()`,
    );
    const project = 'https://github.com/iskanderjaiem/offtopus';
    ok(
      (await page.run('window.opened.join()')) === `${project}/issues/new?template=bug.md,${project}`,
      `${name}: the links lead to the project`,
    );

    // The clear-out: nothing changes before the last answer, and everything can be put back
    await page.run(`[...document.querySelectorAll('.settings button')].find((b) => b.textContent === 'Declutter').click()`);
    ok(await page.until(`document.querySelectorAll('.answers > button').length === 3`), `${name}: the clear-out asks a question`);
    ok(await page.run(`${enabled(ids)} === 'true,true,true,true'`), `${name}: nothing changes before an answer`);
    await page.click('.answers > button:nth-of-type(3)');
    ok(await page.until(`document.querySelector('.ending') && ${enabled(ids)} === 'true,true,false,true'`), `${name}: only what you do not need goes off`);
    await page.click('.ending .pale');
    ok(await page.until(`${enabled(ids)} === 'true,true,true,true'`), `${name}: one button puts everything back`);

    const answer = `Promise.race([chrome.runtime.sendMessage({ type: 'modes' }), new Promise((done) => setTimeout(done, 5000, 'nothing'))])`;
    ok((await page.run(answer).catch(() => 'nothing')) !== 'nothing', `${name}: the service worker answers`);
  }
  ok(!errors.length, `no error in the console\n${errors.join('\n')}`);
}

test()
  .then(() => {
    console.log(`${n - failed} of ${n} correct`);
    if (failed) process.exitCode = 1;
    stop();
  })
  .catch((error) => stop(error.message));
