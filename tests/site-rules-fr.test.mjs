import { buildCatalog, parse, plan } from '../js/commands.js';
import { arrange } from '../js/arrange.js';
const n = [
  'Stop Pub - bloqueur de pub',
  'Trois Choses - liste de tâches',
  'Coffre - gestionnaire de mots de passe',
  'Polyglotte - traduction',
  'Cagnotte - cashback',
  'Bavard - assistant IA',
];
const exts = n.map((name, i) => ({ id: String(i).repeat(32), name, description: '', enabled: true, mayDisable: true, type: 'extension' }));
const groups = arrange(null, exts);
const cat = buildCatalog(groups, exts);
const S = 'mon-journal.fr';
// sentence, open site, expected sign, place, lasting, targets
const T = [
  ['coupe l’anti-pub ici', S, '-', S, false, 'Anti-pub'],
  ['Coupe l’anti-pub sur ce site', S, '-', S, false, 'Anti-pub'],
  ['désactive l’anti-pub sur cette page', S, '-', S, false, 'Anti-pub'],
  ['coupe toujours l’anti-pub sur ce site', S, '-', S, true, 'Anti-pub'],
  ['Toujours couper l’anti-pub sur ce site', S, '-', S, true, 'Anti-pub'],
  ['jamais d’anti-pub sur ce site', S, '-', S, true, 'Anti-pub'],
  ['jamais l’anti-pub ici', S, '-', S, true, 'Anti-pub'],
  ['n’active jamais l’anti-pub ici', S, '-', S, true, 'Anti-pub'],
  ['ne mets jamais le cashback sur ce site', S, '-', S, true, 'Cashback'],
  ['ne coupe jamais l’anti-pub ici', S, '+', S, true, 'Anti-pub'],
  ['pas d’anti-pub sur ce site', S, '-', S, false, 'Anti-pub'],
  ['sans traduction ici', S, '-', S, false, 'Traduction'],
  ['active la traduction ici', S, '+', S, false, 'Traduction'],
  ['active la traduction sur ce site', S, '+', S, false, 'Traduction'],
  ['mets toujours la traduction sur ce site', S, '+', S, true, 'Traduction'],
  ['Toujours l’anti-pub sur ce site', S, '+', S, true, 'Anti-pub'],
  ['active la traduction seulement sur ce site', S, '+', S, true, 'Traduction'],
  ['toujours l’anti-pub sur lemonde.fr', S, '+', 'lemonde.fr', true, 'Anti-pub'],
  ['coupe l’anti-pub sur lemonde.fr', S, '-', 'lemonde.fr', true, 'Anti-pub'],
  ['coupe tout sur ce site', S, '-', S, false, 'all'],
  ['coupe toujours tout sauf les mots de passe sur ce site', S, '-', S, true, 'all but Mots de passe'],
  ['toujours tout couper ici', S, '-', S, true, 'all'],
  ['coupe l’anti-pub ici', null, '-', '?', true, 'Anti-pub'],
  ['coupe l’anti-pub', S, '-', null, false, 'Anti-pub'],
  ['ne coupe pas Stop Pub', S, null],
  ['coupe l’anti-pub et le cashback sur ce site', S, '-', S, false, 'Anti-pub+Cashback'],
  ['tant que je suis sur ce site mets toujours l’anti-pub', S, '+', S, true, 'Anti-pub'],
  ['coupe l’anti-pub tant que je suis sur ce site', S, '-', S, false, 'Anti-pub'],
];
let ok = 0;
for (const [text, site, sign, place, lasting, targets] of T) {
  const c = parse(text, cat, site);
  const s = c?.clauses?.length ? plan(c, { exts, groups, locked: new Set(), memory: {} })[0] : null;
  const names =
    s &&
    (s.all
      ? `all${s.except.length ? ` but ${s.except.map((t) => t.label).join('+')}` : ''}`
      : s.targets.map((t) => t.label.split(' - ')[0]).join('+'));
  if (sign === null) {
    ok++;
    console.log('   for information:', text, '->', s ? `${s.on ? '+' : '-'} ${names} @${s.place}` : 'not a command');
    continue;
  }
  const good =
    s &&
    (s.on ? '+' : '-') === sign &&
    s.place === place &&
    (place === null || place === '?' || Boolean(s.lasting) === lasting) &&
    names === targets;
  if (good) ok++;
  else console.log('FAILED', text, '->', s ? { sign: s.on ? '+' : '-', place: s.place, lasting: s.lasting, targets: names } : c);
}
console.log(`${ok} of ${T.length} correct`);
if (ok !== T.length) process.exitCode = 1;
