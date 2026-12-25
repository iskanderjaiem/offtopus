import { everywhere, gained, noteOf, rightsOf, waiting } from '../js/rights.js';
let ok = 0,
  failed = 0;
const is = (what, a, b) => {
  const good = JSON.stringify(a) === JSON.stringify(b);
  good ? ok++ : (failed++, console.log('FAILED', what, JSON.stringify(a), 'expected', JSON.stringify(b)));
};
const e = (version, permissions, more = {}) => ({
  id: 'a',
  version,
  permissions,
  hostPermissions: ['<all_urls>'],
  enabled: true,
  mayDisable: true,
  ...more,
});
is('note', noteOf(e('1', ['storage', 'cookies', 'webRequest', 'webRequestBlocking'])), ['1', 'cookies', 'watch']);
is('unknown extension', gained(undefined, e('1', ['cookies'])), []);
is('update with nothing new', gained(['1', 'cookies'], e('2', ['cookies'])), []);
is('cookies added', gained(['1'], e('2', ['storage', 'cookies'])), ['cookies']);
is('QuickLens', gained(noteOf(e('5.7', ['storage'])), e('5.8', ['storage', 'declarativeNetRequestWithHostAccess', 'webRequest'])), [
  'alter',
  'watch',
]);
is('same version: granted by you', gained(['1'], e('1', ['cookies'])), []);
is('permission removed', gained(['1', 'cookies'], e('2', [])), []);
is('ad blocker', gained(['1'], e('2', ['declarativeNetRequest', 'cookies']), 'adblock'), ['cookies']);
is('vpn', gained(['1'], e('2', ['proxy', 'webRequest', 'browsingData']), 'vpn'), ['erase']);
is(
  'harmless',
  gained(['1'], e('2', ['storage', 'alarms', 'tabs', 'contextMenus', 'offscreen', 'scripting', 'sidePanel', 'webNavigation', 'identity'])),
  [],
);
is('internal change', gained(['1', 'watch'], e('2', ['webRequestAuthProvider'])), []);
is('no permissions', rightsOf({}), []);
is('missing', rightsOf(undefined), []);
is('missing, everywhere', everywhere(undefined), false);
is(
  'everywhere',
  ['<all_urls>', '*://*/*', 'https://*/*', 'http://*/x'].map((h) => everywhere({ hostPermissions: [h] })),
  [true, true, true, true],
);
is(
  'not everywhere',
  ['https://a.fr/*', '*://*.a.fr/*', 'file:///*'].map((h) => everywhere({ hostPermissions: [h] })),
  [false, false, false],
);
is(
  'waiting',
  [
    waiting({ enabled: false, disabledReason: 'permissions_increase' }),
    waiting({ enabled: false, disabledReason: 'unknown' }),
    waiting({ enabled: true }),
  ],
  [true, false, false],
);
console.log(`${ok} of ${ok + failed} correct`);
process.exit(failed ? 1 : 0);
