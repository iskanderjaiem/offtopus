// Both languages have exactly the same sentences, with the same shape.
const readLang = async (l) => (await import(`../js/lang/${l}.js`)).default;
const fr = await readLang('fr'),
  en = await readLang('en');
let n = 0,
  failed = 0;
const shape = (v) => (typeof v === 'function' ? 'function' : Array.isArray(v) ? 'list' + v.length : typeof v);
(function compare(a, b, where) {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    n++;
    const w = `${where}.${k}`;
    if (!(k in a) || !(k in b)) {
      failed++;
      console.log('missing in', k in a ? 'en' : 'fr', w);
      continue;
    }
    if (shape(a[k]) !== shape(b[k])) {
      failed++;
      console.log('different shape', w, shape(a[k]), shape(b[k]));
      continue;
    }
    if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) compare(a[k], b[k], w);
  }
})(fr, en, 'L');
console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
