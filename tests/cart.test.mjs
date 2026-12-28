import { CART_URL, covers, stageOf, shopOf, offer, partsOf, stillThere } from '../js/cart.js';
const re = new RegExp(CART_URL.replace('(?i)', ''), 'i');
const carts = [
  'https://www.amazon.fr/gp/cart/view.html?ref_=nav_cart',
  'https://www.amazon.fr/cart?x=1',
  'https://www.fnac.com/basket',
  'https://www.cdiscount.com/Order/Basket.html',
  'https://www.zalando.fr/cart/',
  'https://www.zalando.fr/checkout/confirm',
  'https://boutique.fr/panier',
  'https://boutique.fr/panier/',
  'https://boutique.fr/fr/panier?action=show',
  'https://maboutique.com/checkouts/cn/abc123/information',
  'https://shop.exemple.com/cart',
  'https://cart.payments.ebay.fr/',
  'https://shoppingcart.aliexpress.com/',
  'https://www.aliexpress.com/p/shoppingcart/index.html',
  'https://www.asos.com/fr/bag',
  'https://www.magasin.fr/checkout/cart/',
  'https://secure.magasin.fr/orderpipe/delivery',
  'https://www.hotel.fr/paiement',
  'https://www.decathlon.fr/checkout/cart#livraison',
  'https://www.leclerc.fr/mon-panier',
  'https://www.exemple.co.uk/basket/view',
  'https://www.laden.de/warenkorb',
  'https://www.laden.de/kasse/adresse',
  'https://www.tienda.es/carrito/',
  'https://www.tienda.es/compra/pago',
  'https://www.loja.com.br/carrinho',
  'https://sacola.loja.com.br/',
  'https://www.negozio.it/carrello?passo=1',
  'https://www.negozio.it/pagamento',
  'https://www.winkel.nl/winkelwagen',
  'https://www.winkel.nl/nl/afrekenen/',
  'https://www.butik.se/varukorgen',
  'https://www.butik.se/kassa',
  'https://www.butikk.no/handlekurv',
  'https://www.kauppa.fi/ostoskori',
  'https://sklep.pl/koszyk',
  'https://www.obchod.cz/kosik',
  'https://www.kosik.cz/pokladna',
  'https://www.bolt.hu/kosar',
  'https://www.magazin.ro/cos-cumparaturi',
  'https://www.magaza.com.tr/sepetim',
  'https://toko.co.id/keranjang',
  'https://cuahang.vn/gio-hang',
  'https://magazin.ru/personal/korzina/',
];
const others = [
  'https://www.cdiscount.com/informatique/ordinateurs-pc-portables/',
  'https://github.com/actions/checkout',
  'https://docs.stripe.com/payments/checkout',
  'https://www.youtube.com/watch?v=cart',
  'https://fr.wikipedia.org/wiki/Panier',
  'https://www.lemonde.fr/article/cartable',
  'https://www.exemple.fr/produits/sac-a-dos',
  'https://www.maps.fr/carte',
  'https://www.exemple.fr/?q=panier',
  'https://developer.apple.com/payment',
  'https://www.handbags.com/',
  'https://www.exemple.fr/descartes',
  'https://www.beispiel.de/kassel',
  'https://www.ejemplo.es/pagos-y-envios',
  'https://www.esempio.it/carrelloni',
  'http://localhost:3000/cart',
  'https://www.basketball.fr/equipes',
  'https://www.kosik.cz/ovoce',
  'https://www.basket.com/news',
  'https://www.sepet.com.tr/',
  'https://www.cos.com/en/women',
];
let failed = 0;
for (const u of carts) {
  const s = stageOf(u),
    r = re.test(u);
  if (!s || !r) {
    failed++;
    console.log('missed', u, s, r);
  }
}
for (const u of others) {
  const s = stageOf(u);
  if (s && re.test(u)) {
    failed++;
    console.log('not a cart', u, s);
  }
}
const shops = ['https://cart.payments.ebay.fr/', 'https://www.amazon.co.uk/cart', 'https://boutique.fr/panier', 'https://secure.shop.com/x']
  .map(shopOf)
  .join(' ');
if (shops !== 'ebay.fr amazon.co.uk boutique.fr shop.com') {
  failed++;
  console.log('shops', shops);
}
const ex = (on) => [
  { id: 'w', enabled: on[0], mayEnable: true },
  { id: 'i', enabled: on[1], mayEnable: true },
];
const now = Date.now();
const o = (on, shops = {}, asked = {}) =>
  offer({ shop: 'b.fr', shops, asked, watched: ['w', 'i'], exts: ex(on), now }).join(',') || 'nothing';
const cases = [
  [o([0, 0]), 'w,i'],
  [o([0, 1]), 'nothing'],
  [o([0, 1], { 'b.fr': { ids: ['w'] } }), 'w'],
  [o([1, 0], { 'b.fr': { ids: ['w'] } }), 'nothing'],
  [o([0, 0], { 'b.fr': { never: true } }), 'nothing'],
  [o([0, 0], {}, { 'b.fr': now - 1000 }), 'nothing'],
];
for (const [got, want] of cases)
  if (got !== want) {
    failed++;
    console.log(`expected ${want}, got ${got}`);
  }
// A rule for a whole site, or for one part of it
const places = [
  ['https://github.com/offtopus/issues', 'github.com', true],
  ['https://gist.github.com/x', 'github.com', true],
  ['https://notgithub.com/', 'github.com', false],
  ['https://github.com/offtopus', 'github.com/offtopus', true],
  ['https://github.com/offtopus/issues?q=1', 'github.com/offtopus', true],
  ['https://github.com/offtopus-fan', 'github.com/offtopus', false],
  ['https://github.com/', 'github.com/offtopus', false],
  ['https://www.github.com/offtopus/', 'github.com/offtopus', true],
  ['chrome://extensions', 'github.com/offtopus', false],
  ['not an address', 'github.com', false],
];
for (const [url, site, want] of places)
  if (covers(url, site) !== want) {
    failed++;
    console.log(`${site} should ${want ? '' : 'not '}cover ${url}`);
  }
const parts = [
  ['https://www.github.com/offtopus/app/issues/12', 'github.com github.com/offtopus github.com/offtopus/app'],
  ['https://github.com/', 'github.com'],
  [`https://example.com/${'x'.repeat(60)}/a`, 'example.com'],
  ['chrome://extensions', 'extensions'],
];
for (const [url, want] of parts)
  if (partsOf(url).join(' ') !== want) {
    failed++;
    console.log(`expected ${want}, got ${partsOf(url).join(' ')}`);
  }
// The tab where the offer was made may have gone elsewhere since.
const cart = { shop: 'shop.com', tabId: 7, at: 1000, opened: 1000 };
const visits = [
  [{ id: 7, url: 'https://www.shop.com/cart' }, 60000, true],
  [{ id: 7, url: 'https://www.shop.com/checkout/address' }, 60000, true],
  [{ id: 7, url: 'https://mail.google.com/mail/u/0/' }, 3000, false],
  [{ id: 7, url: 'https://www.shop.com/kettles' }, 3000, false],
  [{ id: 7, url: 'https://www.other.com/cart' }, 3000, false],
  [{ id: 8, url: 'https://www.shop.com/cart' }, 3000, false],
  [{ id: 7, url: 'https://www.shop.com/cart' }, 1300000, false],
  [{ id: 7, url: '' }, 3000, true],
  [{ id: 7, url: '' }, 60000, false],
];
for (const [tab, now, want] of visits)
  if (stillThere(cart, tab, now) !== want) {
    failed++;
    console.log(`the offer should ${want ? '' : 'not '}show on ${tab.url || 'an unknown page'} in tab ${tab.id}`);
  }
if (stillThere(null, { id: 7, url: 'https://www.shop.com/cart' }, 0)) failed++;
const total = carts.length + others.length + 1 + cases.length + places.length + parts.length + visits.length + 1;
console.log(`${total - failed} of ${total} correct`);
if (failed) process.exitCode = 1;
