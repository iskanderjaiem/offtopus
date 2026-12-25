// Fills a sentence. “{name}” is replaced, “{n:tab|tabs}” picks the form that goes with the number, in the
// order you meet them when you count, and “#” is the number itself.
export function filler(tag) {
  const rules = new Intl.PluralRules(tag);
  const order = [...new Set([1, 2, 3, 5, 10, 11, 20, 100].map((n) => rules.select(n)))];
  // Where the language makes no difference: one, or several.
  const rank = (n) => (order.length > 1 ? order.indexOf(rules.select(n)) : n === 1 ? 0 : 1);
  const show = (value) => (typeof value === 'number' ? value.toLocaleString(tag) : value ?? '');
  return (text, values) => text.replace(/\{(\w+)(?::([^}]*))?\}/g, (_, name, list) => {
    const value = values[name];
    if (list === undefined) return show(value);
    const forms = list.split('|');
    return (forms[rank(value)] ?? forms.at(-1)).replace('#', () => show(value));
  });
}

// Between two sentences, between two pieces of one, and at its end: not the same signs everywhere.
const SIGNS = { zh: ['', '，', '。'], ja: ['', '、', '。'], ar: [' ', '، ', '. '], hi: [' ', ', ', '। '], th: [' ', ' ', ' '] };
export const signsOf = (tag) => SIGNS[tag.slice(0, 2)] || [' ', ', ', '. '];
