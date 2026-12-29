// On the keyboard: arrows go to the next button, Enter presses it.

const STOPS = '#q, .fold, .enter, .add-mode, .find, .star, .opener, .past button, .block, .heat.line, .tiles .switch, .results .switch, .new-tile, .bright, .pale, .choices button, footer button, .clear button';
const SIDE = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] };
const middle = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

export function move(e) {
  const side = SIDE[e.key];
  if (!side || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('.menu, .rename, select, .settings')) return false;
  const field = document.getElementById('q');
  const away = field?.tabIndex < 0;
  // In the search field, left and right move the cursor.
  if (e.target === field && side[0] && !away) return false;
  const from = document.activeElement?.matches(STOPS) ? document.activeElement : field;
  if (!from) return false;
  // Nothing chosen yet, and the search bar is put away: start from the corner where one starts to read.
  const [x, y] = from === field && away ? [document.dir === 'rtl' ? innerWidth : 0, 0] : middle(from);
  let best = null;
  let least = Infinity;
  for (const el of document.querySelectorAll(STOPS)) {
    if (el === from || el.disabled || !el.offsetParent) continue;
    const [dx, dy] = middle(el).map((v, i) => v - [x, y][i]);
    const ahead = dx * side[0] + dy * side[1];
    if (ahead < 8) continue;
    const far = ahead + 2.2 * Math.abs(dx * side[1] + dy * side[0]);
    if (far < least) { least = far; best = el; }
  }
  if (!best) return false;
  e.preventDefault();
  best.focus();
  best.scrollIntoView({ block: 'nearest' });
  return true;
}
