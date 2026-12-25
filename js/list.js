// A list of extensions, as copied from Offtopus, a forum or a message: every link to the Chrome Web Store
// counts. Pure function.

const LINK = /https?:\/\/(?:chromewebstore\.google\.com|chrome\.google\.com\/webstore)\/detail\/(?:([^/\s?#]+)\/)?([a-p]{32})\b\S*/g;
const wordsOf = (slug) => { const text = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim(); return text && text[0].toUpperCase() + text.slice(1); };
const tidy = (text) => text.replace(/^[\s\-–—*•·>\d.)]+/, '').replace(/[\s:–—\-(<[]+$/, '').trim();

export function readList(text) {
  const found = new Map();
  for (const line of text.split(/\r?\n/)) {
    let from = 0;
    for (const m of line.matchAll(LINK)) {
      let name = tidy(line.slice(from, m.index));
      try { name ||= wordsOf(m[1] || ''); } catch { /* a badly encoded link */ }
      if (!found.has(m[2])) found.set(m[2], { id: m[2], name: name.slice(0, 75) });
      from = m.index + m[0].length;
    }
  }
  return [...found.values()];
}
