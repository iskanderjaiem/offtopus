// What a colour says can be told apart from what is around it, in light and in dark mode.
// 3 for a switch or an icon, 4.5 for a text: https://www.w3.org/TR/WCAG22/#contrast-minimum
import { readFileSync } from 'node:fs';
import { COLORS } from '../js/classify.js';

const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');
// Either one colour for both, or light-dark(one, the other).
const COLOR = /--([\w-]+): (?:light-dark\((#[0-9a-f]{3,8}), (#[0-9a-f]{3,8})\)|(#[0-9a-f]{3,8}))/g;
const found = [...css.match(/^:root \{([^}]*)\}/m)[1].matchAll(COLOR)];
const light = Object.fromEntries(found.map(([, name, a, , both]) => [name, a || both]));
const dark = Object.fromEntries(found.map(([, name, , b, both]) => [name, b || both]));

const parts = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => c + c) : hex.slice(1).match(/../g)).slice(0, 3);
const luminance = (hex) => {
  const [r, g, b] = parts(hex).map((c) => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [top, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (top + 0.05) / (low + 0.05);
};

let n = 0;
let failed = 0;
const ok = (value, least, what) => {
  n++;
  if (!(value >= least)) {
    failed++;
    console.log('FAILED', `${what}: ${value.toFixed(2)}, at least ${least} expected`);
  }
};
for (const [theme, c] of Object.entries({ light, dark })) {
  for (const color of COLORS) ok(contrast(c[color], c.card), 3, `${theme}, a ${color} switch on its tile`);
  ok(contrast(c.off, c.card), 3, `${theme}, a switch that is off`);
  ok(contrast('#ffffff', c.off), 3, `${theme}, the knob of a switch that is off`);
  for (const text of ['ink', 'soft', 'alert']) ok(contrast(c[text], c.card), 4.5, `${theme}, ${text} text on a tile`);
  for (const text of ['ink', 'soft']) ok(contrast(c[text], c.bg), 4.5, `${theme}, ${text} text on the background`);
  for (const back of ['bg', 'card']) ok(contrast(c.bleu, c[back]), 3, `${theme}, the keyboard focus on ${back}`);
}
console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
