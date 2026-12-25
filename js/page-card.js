// The question asked in the page during a hunt, and only then. Chrome copies this function into the
// page: it can only use what it is given.

export function pageCard({ title, text, yes, no, stop, loading, lang, art }) {
  document.querySelector('offtopus-card')?.remove();
  const host = document.createElement('offtopus-card');
  host.style.cssText = 'all:initial;position:fixed;inset:auto 20px 20px auto;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647';
  const root = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    .card { box-sizing: border-box; width: 324px; padding: 18px; border-radius: 20px; background: #150d2c; color: #fff; font: 14px/1.4 system-ui, sans-serif; box-shadow: 0 0 0 1px #ffffff24, 0 18px 50px #0008; }
    svg { display: block; width: 46px; height: 46px; margin: -2px 0 8px; margin-inline-start: -3px; }
    b { display: block; font-size: 20px; line-height: 1.2; letter-spacing: -.01em; }
    p { margin: 5px 0 15px; color: #cdc5e6; }
    .choices { display: grid; gap: 7px; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .choices button { height: 42px; border-radius: 12px; font-weight: 600; text-align: center; background: #ffffff1f; }
    .choices button:hover { background: #ffffff33; }
    .choices .yes { background: #ffc53d; color: #2a1405; }
    .choices .yes:hover { background: #ffd163; }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    .stop { position: absolute; top: 14px; inset-inline-end: 14px; padding: 4px 8px; border-radius: 8px; color: #b7aed4; font-size: 13px; }
    .stop:hover { background: #ffffff26; color: #fff; }
  `);
  root.adoptedStyleSheets = [sheet];
  const add = (parent, tag, name, words, act) => {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (words) el.textContent = words;
    if (act) { el.type = 'button'; el.addEventListener('click', act); }
    parent.append(el);
    return el;
  };
  const card = add(root, 'div', 'card');
  card.lang = lang;
  card.dir = /^(ar|he)/.test(lang) ? 'rtl' : 'ltr';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', title);
  const NS = 'http://www.w3.org/2000/svg';
  const mascot = document.createElementNS(NS, 'svg');
  mascot.setAttribute('viewBox', '0 0 96 96');
  for (const shape of art) {
    const path = document.createElementNS(NS, 'path');
    for (const [name, value] of Object.entries({ fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...shape })) path.setAttribute(name, value);
    mascot.append(path);
  }
  card.append(mascot);
  const send = (message) => (event) => {
    if (!event.isTrusted) return; // only a real click, never a script of the page
    card.replaceChildren(mascot);
    add(card, 'b', '', loading);
    chrome.runtime.sendMessage(message);
  };
  add(card, 'b', '', title);
  add(card, 'p', '', text);
  const choices = add(card, 'div', 'choices');
  add(choices, 'button', 'yes', yes, send({ type: 'hunt-answer', works: true }));
  add(choices, 'button', '', no, send({ type: 'hunt-answer', works: false }));
  add(card, 'button', 'stop', stop, send({ type: 'hunt-stop' }));
  document.documentElement.append(host);
  // On top of everything, even a dialog opened by the site.
  try { host.popover = 'manual'; host.showPopover(); } catch { /* the display order will do */ }
}

// The mascot, stroke by stroke: some pages do not allow an image from elsewhere.
const ORANGE = '#f2663a';
const NIGHT = '#170e31';
const arm = (d) => ({ d, stroke: ORANGE, 'stroke-width': 10.5 });
export const MASCOT = [
  arm('M34 50C30 70 12 72 9 58C7.5 50 16 47 18.5 53'), arm('M43 56C43 78 32 90 19 86C12 83 15 75 21 77'),
  arm('M62 50C66 70 84 72 87 58C88.5 50 80 47 77.5 53'), arm('M53 56C53 78 64 90 77 86C84 83 81 75 75 77'),
  { d: 'M48 5C67 5 77 19 77 35C77 50 66 62 48 62C30 62 19 50 19 35C19 19 29 5 48 5Z', fill: ORANGE },
  { d: 'M29.5 35.5Q37 44 44.5 35.5', stroke: NIGHT, 'stroke-width': 5 },
  { d: 'M60.5 35h.01', stroke: '#fff', 'stroke-width': 19.2 }, { d: 'M61.8 35.8h.01', stroke: NIGHT, 'stroke-width': 10.8 },
];
