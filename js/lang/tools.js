// What is worked out the same way in every language.

export function tools(code, { several, others, day, days, mb }) {
  const and = new Intl.ListFormat(code, { type: 'conjunction' });
  const plural = (n, one, many = `${one}s`) => `${n.toLocaleString(code)} ${several(n) ? many : one}`;
  const listOf = (names, max = 3) => (names.length <= max ? and.format(names) : others(names.slice(0, max - 1).join(', '), names.length - max + 1));
  const duration = (minutes) => {
    const m = Math.max(1, Math.round(minutes));
    if (m < 60) return `${m} min`;
    if (m >= 1440) return plural(Math.round(m / 1440), day, days);
    return m % 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m / 60} h`;
  };
  const seconds = (ms) => { const digits = ms < 1000 ? 2 : 1; return `${(ms / 1000).toLocaleString(code, { minimumFractionDigits: digits, maximumFractionDigits: digits })} s`; };
  const weight = (n) => (n < 10 ? `< 10 ${mb}` : `${n} ${mb}`);
  return { code, plural, listOf, duration, seconds, weight };
}

// Applies a typographic correction to every sentence of a language.
export function polish(value, fix) {
  if (typeof value === 'string') return fix(value);
  if (typeof value === 'function') return (...args) => polish(value(...args), fix);
  if (Array.isArray(value)) return value.map((v) => polish(v, fix));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, polish(v, fix)]));
  return value;
}
