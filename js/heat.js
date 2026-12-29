// The heat map: size = memory, heat = slowness.

import { html, useEffect, useState } from '../lib/preact.js';
import { NOTICEABLE } from './insights.js';
import { L } from './lang.js';
import { IS_POPUP, S, crowded, onSite, openFull, set, startWeighing, stopWeighing, toast, weighable } from './state.js';
import { ExtIcon, Icon, costText, label, openMenu } from './parts.js';

const SCALE = [[45, 29, 102], [94, 39, 153], [182, 52, 128], [240, 104, 60], [255, 197, 61]];

export function heat(ms) {
  const t = Math.min(1, Math.sqrt(Math.max(0, ms) / 300)) * (SCALE.length - 1);
  const i = Math.min(SCALE.length - 2, Math.floor(t));
  return `rgb(${SCALE[i].map((a, k) => Math.round(a + (SCALE[i + 1][k] - a) * (t - i))).join(' ')})`;
}

// “Squarified” layout: each block stays as close to a square as possible.
export function tile(items, W, H) {
  const out = [];
  let rest = [...items].sort((a, b) => b.value - a.value);
  const scale = (W * H) / rest.reduce((a, i) => a + i.value, 0);
  let [x, y, w, h] = [0, 0, W, H];
  while (rest.length) {
    const side = Math.min(w, h);
    let row = [];
    let worst = Infinity;
    for (const item of rest) {
      const areas = [...row, item].map((i) => i.value * scale);
      const total = areas.reduce((a, b) => a + b, 0);
      const ratio = Math.max((side ** 2 * Math.max(...areas)) / total ** 2, total ** 2 / (side ** 2 * Math.min(...areas)));
      if (ratio > worst) break;
      worst = ratio;
      row = [...row, item];
    }
    rest = rest.slice(row.length);
    const thick = row.reduce((a, i) => a + i.value * scale, 0) / side;
    let at = 0;
    for (const i of row) {
      const long = (i.value * scale) / thick;
      out.push(w >= h ? { ...i, x, y: y + at, w: thick, h: long } : { ...i, x: x + at, y, w: long, h: thick });
      at += long;
    }
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
  }
  return out;
}

const GAP = 4;
const spot = (b, W, H) => ({ left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: `calc(${(b.w / W) * 100}% - ${GAP}px)`, height: `calc(${(b.h / H) * 100}% - ${GAP}px)` });

function Rest({ b, W, H }) {
  const names = b.rest.map((i) => `${label(i.e)}${costText(i.e.id) ? ` (${costText(i.e.id)})` : ''}`).join(L.between);
  return html`<button type="button" class="block rest" ref=${(el) => { if (el) Object.assign(el.style, spot(b, W, H)); }} title=${names} aria-label=${L.heat.others(b.rest.length, names)} onClick=${openFull}>+${b.rest.length}</button>`;
}

function Block({ b, W, H }) {
  const { e } = b;
  const c = S.costs[e.id];
  const known = c?.mb !== undefined;
  const w = b.w - GAP; const h = b.h - GAP;
  const mode = known && w > 70 && h > 68 ? 'tall' : known && w > 78 && h > 34 ? 'long' : 'tiny';
  const place = (el) => {
    if (!el) return;
    Object.assign(el.style, spot(b, W, H), { background: known ? heat(c.ms || 0) : '' });
  };
  const now = S.weighing?.now?.includes(e.id);
  const slow = c?.ms >= NOTICEABLE;
  return html`<button type="button" ref=${place} class=${`block ${mode}${slow && c.ms > 105 ? ' hot' : ''}${known ? '' : ' ghost-block'}${now ? ' now' : ''}`}
    title=${`${label(e)}${known ? `${L.comma}${costText(e.id)}${slow ? ` ${L.heat.perPage}` : ''}` : ''}`} aria-label=${mode === 'tiny' ? `${label(e)}${L.comma}${costText(e.id) || L.heat.unknown}` : null} onClick=${(ev) => openMenu(ev, 'ext', e.id)}>
    <${ExtIcon} e=${e} size=${mode === 'tall' ? (h > 96 ? 28 : 22) : Math.min(20, w - 8, h - 8)}/>
    ${mode !== 'tiny' && html`<span class="block-text"><b>${label(e)}</b><span>${L.weight(c.mb)}</span>${mode === 'tall' && h > 88 && slow && html`<span>+${L.seconds(c.ms)}</span>`}</span>`}
  </button>`;
}

function useWidth() {
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => { const f = () => setWidth(innerWidth); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return width;
}

let frozen = null; // while weighing, the blocks light up without moving

// still: only a picture, behind the question. The Tab key does not stop there.
function HeatMap({ exts, still }) {
  frozen = S.weighing ? frozen || S.costs : null;
  const sizes = frozen || S.costs;
  const width = useWidth();
  const W = IS_POPUP ? 356 : Math.min(1180, width - 48) - 28;
  const H = IS_POPUP ? 136 : 264;
  const most = IS_POPUP ? 13 : 28;
  const known = exts.map((e) => sizes[e.id]?.mb).filter((mb) => mb !== undefined);
  const usual = known.length ? Math.max(24, known.reduce((a, b) => a + b, 0) / known.length / 1.6) : 40;
  // Before the weighing, ghost blocks of various sizes announce the map.
  const size = (e, i) => sizes[e.id]?.mb ?? usual * [1.5, 1, 0.8, 1.2, 0.7][i % 5];
  const items = exts.map((e, i) => ({ e, value: Math.max(10, size(e, i)) })).sort((a, b) => b.value - a.value);
  // The smallest ones share a single block.
  const rest = items.length > most ? items.splice(most - 1) : [];
  if (rest.length) items.push({ rest, value: rest.reduce((a, i) => a + i.value, 0) });
  return html`<div class="map" inert=${still}>${tile(items, W, H).map((b) => (b.e ? html`<${Block} key=${b.e.id} b=${b} W=${W} H=${H}/>` : html`<${Rest} key="rest" b=${b} W=${W} H=${H}/>`))}</div>`;
}

// The picture to show: the same map, without the icons, which belong to their authors.
async function savePicture(exts, total) {
  const { drawPicture } = await import('./picture.js');
  await drawPicture(exts.map((e) => ({ name: label(e), ...S.costs[e.id] })), { total, slower: slowdown() >= NOTICEABLE ? slowdown() : 0 });
  toast(L.heat.saved);
}

// The delay measured with all of them on, minus that of the slow ones turned off since.
function slowdown() {
  if (!S.page) return 0;
  const ms = (list) => list.reduce((sum, e) => sum + (S.costs[e.id]?.ms || 0), 0);
  const [on, off] = [S.exts.filter((e) => e.enabled), S.exts.filter((e) => !e.enabled)];
  return Math.max(ms(on), S.page.ms - ms(off));
}

export function Heat() {
  const on = S.exts.filter((e) => e.enabled);
  const weighed = on.filter((e) => S.costs[e.id]?.mb !== undefined);
  const total = weighed.reduce((a, e) => a + S.costs[e.id].mb, 0);
  const w = S.weighing;
  const T = L.heat;
  if (!on.length) return null;

  if (w) {
    const one = w.now.length === 1 && S.byId.get(w.now[0]);
    return html`<section class="heat" aria-label=${T.running}>
      <div class="heat-head"><div role="status"><strong>${w.percent}<small>${'\u00a0'}%</small></strong><span>${one ? label(one) : T.searching}</span></div>
        <button type="button" onClick=${stopWeighing}><${Icon} name="stop" size=${13}/>${T.stop}</button></div>
      <${HeatMap} exts=${on}/>
      <p class="heat-foot">${T.how}</p>
    </section>`;
  }

  // One line, which opens in place: what it weighs so far, or the question.
  if (crowded() && !S.map) {
    const [title, text] = weighed.length ? [L.weight(total), T.count(weighed.length)] : [T.title.join(' '), T.weigh(weighable().length)];
    return html`<button type="button" class="heat line" aria-expanded="false" title=${T.label} onClick=${() => set({ map: true })}>
      <span class="chip"><${Icon} name="scales" size=${20}/></span><span class="label"><b>${title}</b><span class="sub">${text}</span></span><${Icon} name="right" size=${14}/></button>`;
  }

  if (!weighed.length) {
    return html`<section class="heat intro">
      <${HeatMap} exts=${on} still/>
      <div class="intro-text"><h1>${T.title[0]}<br/>${T.title[1]}</h1>
        <p>${S.lost >= 100 ? T.late(S.lost) : T.text(onSite())}</p>
        <button type="button" class="bright" disabled=${!weighable().length} onClick=${() => startWeighing()}><${Icon} name="scales" size=${17}/>${T.weigh(weighable().length)}</button></div>
    </section>`;
  }

  const rest = on.length - weighed.length;
  return html`<section class="heat" aria-label=${T.label}>
    <div class="heat-head"><div><strong>${L.number(total)}<small>${'\u00a0'}${L.unit}</small></strong><span title=${S.page?.host ? T.on(S.page.host) : null}>${slowdown() >= NOTICEABLE ? T.slower(slowdown()) : T.count(weighed.length)}</span></div>
      <button type="button" class="small" aria-label=${T.save} title=${T.save} onClick=${() => savePicture(weighed, total)}><${Icon} name="download" size=${15}/></button>
      <button type="button" title=${T.againHint(onSite())} onClick=${() => startWeighing()}><${Icon} name="again" size=${14}/>${T.again}</button></div>
    <${HeatMap} exts=${weighed}/>
    <div class="heat-foot"><span>${T.size(rest)}</span><span class="scale">${T.speed}<i></i></span></div>
  </section>`;
}
