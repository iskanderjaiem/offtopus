// The same made-up browser for the commands of every language: some extensions, their groups, four modes.
import { classify, CATEGORIES } from '../js/classify.js';
import { L } from '../js/lang.js';
import { buildCatalog, parse, plan } from '../js/commands.js';

const SITE = 'nytimes.com';
const exts = [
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
].map(([id, name, description, on = true]) => ({ id, name, description, enabled: on, mayDisable: true }));

const groups = CATEGORIES.map((c) => ({ id: c.id, name: L.groups[c.id], items: exts.filter((e) => classify(e) === c.id).map((e) => e.id) }));
const modes = ['work', 'shopping', 'eco'].map((id) => ({ id, name: L.modes[id] })).concat({ id: 'm1', name: 'Live demo' });
const catalog = buildCatalog(groups, exts, modes);

// Everything that is on, but the passwords, which are protected
export const ALL = 'abk,cgp,clo,drk,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb';
export const but = (...ids) => ALL.split(',').filter((id) => !ids.includes(id)).join(',');

// “-abk,ubo 10min” for “turn off ad blockers for ten minutes”
export function read(sentence, site = SITE) {
  const c = parse(sentence, catalog, site);
  if (!c) return 'search';
  if (c.undo) return 'undo';
  if (c.hunt) return 'hunt';
  if (c.weigh) return 'weigh';
  if (c.ask) return `ask ${c.ask}`;
  if (c.mode) return ['mode', c.mode.act, c.mode.id || c.mode.name || (c.mode.unknown === undefined ? '' : `?${c.mode.unknown}`), c.mode.minutes || ''].filter(Boolean).join(' ');
  if (!c.clauses.length) return 'incomplete';
  const steps = plan(c, { exts, groups, locked: new Set(['btw']), memory: {} }).map((s, i) => {
    const k = c.clauses[i];
    const names = (list) => list.map((t) => (t.type === 'group' ? t.id : t.label.split(/ [-—]|:/)[0])).join('+');
    const who = !k.place ? [...s.ids].sort().join(',') : k.all ? `all${k.except.length ? ` but ${names(k.except)}` : ''}` : names(k.targets);
    const where = k.place ? `@${k.place}${k.only ? ' only' : k.lasting ? ' always' : ''}` : '';
    return `${s.on ? '+' : '-'}${who}${where}${s.minutes ? ` ${s.minutes}min` : ''}${s.delay ? ` in ${s.delay}min` : ''}`;
  });
  return steps.join(' ; ') + (c.unknown.length ? ` ?${c.unknown.join('|')}` : '');
}

// Every sentence the interface suggests has to be understood too.
const quoted = (text) => [...text.matchAll(/[“«„「”»]\s?([^“«„「”»」]+?)\s?[”»“」«]/g)].map((m) => m[1]);
const suggested = () => [
  ...quoted(L.bar.hint).map((s) => [s, '-abk,ubo']),
  ...quoted(L.voice.tries[0]).map((s) => [s, '-abk,ubo 10min']),
  ...quoted(L.voice.tries[1]).map((s) => [s, 'mode enter work']),
  ...quoted(L.voice.tries[2]).map((s) => [s, 'ask here']),
  ...quoted(L.bar.asks).map((s, i) => [s, `ask ${['off', 'here', 'fresh'][i]}`]),
  ...quoted(L.settings.sitesNone).slice(0, 1).map((s) => [s, `+adblock@${SITE} always`]),
];

export function judge(list) {
  const all = [...list, ...suggested()];
  const wrong = all.map(([sentence, want]) => ({ sentence, want, got: read(sentence) })).filter(({ want, got }) => got !== want);
  return { all: all.length, wrong };
}
export function check(list) {
  const { all, wrong } = judge(list);
  for (const { sentence, want, got } of wrong) console.log(`“${sentence}”\n   expected ${want}\n   got      ${got}`);
  console.log(`${all - wrong.length} of ${all} correct`);
  if (wrong.length) process.exitCode = 1;
}
