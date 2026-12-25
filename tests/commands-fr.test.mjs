import { classify, CATEGORIES } from '../js/classify.js';
import { L } from '../js/lang.js';
import { buildCatalog, parse, plan, pickTranscript } from '../js/commands.js';
const names = [
  ['wid', 'Widilo', 'cashback'],
  ['igr', 'iGraal - Cashback et codes promo', 'cashback'],
  ['hon', 'PayPal Honey: Automatic Coupons & Cash Back', 'cashback', false],
  ['ubo', 'uBlock Origin', 'x'],
  ['ubl', 'uBlock Origin Lite', 'x', false],
  ['abk', 'AdBlock — bloquez les publicités sur le Web', 'x'],
  ['nrd', 'NordVPN - VPN Proxy for Privacy and Security', 'x'],
  ['urb', 'Urban VPN Proxy', 'x', false],
  ['mmk', 'MetaMask', 'ethereum wallet'],
  ['phm', 'Phantom', 'crypto wallet nft'],
  ['btw', 'Bitwarden Password Manager', 'x'],
  ['gdc', 'Google Docs hors connexion', 'documents'],
  ['gtr', 'Google Traduction', 'x'],
  ['rdt', 'React Developer Tools', 'x'],
  ['cgp', 'ChatGPT search', 'x'],
  ['clo', 'Claude', 'x'],
  ['ytb', 'Return YouTube Dislike', 'x'],
];
const exts = names.map(([id, name, description, on = true]) => ({ id, name, description, enabled: on, mayDisable: true }));
const groups = CATEGORIES.map((c) => ({
  id: c.id,
  name: L.groups[c.id],
  items: exts.filter((e) => classify(e) === c.id).map((e) => e.id),
}));
groups.push({ id: 'own1', name: 'Boutique en ligne', items: ['wid', 'ytb'] });
const cat = buildCatalog(groups, exts);
const ctx = { exts, groups, locked: new Set(['btw']), memory: {} };
const run = (t, c = ctx) => {
  const cmd = parse(t, cat);
  if (!cmd) return 'search';
  if (cmd.undo) return 'undo';
  if (cmd.ask) return `ask ${cmd.ask}`;
  if (!cmd.clauses.length) return 'incomplete';
  return (
    plan(cmd, c)
      .map(
        (s, i) =>
          `${s.on ? '+' : '-'}${s.ids.sort().join(',')}${s.locked.length ? ' locked:' + s.locked : ''}${s.minutes ? ' ' + s.minutes + 'min' : ''}${s.delay ? ' in ' + s.delay + 'min' : ''}`,
      )
      .join(' ; ') + (cmd.unknown.length ? ' ?' + cmd.unknown.join('|') : '')
  );
};
const T = [
  ['Désactive toutes les extensions de cryptographie', '-mmk,phm'],
  ['désactive toutes les extensions de cashback', '-igr,wid'],
  ['Désactive toutes les extensions VPN', '-nrd'],
  ['désactive les adblocks', '-abk,ubo'],
  ['Désactive les ad blocks', '-abk,ubo'],
  ['coupe les bloqueurs de pub', '-abk,ubo'],
  ['désactive toutes les extensions de cashback ou toutes les extensions VPN', '-igr,nrd,wid'],
  ['désactive les VPN et les adblocks', '-abk,nrd,ubo'],
  ['coupe le cashback, les VPN et la crypto', '-igr,mmk,nrd,phm,wid'],
  ['désactive vpn crypto cashback', '-igr,mmk,nrd,phm,wid'],
  ['Des actives toutes les extensions de cashback', '-igr,wid'],
  ['10 actives les VPN', '-nrd'],
  ['désactiver Widilo', '-wid'],
  ['désactive ouidilo', '-wid'],
  ['Désactive Wii Dilo', '-wid'],
  ['coupe widillo', '-wid'],
  ['désactive i graal', '-igr'],
  ['désactive Honey', '-'],
  ['active Honey', '+hon'],
  ['désactive ublock', '-ubo'],
  ['Active les VPN', '+urb'],
  ['réactive toutes les extensions de cashback', '+hon'],
  ['active le cashback pendant une heure', '+hon 60min'],
  ['Active le cash back pendant 1 h 30', '+hon 90min'],
  ['coupe les adblocks 10 minutes', '-abk,ubo 10min'],
  ["coupe les adblocks pendant un quart d'heure", '-abk,ubo 15min'],
  ['active les VPN pour deux heures et demie', '+urb 150min'],
  ['active honey une demi-heure', '+hon 30min'],
  ['active le cashback pendant 2 jours', '+hon 2880min'],
  ['Désactive tout', '-abk,cgp,clo,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb locked:btw'],
  ['désactive tout sauf les adblocks et le VPN', '-cgp,clo,gdc,gtr,igr,mmk,phm,rdt,wid,ytb locked:btw'],
  ['coupe toutes les extensions sauf Claude', '-abk,cgp,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb locked:btw'],
  ['ne garde que les adblocks', '-cgp,clo,gdc,gtr,igr,mmk,nrd,phm,rdt,wid,ytb locked:btw'],
  ['garde seulement Claude et les bloqueurs de pub', '-cgp,gdc,gtr,igr,mmk,nrd,phm,rdt,wid,ytb locked:btw'],
  ['désactive le cashback et active les VPN', '-igr,wid ; +urb'],
  ['désactive bitwarden', '-btw'],
  ['désactive les gestionnaires de mots de passe', '- locked:btw'],
  ['désactive les mots de passe et sécurité', '- locked:btw'],
  ['coupe cashback et bons plans', '-igr,wid'],
  ['annule', 'undo'],
  ['Annuler la dernière action', 'undo'],
  ['widilo', 'search'],
  ['vpn', 'search'],
  ['désactive', 'incomplete'],
  ['désactive les extensions de jardinage', '- ?jardinage'],
  ['coupe la boutique', '-wid,ytb'],
  ['désactive boutique en ligne', '-wid,ytb'],
  ['désactive google', '-gdc,gtr'],
  ['coupe ChatGPT', '-cgp'],
  ['désactive les IA', '-cgp,clo'],
  ['désactive les intelligences artificielles', '-cgp,clo'],
  ['Éteins les outils de développeur', '-rdt'],
  ['désactive react', '-rdt'],
  ['disable all crypto extensions', '-mmk,phm'],
  ['turn off vpn', '-nrd'],
  ["coupe les extensions actives de cashback s'il te plaît", '-igr,wid'],
  ['désactive les codes promo', '-igr,wid'],
  ['désactive les portefeuilles crypto', '-mmk,phm'],
  ['coupe les adblocks dans dix minutes', '-abk,ubo in 10min'],
  ['dans dix minutes, coupe les adblocks', '-abk,ubo in 10min'],
  ['pendant dix minutes, coupe les adblocks', '-abk,ubo 10min'],
  ['active les VPN dans une heure et demie', '+urb in 90min'],
  ['coupe les extensions actives', '-abk,cgp,clo,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb locked:btw'],
  ['coupe les extensions', '-abk,cgp,clo,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb locked:btw'],
  ['coupe les extensions bizarres', '- ?bizarres'],
  ['active', 'incomplete'],
  ['réactive la crypto', '+'],
  ['rallume tout', '+hon,ubl,urb'],
  ['désactive les extensions de crypto monnaie', '-mmk,phm'],
  ['désactive le', 'incomplete'],
  ['laisse que Claude', '-abk,cgp,gdc,gtr,igr,mmk,nrd,phm,rdt,ubo,wid,ytb locked:btw'],
  ['stoppe la traduction', '-gtr'],
  ['mets en pause les VPN', '-nrd'],
  ['désactive youtube', '-ytb'],
  // questions, answered with a list
  ['lesquelles sont coupées ?', 'ask off'],
  ['quelles extensions sont désactivées', 'ask off'],
  ['montre-moi celles qui sont éteintes', 'ask off'],
  ['lesquelles sont allumées ?', 'ask on'],
  ['quelles extensions sont actives', 'ask on'],
  ['qui marche sur cette page ?', 'ask here'],
  ['quelles extensions travaillent ici', 'ask here'],
  ['qui peut tout lire ?', 'ask reads'],
  ['lesquelles voient toutes les pages', 'ask reads'],
  ['quoi de neuf ?', 'ask fresh'],
  ['lesquelles ont été mises à jour', 'ask fresh'],
  ['historique', 'ask history'],
  ['que s’est-il passé ?', 'ask history'],
];
let failed = 0;
for (const [t, want] of T) {
  const got = run(t);
  const good = want.startsWith('? ') ? got.includes('?') : got === want;
  if (!good) {
    failed++;
    console.log(`« ${t} »\n   expected ${want}\n   got      ${got}`);
  }
}

// Places
const placeOf = (t, site = 'lemonde.fr') => {
  const c = parse(t, cat, site);
  if (!c) return 'search';
  return (
    c.clauses
      .map(
        (k) =>
          `${k.verb === 'on' ? '+' : '-'}${k.targets.map((x) => (x.type === 'group' ? x.id : x.label.split(' ')[0])).join(',')}@${k.place || '-'}${k.only ? ' only' : ''}`,
      )
      .join(' ; ') + (c.unknown.length ? ' ?' + c.unknown : '')
  );
};
const P = [
  ["Active toujours l'anti-pub sur ce site", '+adblock@lemonde.fr'],
  ["Toujours l'anti-pub sur ce site", '+adblock@lemonde.fr'],
  ['mets toujours des anti-pubs ici', '+adblock@lemonde.fr'],
  ["Mettez toujours l'anti-pub sur cette page", '+adblock@lemonde.fr'],
  ['active la traduction seulement ici', '+writing@lemonde.fr only'],
  ['toujours Widilo sur cette boutique', '+Widilo@lemonde.fr'],
  ["active l'anti-pub sur lemonde.fr", '+adblock@lemonde.fr'],
  ["toujours l'anti-pub sur www.boutique.com", '+adblock@boutique.com'],
  ["active l'anti-pub sur youtube", '+adblock@youtube.com', 'youtube.com'],
  ["toujours l'anti-pub sur youtube", '+adblock@?youtube'],
  ["coupe l'anti-pub sur ce site", '-adblock@lemonde.fr'],
  ["n'active plus l'anti-pub ici", '-adblock@lemonde.fr'],
  ["arrête d'activer l'anti-pub sur ce site", '-adblock@lemonde.fr'],
  ["active l'anti-pub", '+adblock@-'],
  ["toujours l'anti-pub ici", '+adblock@?', null],
  ['mets en pause les VPN', '-vpn@-'],
  ['mets le cashback pendant une heure', '+cashback@-'],
  ['coupe tout ici', '-@lemonde.fr'],
  ['active uniquement les outils de productivité sur ce site', '+productivity@lemonde.fr only'],
  ['désactive toutes les extensions de cryptographie', '-crypto@-'],
  ['active les vidéos', '+media@-'],
];
for (const [t, w, site] of P) {
  const g = placeOf(t, site === undefined ? 'lemonde.fr' : site);
  if (g !== w) {
    failed++;
    console.log(`« ${t} »\n   expected ${w}\n   got      ${g}`);
  }
}

// « réactive les VPN » only restores the ones that were running
const off = exts.map((e) => ({ ...e, enabled: ['wid', 'igr', 'hon'].includes(e.id) ? false : e.enabled }));
const restoring = { ...ctx, exts: off, memory: { cashback: ['wid', 'igr'] } };
const R = [
  [run('réactive le cashback', restoring), '+igr,wid'],
  [run('réactive toutes les extensions de cashback', restoring), '+hon,igr,wid'],
  // Among several transcripts, the one that makes sense
  [pickTranscript(['des actifs les VPM', 'désactive les VPN'], cat).text, 'désactive les VPN'],
];
for (const [g, w] of R)
  if (g !== w) {
    failed++;
    console.log(`expected ${w}, got ${g}`);
  }
const total = T.length + P.length + R.length;
console.log(`${total - failed} of ${total} correct`);
if (failed) process.exitCode = 1;
