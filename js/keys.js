// On the keyboard: arrows go to the next button, Enter presses it.

const STOPS = '#q, .enter, .add-mode, .star, .opener, .past button, .block, .tiles .switch, .results .switch, .new-tile, .bright, .pale, .choices button, footer button, .clear button';
const SIDE = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] };
const middle = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

export function move(e) {
  const side = SIDE[e.key];
  if (!side || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('.menu, .rename, select, .settings')) return false;
  // In the search field, left and right move the cursor.
  if (e.target.id === 'q' && side[0]) return false;
  const from = document.activeElement?.matches(STOPS) ? document.activeElement : document.getElementById('q');
  if (!from) return false;
  const [x, y] = middle(from);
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
