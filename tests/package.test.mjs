// What the README and the privacy policy promise, and what the Chrome Web Store requires.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const manifest = JSON.parse(read('manifest.json'));
let n = 0;
let failed = 0;
const ok = (good, what) => {
  n++;
  if (!good) {
    failed++;
    console.log('FAILED', what);
  }
};

ok(/^\d+\.\d+\.\d+$/.test(manifest.version), 'the version is written x.y.z');
ok(read('CHANGELOG.md').includes(`\n## ${manifest.version} `), `CHANGELOG.md has notes for ${manifest.version}`);

// A new permission must be a decision, never an accident.
const same = (a, b) => [...a].sort().join() === [...b].sort().join();
ok(
  same(manifest.permissions, ['management', 'storage', 'alarms', 'activeTab', 'scripting', 'sessions', 'system.memory', 'contextMenus']),
  'required permissions',
);
ok(same(manifest.optional_permissions, ['webNavigation', 'notifications']), 'optional permissions');
ok(!manifest.host_permissions && !manifest.optional_host_permissions && !manifest.content_scripts, 'no access to every site');
ok(manifest.content_security_policy.extension_pages.includes("connect-src 'none'"), 'no connection to any server');

const texts = (lang) => JSON.parse(read(`_locales/${lang}/messages.json`));
for (const lang of readdirSync(new URL('_locales/', root))) {
  ok(same(Object.keys(texts(lang)), Object.keys(texts('en'))), `the same texts in ${lang} as in English`);
  ok(texts(lang).name.message.length <= 75, `name in ${lang}: 75 characters at most`);
  ok(texts(lang).description.message.length <= 132, `description in ${lang}: 132 characters at most`);
}

const { repository } = JSON.parse(read('package.json'));
ok(read('js/state.js').includes(`'${repository.replace('github:', 'https://github.com/')}'`), 'the settings link to this project');

for (const path of [...Object.values(manifest.icons), manifest.action.default_popup, manifest.background.service_worker, 'LICENSE']) {
  ok(existsSync(new URL(path, root)), `${path} exists`);
}

// The popup and the full page are the same page, except for the class that tells them apart.
ok(read('popup.html') === read('app.html').replace('<html lang="en">', '<html lang="en" class="popup">'), 'popup.html and app.html only differ by one class');

console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
