import { L } from '../js/lang.js';
import { CATEGORIES } from '../js/classify.js';
import { buildCatalog, parse } from '../js/commands.js';
import { glyphFor } from '../js/modes.js';
import { normalize } from '../js/classify.js';
const exts = [
  { id: 'drk', name: 'Dark Reader' },
  { id: 'pub', name: 'Stop Pub - bloqueur de pub' },
];
const groups = CATEGORIES.map((c) => ({ id: c.id, name: L.groups[c.id], items: [] }));
const cat = buildCatalog(groups, exts, [
  { id: 'work', name: 'Travail' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'eco', name: 'Éco' },
  { id: 'm1', name: 'Présentation client' },
]);
const run = (t) => {
  const c = parse(t, cat, 'lemonde.fr');
  if (!c) return 'search';
  if (c.hunt) return 'hunt';
  if (c.weigh) return 'weigh';
  if (c.mode)
    return `${c.mode.act} ${c.mode.id || c.mode.name || (c.mode.unknown !== undefined ? '?' + c.mode.unknown : '')}${c.mode.minutes ? ' ' + c.mode.minutes : ''}`.trim();
  return c.clauses.map((k) => (k.verb === 'on' ? '+' : '-') + k.targets.map((x) => x.id)).join(';');
};
const T = [
  ['mode travail', 'enter work'],
  ['Passe en mode travail', 'enter work'],
  ['mets le mode travail', 'enter work'],
  ['active le mode travail pendant deux heures', 'enter work 120'],
  ['mode travail pour 1 h 30', 'enter work 90'],
  ['profil travail', 'enter work'],
  ['mode boulot', 'enter work'],
  ['mode shopping', 'enter shopping'],
  ['mode éco', 'enter eco'],
  ['mode écho', 'enter eco'],
  ['mode présentation', 'enter m1'],
  ['quitte le mode', 'leave'],
  ['quitte le mode travail', 'leave'],
  ['sors du mode travail', 'leave'],
  ['coupe le mode travail', 'leave'],
  ['désactive le mode shopping', 'leave'],
  ['mode normal', 'leave'],
  ['retour à la normale', 'leave'],
  ['crée un mode École du soir', 'save École du soir'],
  ['enregistre ce mode sous le nom Lecture', 'save Lecture'],
  ['nouveau mode week-end', 'save Week-end'],
  ['mode jardinage', 'enter ?jardinage'],
  ['active le mode sombre', '+look'],
  ['coupe le mode sombre', '-look'],
  ["coupe l'anti-pub", '-adblock'],
  ['travail', 'search'],
  ['cette page est cassée', 'hunt'],
  ['Cette page bugue', 'hunt'],
  ['ce site ne marche pas', 'hunt'],
  ['ce site ne marche plus', 'hunt'],
  ['ça marche pas', 'hunt'],
  ['trouve la coupable', 'hunt'],
  ["trouve l'extension fautive", 'search'],
  ['quelle extension casse cette page', 'hunt'],
  ['pèse mes extensions', 'weigh'],
  ['qui mange ma mémoire', 'weigh'],
  ['quelle extension ralentit mes pages', 'weigh'],
];
let failed = 0;
for (const [t, w] of T) {
  const g = run(t);
  if (g !== w) {
    failed++;
    console.log(`« ${t} » expected ${w}, got ${g}`);
  }
}
const G = [
  ['Travail', 'briefcase'],
  ['Vie perso', 'house'],
  ['Présentation client', 'briefcase'],
  ['Démo', 'screen'],
  ['Jeux', 'game'],
  ['Soirée', 'moon'],
  ['Toto', 'star'],
  ['Révisions', 'book'],
];
for (const [n, w] of G) {
  const g = glyphFor(normalize(n));
  if (g !== w) {
    failed++;
    console.log('icon', n, g);
  }
}
console.log(`${T.length + G.length - failed} of ${T.length + G.length} correct`);
if (failed) process.exitCode = 1;
