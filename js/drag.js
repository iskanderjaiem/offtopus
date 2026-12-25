// Dragging an extension from one group to another, or a whole group, or a mode.

const THRESHOLD = 5;
// Is the pointer on the half of a box where one puts what comes next?
const past = (x, b) => (document.documentElement.dir === 'rtl') !== (x > b.left + b.width / 2);

// The click that follows a drag must not press what was just moved.
function swallowClick() {
  const swallow = (e) => { e.stopPropagation(); e.preventDefault(); };
  window.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', swallow, true), 50);
}

// A row of buttons, put in any order: the others make room as you go.
export function attachOrder(row, { layout, preview, commit, cancel, enabled }) {
  row.addEventListener('pointerdown', (down) => {
    const id = down.target.closest('[data-id]')?.dataset.id;
    if (!id || down.button !== 0 || down.pointerType === 'touch' || !enabled() || down.target.closest('.more')) return;
    let current = layout();
    let moving = false;
    const move = ({ clientX: x }) => {
      if (!moving && Math.abs(x - down.clientX) <= THRESHOLD) return;
      if (!moving) { moving = true; document.body.classList.add('dragging'); preview(id, current); }
      const over = [...row.querySelectorAll('[data-id]')].find((el) => { const b = el.getBoundingClientRect(); return x >= b.left && x <= b.right; });
      if (!over || over.dataset.id === id) return;
      const b = over.getBoundingClientRect();
      const rest = current.filter((m) => m.id !== id);
      const at = rest.findIndex((m) => m.id === over.dataset.id) + (past(x, b) ? 1 : 0);
      const next = [...rest.slice(0, at), current.find((m) => m.id === id), ...rest.slice(at)];
      if (next.some((m, i) => m !== current[i])) { current = next; preview(id, current); }
    };
    const finish = (keep) => () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', abort);
      window.removeEventListener('keydown', key, true);
      if (!moving) return;
      document.body.classList.remove('dragging');
      swallowClick();
      if (keep) commit(current); else cancel();
    };
    const up = finish(true);
    const abort = finish(false);
    const key = (e) => { if (e.key === 'Escape' && moving) { e.preventDefault(); e.stopPropagation(); abort(); } };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', abort);
    window.addEventListener('keydown', key, true);
  });
}

export function attachDrag(board, scroller, { layout, preview, commit, cancel, enabled }) {
  board.addEventListener('dragstart', (e) => e.preventDefault()); // the browser's own image dragging would steal ours
  board.addEventListener('pointerdown', (down) => {
    if (down.button !== 0 || down.pointerType === 'touch' || !enabled()) return;
    if (down.target.closest('.switch, .more, .new-tile, input, select, a')) return;
    const row = down.target.closest('.row, .mini');
    const part = row || down.target.closest('.head');
    const group = down.target.closest('.group');
    if (!part || !group) return;

    const kind = row ? 'ext' : 'group';
    const id = (row || group).dataset.id;
    const start = part.getBoundingClientRect();
    const grip = { x: down.clientX - start.left, y: down.clientY - start.top };
    let { clientX: x, clientY: y } = down;
    let current = layout();
    let ghost = null;
    let frame = 0;
    let onNew = false;

    const begin = () => {
      ghost = part.cloneNode(true);
      ghost.classList.add('ghost');
      ghost.dataset.color = group.dataset.color;
      ghost.style.width = `${start.width}px`;
      document.body.append(ghost);
      document.body.classList.add('dragging');
      preview({ kind, id, groups: current });
      loop();
    };

    const findPlace = () => {
      const under = document.elementFromPoint(x, y);
      const target = under?.closest('.group');
      const fresh = Boolean(under?.closest('.drop-new'));
      let next = current;
      if (kind === 'ext' && target) {
        const rows = [...target.querySelectorAll('.row')].filter((r) => r.dataset.id !== id);
        // On a closed group, the extension goes to the end.
        const above = !rows.length || y < target.getBoundingClientRect().top ? rows.length : rows.filter((r) => { const b = r.getBoundingClientRect(); return y > b.top + b.height / 2; }).length;
        next = current.map((g) => {
          const items = g.items.filter((i) => i !== id);
          if (g.id === target.dataset.id) items.splice(rows.length ? above : items.length, 0, id);
          return { ...g, items };
        });
      } else if (kind === 'group' && target && target.dataset.id !== id) {
        const b = target.getBoundingClientRect();
        const moving = current.find((g) => g.id === id);
        const others = current.filter((g) => g.id !== id);
        // Tiles side by side: the first half inserts before, the second half after.
        const beside = b.width < board.clientWidth * 0.7;
        const at = others.findIndex((g) => g.id === target.dataset.id) + ((beside ? past(x, b) : y > b.top + b.height / 2) ? 1 : 0);
        next = [...others.slice(0, at), moving, ...others.slice(at)];
      }
      const shape = (gs) => gs.map((g) => `${g.id}:${g.items}`).join('|');
      if (shape(next) !== shape(current) || fresh !== onNew) {
        current = next;
        onNew = fresh;
        preview({ kind, id, groups: current, onNew });
      }
    };

    // Near an edge, the list scrolls by itself.
    const loop = () => {
      ghost.style.transform = `translate(${x - grip.x}px, ${y - grip.y}px)`;
      const b = scroller.getBoundingClientRect();
      const pull = y < b.top + 40 ? y - b.top - 40 : y > b.bottom - 40 ? y - b.bottom + 40 : 0;
      if (pull) scroller.scrollTop += Math.max(-14, Math.min(14, pull / 3));
      findPlace();
      frame = requestAnimationFrame(loop);
    };

    const move = (e) => {
      x = e.clientX; y = e.clientY;
      if (!ghost && Math.hypot(x - down.clientX, y - down.clientY) > THRESHOLD) begin();
    };
    const finish = (keep) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', abort);
      window.removeEventListener('keydown', key, true);
      if (!ghost) return;
      cancelAnimationFrame(frame);
      if (keep) findPlace();
      ghost.remove();
      document.body.classList.remove('dragging');
      swallowClick();
      if (keep) commit({ kind, id, groups: current, onNew }); else cancel();
    };
    const up = (e) => { x = e.clientX; y = e.clientY; finish(true); };
    const abort = () => finish(false);
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); } };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', abort);
    window.addEventListener('keydown', key, true);
  });
}
