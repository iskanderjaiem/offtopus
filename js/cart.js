// Recognises a cart or a checkout from its address, without ever reading the page.

// Evaluated by Chrome itself: the service worker only wakes up if this expression matches.
const CARTS = 'carts?|shopping-?cart|basket|mybasket|bag|panier|monpanier|caddie|warenkorb|carrito|cesta|carrinho|sacola|carrello'
  + '|winkelwagen(?:tje)?|winkelmand(?:je)?|varukorg(?:en)?|kundvagn|kurv|indko(?:be|b)skurv|handle(?:kurv|vogn)|ostoskori|koszyk|kosik|kosar|cosul(?:-meu)?|cos-(?:de-)?cumparaturi|sepet(?:im)?|kalathi|keranjang|gio-hang|korzina|koshyk';
const PAYS = 'checkouts?|orderpipe|payment|paiement|caisse|kasse|pago|pagamento|finalizar-compra'
  + '|afrekenen|kassan?|kassen|pokladna|penztar|finalizare-comanda|thanh-toan|oformlenie-zakaza';
const WORDS = `${CARTS}|${PAYS}`;
export const CART_URL = `(?i)^https?://([^/?#]*[./-])?((${WORDS})[./-][^?#]*|[^/?#]*/([^?#]*[/._-])?(${WORDS})([/._?#-].*)?)$`;

const PAY = new RegExp(`(^|[/._-])(${PAYS})([/._?#-]|$)`);
const CART = new RegExp(`(^|[/._-])(${CARTS})([/._?#-]|$)`);

// These words mean something else there (git checkout, the docs of a payment API).
const NOT_SHOPS = /(^|\.)(github|gitlab|bitbucket|stackoverflow|stripe|paypal|google|notion|atlassian|figma|wikipedia|youtube|reddit|npmjs|readthedocs)\.|^(docs?|developers?|dev|help|support|api|admin|blog|localhost)(\.|:|$)/;

export function stageOf(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || NOT_SHOPS.test(u.host)) return null;
  // “cart.shop.com” is a cart, “basket.com” may sell anything.
  const where = `${u.hostname.slice(0, -shopOf(url).length)}${u.pathname}`.toLowerCase();
  if (CART.test(where)) return 'cart';
  return PAY.test(where) ? 'payment' : null;
}

export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const isOn = (host, site) => host === site || host.endsWith(`.${site}`);
// A rule can be about one part of a site: “github.com/offtopus” is only for the pages under that address.
export function covers(url, site) {
  const [host, ...part] = site.split('/');
  if (!isOn(hostOf(url), host)) return false;
  return !part.length || `${new URL(url).pathname}/`.startsWith(`/${part.join('/')}/`);
}
// The site of a page, then narrower and narrower parts of it.
export function partsOf(url) {
  const host = hostOf(url);
  const steps = host ? new URL(url).pathname.split('/').filter(Boolean).filter((s, i, all) => all.slice(0, i + 1).every((x) => x.length <= 40)).slice(0, 2) : [];
  return steps.reduce((all, step) => [...all, `${all.at(-1)}/${step}`], host ? [host] : []);
}

// cart.payments.boutique.fr and www.boutique.fr are the same shop.
export function shopOf(url) {
  const parts = new URL(url).hostname.split('.');
  if (parts.length < 3) return parts.join('.');
  const second = parts.at(-2);
  const size = second.length <= 3 && /^(co|com|net|org|gov|ac|asso)$/.test(second) ? 3 : 2;
  return parts.slice(-size).join('.');
}

// Is this tab still in the cart the offer was made for? The same tab may have gone elsewhere since. A
// popup that opened by itself cannot read the address: it has only just been checked.
export const stillThere = (cart, { id, url }, now) => cart?.tabId === id && now - cart.at < 1200000
  && (url ? Boolean(stageOf(url)) && shopOf(url) === cart.shop : now - (cart.opened || 0) < 5000);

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
