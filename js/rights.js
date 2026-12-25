// What an update adds to the permissions of an extension. Pure functions.
//
// Chrome asks for your agreement again for some permissions only. These ones go through without a word,
// especially when the extension already reads every page.
const QUIET = {
  cookies: 'cookies',
  webRequest: 'watch', webRequestBlocking: 'watch', webRequestAuthProvider: 'watch',
  declarativeNetRequest: 'alter', declarativeNetRequestWithHostAccess: 'alter',
  proxy: 'proxy', webAuthenticationProxy: 'passkeys', tabCapture: 'capture', browsingData: 'erase',
};
// Their job: an ad blocker filters pages, a VPN moves the connection.
const EXPECTED = { adblock: ['watch', 'alter'], vpn: ['watch', 'alter', 'proxy'] };

export const everywhere = (e) => (e?.hostPermissions || []).some((h) => /^(<all_urls>|(\*|https?):\/\/\*\/)/.test(h));
export const rightsOf = (e) => [...new Set((e?.permissions || []).map((p) => QUIET[p]).filter(Boolean))];

// What we remember about an extension: its version, then its permissions.
export const noteOf = (e) => [e.version, ...rightsOf(e)];

// A permission that appears without a new version was granted by you.
export function gained(note, e, group) {
  if (!note || note[0] === e.version) return [];
  return rightsOf(e).filter((r) => !note.includes(r) && !EXPECTED[group]?.includes(r));
}

// Chrome turned this one off: its update needs a permission you have to accept.
export const waiting = (e) => !e.enabled && e.disabledReason === 'permissions_increase';
