// The memory map as a picture, to keep or to show. Drawn here, nothing is sent anywhere.

import { heat, tile } from './heat.js';
import { NOTICEABLE } from './insights.js';
import { L, NAME } from './lang.js';

const W = 1200;
const H = 675;
const EDGE = 48;
const GAP = 7;

export async function drawPicture(exts, { total, slower }) {
  const title = L.heat.picture(exts.length);
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px Figtree`, title + exts.map((e) => e.name).join(''))));
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  // From right to left, everything is on the other side.
  const from = (x, width = 0) => (L.dir === 'rtl' ? W - x - width : x);
  const font = (weight, size) => `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;
  const write = (text, x, y, { size, weight = 400, color = '#fff', align = 'start', max }) => {
    Object.assign(c, { font: font(weight, size), fillStyle: color, textAlign: align, textBaseline: 'alphabetic', direction: L.dir });
    let t = text;
    if (max && c.measureText(t).width > max) { while (t.length > 1 && c.measureText(`${t}…`).width > max) t = t.slice(0, -1).trimEnd(); t += '…'; }
    c.fillText(t, from(x), y);
    return c.measureText(t).width;
  };
  const fits = (text, size, max) => { c.font = font(400, size); return c.measureText(text).width <= max; };
  c.fillStyle = '#150d2c';
  c.fillRect(0, 0, W, H);
  write(title, EDGE, 98, { size: 54, weight: 700 });
  const strong = write(L.weight(total), EDGE, 148, { size: 30, weight: 600, color: '#ffc53d' });
  if (slower) write(L.heat.slower(slower), EDGE + strong + 11, 148, { size: 30, color: '#b7aed4' });

  const mapW = W - 2 * EDGE;
  const mapH = 410;
  const items = exts.map((e) => ({ e, value: Math.max(e.mb, total / 90, 6) }));
  for (const b of tile(items, mapW, mapH)) {
    const [x, y, w, h] = [EDGE + b.x, 180 + b.y, b.w - GAP, b.h - GAP];
    const { name, mb, ms = 0 } = b.e;
    c.fillStyle = heat(ms);
    c.beginPath();
    c.roundRect(from(x, w), y, w, h, 14);
    c.fill();
    if (w < 64 || h < 38) continue;
    const color = ms > 105 ? '#0d0304' : '#fff';
    const size = w > 200 && h > 130 ? 25 : w > 110 ? 20 : 16;
    const lines = [[name, 600], ...(h > 62 ? [[L.weight(mb), 400]] : []), ...(h > 92 && ms >= NOTICEABLE ? [[`+${L.seconds(ms)}`, 400]] : [])]
      .filter(([text], i) => !i || fits(text, size, w - 26));
    lines.forEach(([text, weight], i) => write(text, x + 14, y + h - 14 - (lines.length - 1 - i) * size * 1.25, { size, weight, color, max: w - 26 }));
  }
  const mascot = new Image();
  mascot.src = 'icons/128.png';
  await mascot.decode();
  const wide = write(NAME, W - EDGE, 645, { size: 28, weight: 700, align: 'end' });
  c.drawImage(mascot, from(W - EDGE - wide - 62, 52), 609, 52, 52);

  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${NAME.toLowerCase()}.png`;
  link.click();
}
