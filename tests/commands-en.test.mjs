import { classify, CATEGORIES } from '../js/classify.js';
import { L } from '../js/lang.js';
import { buildCatalog, parse, plan } from '../js/commands.js';
const names = [
  ['wid', 'Widilo', 'cashback'],
  ['igr', 'iGraal - Cashback & promo codes', 'cashback'],
  ['hon', 'PayPal Honey: Automatic Coupons & Cash Back', 'cashback', false],
  ['ubo', 'uBlock Origin', 'x'],
  ['ubl', 'uBlock Origin Lite', 'x', false],
  ['abk', 'AdBlock — block ads across the web', 'x'],
  ['nrd', 'NordVPN - VPN Proxy for Privacy and Security', 'x'],
  ['urb', 'Urban VPN Proxy', 'x', false],
  ['mmk', 'MetaMask', 'ethereum wallet'],
  ['phm', 'Phantom', 'crypto wallet nft'],
  ['btw', 'Bitwarden Password Manager', 'x'],
  ['gdc', 'Google Docs Offline', 'documents'],
  ['gtr', 'Google Translate', 'x'],
  ['rdt', 'React Developer Tools', 'x'],
  ['cgp', 'ChatGPT search', 'x'],
  ['clo', 'Claude', 'x'],
  ['ytb', 'Return YouTube Dislike', 'x'],
  ['drk', 'Dark Reader', 'x'],
];
const exts = names.map(([id, name, description, on = true]) => ({ id, name, description, enabled: on, mayDisable: true }));
const groups = CATEGORIES.map((c) => ({
  id: c.id,
  name: L.groups[c.id],
  items: exts.filter((e) => classify(e) === c.id).map((e) => e.id),
}));
const modes = [
  { id: 'work', name: 'Work' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'eco', name: 'Eco' },
  { id: 'm1', name: 'Live demo' },
];
const cat = buildCatalog(groups, exts, modes);
const ctx = { exts, groups, locked: new Set(['btw']), memory: {} };
const ALL = 'abk,cgp,clo,drk,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb';
const run = (t, site = 'nytimes.com') => {
  const c = parse(t, cat, site);
  if (!c) return 'search';
  if (c.undo) return 'undo';
  if (c.hunt) return 'hunt';
  if (c.weigh) return 'weigh';
  if (c.mode)
    return `mode ${c.mode.act} ${c.mode.id || c.mode.name || (c.mode.unknown !== undefined ? '?' + c.mode.unknown : '')}${c.mode.minutes ? ' ' + c.mode.minutes : ''}`.trim();
  if (!c.clauses.length) return 'incomplete';
  return (
    plan(c, ctx)
      .map((s, i) => {
        const k = c.clauses[i];
        const where = k.place ? `@${k.place}${k.only ? ' only' : k.lasting ? ' always' : ''}` : '';
        const who = k.place
          ? k.all
            ? 'all' + (k.except.length ? ' but ' + k.except.map((x) => x.label) : '')
            : k.targets.map((x) => x.label.split(/ [-—]|:/)[0]).join('+')
          : [...s.ids].sort().join(',');
        return `${s.on ? '+' : '-'}${who}${where}${s.minutes ? ' ' + s.minutes + 'min' : ''}${s.delay ? ' in ' + s.delay + 'min' : ''}`;
      })
      .join(' ; ') + (c.unknown.length ? ' ?' + c.unknown.join('|') : '')
  );
};
const T = [
  ['Turn off all crypto extensions', '-mmk,phm'],
  ['turn off ad blockers', '-abk,ubo'],
  ['Turn off the ad blocker', '-abk,ubo'],
  ['disable my ad-blockers', '-abk,ubo'],
  ['turn the ad blockers off', '-abk,ubo'],
  ['switch off ads', '-abk,ubo'],
  ['ad blockers off', '-abk,ubo'],
  ['VPN off', '-nrd'],
  ['cashback on', '+hon'],
  ['turn on cashback', '+hon'],
  ['enable VPNs', '+urb'],
  ['turn off cashback and VPN', '-igr,nrd,wid'],
  ['turn cashback off and VPN on', '-igr,wid ; +urb'],
  ['turn off cashback, VPN and crypto', '-igr,mmk,nrd,phm,wid'],
  ['disable vpn crypto cashback', '-igr,mmk,nrd,phm,wid'],
  ['turn off Widilo', '-wid'],
  ['turn off with dilo', '-wid'],
  ['turn off why dilo', '-wid'],
  ['turn off we dilo', '-wid'],
  ['turn off i graal', '-igr'],
  ['turn on Honey', '+hon'],
  ['turn off you block origin', '-ubo'],
  ['turn off metamask', '-mmk'],
  ['turn off meta mask', '-mmk'],
  ['disable phantom', '-phm'],
  ['turn off ad blockers for ten minutes', '-abk,ubo 10min'],
  ['pause the ad blocker for half an hour', '-abk,ubo 30min'],
  ['turn on cashback for an hour', '+hon 60min'],
  ['turn on cashback for an hour and a half', '+hon 90min'],
  ['turn on VPN for two and a half hours', '+urb 150min'],
  ['turn off ad blockers for 1h30', '-abk,ubo 90min'],
  ['turn off ad blockers for 1 hour and 15 minutes', '-abk,ubo 75min'],
  ['turn off ad blockers in ten minutes', '-abk,ubo in 10min'],
  ['turn on honey for 2 days', '+hon 2880min'],
  ['ad blockers off for 10 minutes', '-abk,ubo 10min'],
  ['turn off the ad blocker for a quarter of an hour', '-abk,ubo 15min'],
  ['Turn off everything', '-' + ALL],
  ['turn everything off', '-' + ALL],
  ['disable all', '-' + ALL],
  ['turn off all extensions', '-' + ALL],
  ['disable everything except the ad blockers and VPN', '-cgp,clo,drk,gdc,gtr,igr,mmk,phm,rdt,wid,ytb'],
  ['turn off everything but Claude', '-abk,cgp,drk,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb'],
  ['keep only the ad blockers', '-cgp,clo,drk,gdc,gtr,igr,mmk,nrd,phm,rdt,wid,ytb'],
  ['only keep Claude and ad blockers', '-cgp,drk,gdc,gtr,igr,mmk,nrd,phm,rdt,wid,ytb'],
  ['turn off bitwarden', '-btw'],
  ['turn off passwords', '-'],
  ['undo', 'undo'],
  ['Undo that', 'undo'],
  ['cancel', 'undo'],
  ['go back', 'undo'],
  ['widilo', 'search'],
  ['vpn', 'search'],
  ['dark reader', 'search'],
  ['turn off', 'incomplete'],
  ['disable', 'incomplete'],
  ['turn off gardening extensions', '- ?gardening'],
  ['turn off google', '-gdc,gtr'],
  ['turn off chat gpt', '-cgp'],
  ['turn off AI', '-cgp,clo'],
  ['disable developer tools', '-rdt'],
  ['turn off react', '-rdt'],
  ['please turn off my wallets', '-mmk,phm'],
  ['can you turn off the VPN please', '-nrd'],
  ['turn off translation', '-gtr'],
  ['turn off dark mode', '-drk'],
  ['disable dark reader', '-drk'],
  ['turn off youtube', '-ytb'],
  // places
  ['always use the ad blocker on this site', '+Ad blockers@nytimes.com always'],
  ['Always use translation on this site', '+Translation@nytimes.com always'],
  ['always turn on the ad blocker here', '+Ad blockers@nytimes.com always'],
  ['never use the ad blocker on this site', '-Ad blockers@nytimes.com always'],
  ['never turn off the ad blocker here', '+Ad blockers@nytimes.com always'],
  ['always keep the ad blocker on for this site', '+Ad blockers@nytimes.com always'],
  ['no ad blocker on this site', '-Ad blockers@nytimes.com'],
  ['never any ad blockers here', '-Ad blockers@nytimes.com always'],
  ['turn off the ad blocker on this site', '-Ad blockers@nytimes.com'],
  ['turn the ad blocker off on this page', '-Ad blockers@nytimes.com'],
  ["don't use cashback here", '-Cashback@nytimes.com'],
  ['stop using the ad blocker on this site', '-Ad blockers@nytimes.com'],
  ['only use translation on this site', '+Translation@nytimes.com only'],
  ['turn on translation only here', '+Translation@nytimes.com only'],
  ['always ad blockers on lemonde.fr', '+Ad blockers@lemonde.fr always'],
  ['turn off ad blockers on bbc.co.uk', '-Ad blockers@bbc.co.uk always'],
  ['turn off everything on this site', '-all@nytimes.com'],
  ['always turn off everything except passwords on this site', '-all but Passwords@nytimes.com always'],
  ['always use the ad blocker on youtube', '+Ad blockers@?youtube always'],
  ['ad blocker off here', '-Ad blockers@nytimes.com'],
  ['turn off ad blockers on nytimes', '-Ad blockers@nytimes.com'],
  // modes
  ['work mode', 'mode enter work'],
  ['Switch to work mode', 'mode enter work'],
  ['turn on work mode', 'mode enter work'],
  ['mode shopping', 'mode enter shopping'],
  ['go into shopping mode for two hours', 'mode enter shopping 120'],
  ['eco mode', 'mode enter eco'],
  ['echo mode', 'mode enter eco'],
  ['live demo mode', 'mode enter m1'],
  ['leave work mode', 'mode leave'],
  ['turn off work mode', 'mode leave'],
  ['turn work mode off', 'mode leave'],
  ['exit mode', 'mode leave'],
  ['back to normal', 'mode leave'],
  ['normal mode', 'mode leave'],
  ['create a reading mode', 'mode save Reading'],
  ['save this as presentation mode', 'mode save Presentation'],
  ['new mode called Late night', 'mode save Late night'],
  ['gardening mode', 'mode enter ?gardening'],
  ['work profile', 'mode enter work'],
  // hunt and weighing
  ['this page is broken', 'hunt'],
  ["the site doesn't work", 'hunt'],
  ['which extension breaks this page', 'hunt'],
  ['find the culprit', 'hunt'],
  ['weigh my extensions', 'weigh'],
  ["what's eating my memory", 'weigh'],
  ['which extension slows down my pages', 'weigh'],
  ['who is using my memory', 'weigh'],
];
let failed = 0;
for (const [t, want] of T) {
  const got = run(t);
  if (got !== want) {
    failed++;
    console.log(`“${t}”\n   expected ${want}\n   got      ${got}`);
  }
}
console.log(`${T.length - failed} of ${T.length} correct`);
if (failed) process.exitCode = 1;
