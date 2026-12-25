// Recognises a cart or a checkout from its address, without ever reading the page.

// Evaluated by Chrome itself: the service worker only wakes up if this expression matches.
const WORDS = 'cart|carts|shopping-?cart|basket|mybasket|bag|panier|monpanier|caddie|checkout|checkouts|orderpipe|payment|paiement|caisse';
export const CART_URL = `(?i)^https?://([^/?#]*[./-])?((${WORDS})[./-][^?#]*|[^/?#]*/([^?#]*[/._-])?(${WORDS})([/._?#-].*)?)$`;

const PAY = /(^|[/._-])(checkouts?|orderpipe|payment|paiement|caisse)([/._?#-]|$)/;
const CART = /(^|[/._-])(carts?|shopping-?cart|basket|mybasket|bag|panier|monpanier|caddie)([/._?#-]|$)/;

// These words mean something else there (git checkout, the docs of a payment API).
const NOT_SHOPS = /(^|\.)(github|gitlab|bitbucket|stackoverflow|stripe|paypal|google|notion|atlassian|figma|wikipedia|youtube|reddit|npmjs|readthedocs)\.|^(docs?|developers?|dev|help|support|api|admin|blog|localhost)(\.|:|$)/;

export function stageOf(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || NOT_SHOPS.test(u.host)) return null;
  const where = `${u.hostname}${u.pathname}`.toLowerCase();
  if (CART.test(where)) return 'cart';
  return PAY.test(where) ? 'payment' : null;
}

export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const isOn = (host, site) => host === site || host.endsWith(`.${site}`);

// cart.payments.boutique.fr and www.boutique.fr are the same shop.
export function shopOf(url) {
  const parts = new URL(url).hostname.split('.');
  if (parts.length < 3) return parts.join('.');
  const second = parts.at(-2);
  const size = second.length <= 3 && /^(co|com|net|org|gov|ac|asso)$/.test(second) ? 3 : 2;
  return parts.slice(-size).join('.');
}

// Is there something to offer here, and what?
export function offer({ shop, shops, asked, watched, exts, now }) {
  const memory = shops[shop];
  if (memory?.never || now - (asked[shop] || 0) < 6 * 3600000) return [];
  const byId = new Map(exts.map((e) => [e.id, e]));
  const known = watched.filter((id) => byId.has(id));
  const usual = (memory?.ids || []).filter((id) => known.includes(id));
  const off = (id) => !byId.get(id).enabled && byId.get(id).mayEnable !== false;
  // Known shop: its regulars. Otherwise the whole group, unless one of them is already on.
  if (usual.length) return usual.some(off) ? known.filter(off) : [];
  return known.some((id) => byId.get(id).enabled) ? [] : known.filter(off);
}
