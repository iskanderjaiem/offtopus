// Giving an order in Spanish, typed or spoken. Everything is compared without accents or punctuation.

const NUMBERS = { un: 1, una: 1, uno: 1, 'un par de': 2, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, 'cuarenta y cinco': 45, cincuenta: 50, sesenta: 60, noventa: 90 };
const N = `\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}`;
const num = (w) => (w === undefined ? 0 : NUMBERS[w] ?? Number(w));

// “apaga”, “apagar”, “apágalo”, “no apagues”
const verb = (stem, soft = stem) => `(?:${stem}(?:a|as|ar|ad)|${soft}(?:e|es|en))(?:me|l[oa]s?)?`;
const LEAVE = '(?:dej(?:a|ar|e|es)|mant(?:en|ener|enga|engas))';

export default {
  // What people may call each group
  alias: {
    adblock: ['antianuncios', 'anti anuncios', 'antianuncio', 'anti anuncio', 'bloqueador', 'bloqueadores', 'bloqueador de anuncios', 'bloqueadores de anuncios', 'bloqueador de publicidad', 'bloqueadores de publicidad', 'antipublicidad', 'anti publicidad', 'adblock', 'adblocks', 'ad block', 'adblocker', 'adblockers', 'anuncios', 'anuncio', 'publicidad', 'cookies', 'rastreadores', 'privacidad', 'popups', 'pop ups', 'ventanas emergentes'],
    productivity: ['productividad', 'organizacion', 'oficina', 'notas', 'pestanas', 'capturas', 'capturas de pantalla'],
    cashback: ['cashback', 'cashbacks', 'cash back', 'cupon', 'cupones', 'codigo promocional', 'codigos promocionales', 'codigos', 'promo', 'promos', 'promociones', 'descuento', 'descuentos', 'ofertas', 'reembolso', 'reembolsos', 'compras', 'rebajas'],
    writing: ['traduccion', 'traducciones', 'traductor', 'traductores', 'idioma', 'idiomas', 'escritura', 'redaccion', 'ortografia', 'corrector', 'correctores', 'gramatica'],
    ai: ['ia', 'i a', 'ai', 'inteligencia artificial', 'chatbot', 'chatbots', 'asistente', 'asistentes'],
    media: ['video', 'videos', 'video y sonido', 'musica', 'sonido', 'audio', 'multimedia', 'youtube', 'streaming', 'pelicula', 'peliculas'],
    social: ['redes', 'red social', 'redes sociales', 'social', 'mensajeria', 'chats'],
    games: ['juego', 'juegos', 'videojuego', 'videojuegos', 'gaming'],
    security: ['contrasena', 'contrasenas', 'clave', 'claves', 'gestor de contrasenas', 'gestores de contrasenas', 'password', 'passwords', 'seguridad', 'antivirus', 'proteccion'],
    crypto: ['cripto', 'criptos', 'crypto', 'criptomoneda', 'criptomonedas', 'cripto monedas', 'bitcoin', 'wallet', 'wallets', 'billetera', 'billeteras', 'cartera', 'carteras', 'monedero', 'monederos', 'web3', 'web 3', 'blockchain', 'nft'],
    vpn: ['vpn', 'vpns', 'v p n', 'uve pe ene', 'proxy', 'proxies', 'red privada'],
    dev: ['dev', 'devs', 'desarrollo', 'desarrollador', 'desarrolladores', 'programacion', 'devtools', 'depuracion'],
    marketing: ['marketing', 'seo', 'mercadotecnia', 'posicionamiento', 'analitica', 'linkedin', 'ventas'],
    look: ['apariencia', 'aspecto', 'tema', 'temas', 'modo oscuro', 'modo noche', 'dark mode', 'personalizacion', 'nueva pestana'],
    other: ['otra', 'otras', 'otros', 'resto', 'varios', 'demas'],
  },

  off: `${LEAVE} (?:apagad|desactivad|deshabilitad)[oa]s?|pon(?:er|ga|gas)? en (?:pausa|reposo)|${verb('apag', 'apagu')}|${verb('desactiv')}|${verb('deshabilit')}|${verb('quit')}|${verb('cort')}|${verb('paus')}|${verb('silenci')}|${verb('ocult')}|deten(?:er|ga|lo|la|los|las)?|cierr(?:a|e|es)|cerrar|suspend(?:e|er|a|as)|desconect(?:a|ar|e|es)|(?<!.)parar?`,
  on: `vuelv(?:e|a) a (?:encender|activar|prender|poner|usar)(?:l[oa]s?)?|(?:enciend(?:e|es|a|as|an)|encend(?:er|ed)|prend(?:e|er|a|as|an))(?:me|l[oa]s?)?(?: otra vez| de nuevo)?|(?:re)?${verb('activ')}(?: otra vez| de nuevo)?|(?:re)?${verb('habilit')}|${verb('us')}|${verb('utiliz', 'utilic')}|${verb('conect')}|${verb('lanz', 'lanc')}|inici(?:a|ar|e|es)|arran(?:ca|car|que|ques)|despiert(?:a|e)|despertar|reanud(?:a|ar|e)|restaur(?:a|ar|e)|recuper(?:a|ar|e)|permit(?:e|ir|a|as)|abr(?:e|ir|a|as)|anad(?:e|ir|a|as)|pon(?:er|ga|gas|me)?|${LEAVE}`,
  keep: `${LEAVE} (?:solo|solamente|unicamente|nada mas que)|(?:solo|solamente|unicamente) ${LEAVE}|qued(?:ate|arse|arme|ese) (?:solo|solamente|unicamente) con`,
  again: /^(?:vuelv|reactiv|rehabilit|reanud|restaur|recuper|despiert|despertar)| (?:otra vez|de nuevo)$/,
  undo: /^(?:deshaz\w*|deshacer|deshaga|deshacelo|cancela\w*$|anula\w*$|(?:vuelve|volver|ir) atras|atras|revierte|revertir|(?:dejalo|ponlo|dejar|deja|pon)(?: todo)? como (?:estaba|antes)|como (?:estaba|antes))\b/,
  except: /\b(?:excepto|salvo|menos|a excepcion de|pero no|aparte de|quitando)\b/,
  every: /\b(?:todo|toda|todos|todas|cada)\b/,
  extensions: /\bextensiones\b/,
  join: 'y',
  and: /\b(?:y|e|o|u|mas|luego|ademas de|asi como|junto con)\b/,
  articles: /^(?:(?:el|la|los|las|un|una|unos|unas|mis?|todos?|todas?|del?|extension|extensiones) )+/g,
  filler: /\b(?:por favor|el|la|los|las|lo|un|una|unos|unas|mis?|tus?|sus?|este|esta|estos|estas|ese|esa|esos|esas|todos?|todas?|cada|del?|al?|en|para|por|con|sobre|extension|extensiones|complementos?|plugins?|herramientas?|cosas?|grupos?|categorias?|tipos?|relacionad[oa]s?|gracias|ahora|ya|mismo|ok|vale|bueno|pues|eh|oye|hola|me|puedes|podrias|quiero(?: que)?|encendid[oa]s?|activad[oa]s?|activ[oa]s|otra vez|de nuevo|completamente)\b/g,

  // A place: “en este sitio”, “aquí”, or an address
  here: '(?:(?:en|para|por|de) )?(?:este|esta) (?:sitio|pagina|web|tienda|pestana)(?: web)?|aqui',
  onSite: (label) => `en (?:(?:el sitio|la web|la pagina) (?:de )?)?${label}(?: (?:com|es|net|org|io|mx|ar))?`,
  address: /\b(?:en\s+)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
  named: /\ben (?:(?:el sitio|la web|la pagina) (?:de )?)?((?!este |esta |el |la |los |las |mis? |tod[oa]s? |una? |pausa\b|modo\b)[a-z0-9]{3,})\b/,
  always: /\b(?:siempre|todo el tiempo|cada vez|automaticamente|sistematicamente)\b/g,
  only: /\b(?:solo|solamente|unicamente|nada mas)\b/g,
  never: /\b(?:nunca(?: mas)?|jamas)\b/g,
  without: /^(?:sin|no|ningun[ao]?)\b/,
  stopDoing: /\b(?:(?:deja|dejar|deje|para|parar) de|no) (?:enciend\w*|encend\w*|prend\w*|activ\w*|us\w*|utili\w*|pon\w*)\b/,
  offWord: 'apaga', onWord: 'enciende',

  // “durante diez minutos” is a duration, “dentro de diez minutos” a delay
  lead: '(?:en|dentro de|despues de|tras|por|durante) (?:otr[oa]s? |los proximos |las proximas )?',
  later: /^(?:en|dentro de|despues de|tras) /,
  durations: [
    [/\b(?:una )?media hora\b/, () => 30],
    [/\b(?:un )?cuarto de hora\b/, () => 15],
    [/\b(?:tres|3) cuartos de hora\b/, () => 45],
    [new RegExp(`\\b(${N}) ?(?:h|horas?) y media\\b`), (m) => num(m[1]) * 60 + 30],
    [new RegExp(`\\b(${N}) ?(?:h|horas?) y cuarto\\b`), (m) => num(m[1]) * 60 + 15],
    [new RegExp(`\\b(${N}) ?(?:h|horas?)(?: (?:y |con )?(${N}) ?(?:min|minutos?))?\\b`), (m) => num(m[1]) * 60 + num(m[2])],
    [/\b(\d+) ?h ?(\d+)\b/, (m) => num(m[1]) * 60 + num(m[2])],
    [new RegExp(`\\b(${N}) ?(?:min|minutos?)\\b`), (m) => num(m[1])],
    [new RegExp(`\\b(${N}) ?dias?\\b`), (m) => num(m[1]) * 1440],
    [new RegExp(`\\b(${N}) ?semanas?\\b`), (m) => num(m[1]) * 10080],
  ],

  // “pon el antianuncios en pausa” becomes “apaga el antianuncios”, “deja la VPN apagada” “deja apagada la VPN”
  prepare: (s) => s
    .replace(/\ba paga\b/g, 'apaga').replace(/\bdes activa/g, 'desactiva')
    .replace(/\bpon(?:er|ga|gas)? (?!en )(.+?) en (?:pausa|reposo)\b/g, 'apaga $1')
    .replace(new RegExp(`\\b(${LEAVE}) (?!apagad|desactivad|encendid|activad|solo\\b|de\\b)(.+?) ((?:apagad|desactivad|encendid|activad)[oa]s?)\\b`, 'g'), '$1 $3 $2')
    .replace(/\b(enciende|encender|prende|prender|activa|activar) (.+?) (otra vez|de nuevo)\b/g, '$1 $3 $2'),

  // Brings together what sounds alike: “guidilo” and “Widilo”
  sound: (s) => s.replace(/ /g, '')
    .replace(/g?u(?=[aeio])|w/g, 'u').replace(/ph/g, 'f').replace(/ch/g, 'x').replace(/ll/g, 'i').replace(/y/g, 'i').replace(/v/g, 'b')
    .replace(/qu|ck|q/g, 'k').replace(/c(?=[ei])|z/g, 's').replace(/c/g, 'k').replace(/g(?=[ei])/g, 'j')
    .replace(/ee|ea/g, 'i').replace(/oo|ou/g, 'u').replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/[se]+$/, ''),

  mode: {
    alias: { work: ['oficina', 'trabajar', 'curro'], shopping: ['compra', 'comprar', 'shopping', 'tiendas'], eco: ['ecologico', 'economico', 'ahorro', 'bateria'] },
    word: /\b(?:modos?|perfil(?:es)?)\b|\bvuelve? a la normalidad\b|\bvolver a la normalidad\b/,
    leave: /\b(?:sal|salir|salte|salgo|quita\w*|termina\w*|acaba\w*|apaga\w*|desactiva\w*|cierra|deja|dejar|cancela\w*|fin)\b.*\b(?:modo|perfil)\b|\b(?:modo|perfil) (?:normal|habitual|por defecto|predeterminado)\b|\b(?:ningun|sin) (?:modo|perfil)\b|\bv(?:ue|o)lver? a la normalidad\b|\bvuelve a la normalidad\b/,
    save: /\b(?:guarda\w*|crea\w*|anad\w*|nuevo|memoriza\w*|recuerda\w*|haz|hacer)\b.*\b(?:modo|perfil)\b/,
    extra: /\b(?:modos?|perfil(?:es)?|pasa\w*|cambia\w*|ve|vete|ir|entra\w*|elige|escoge|ponte|vuelve|volver|llamado|nombre|como)\b/g,
    nameIn: (raw) => /(?:modo|perfil)\s+(?:(?:llamado|con el nombre(?: de)?)\s+)?(.+)$/i.exec(raw)?.[1],
  },
  hunt: /\b(?:pagina|sitio|web|esto)\b.*\b(?:rot[oa]s?|rompe\w*|falla\w*|estropead[oa]s?|no (?:funciona|carga|va|anda|abre)\w*|(?:funciona|va|anda) mal)\b|\b(?:encuentra|encontrar|busca|buscar) (?:al |a la |la |el )?(?:culpable|responsable)\b|\b(?:que|cual) extension (?:rompe|bloquea|estropea)\b|\bquien (?:rompe|estropea)\b/,
  // Questions, answered with a list. The first one that matches wins.
  ask: {
    history: /^(?:(?:muestra\w*|abre\w*|abrir|ver|ensena\w*) )?(?:el |mi )?historial$|^que (?:ha pasado|paso|ha cambiado|cambio)\b/,
    here: /^(?:que|cuales?|quien(?:es)?)\b.*\b(?:aqui|(?:esta|la) pagina|(?:este|el) sitio|esta web|esta pestana)$|^en (?:esta pagina|este sitio)$/,
    reads: /^(?:que|cuales?|quien(?:es)?)\b(?=.*\b(?:lee[nr]?|ven?|ver|espian?|accede[nr]?)\b)(?=.*\b(?:todo|todos|todas|cada pagina)\b)/,
    fresh: /^(?:que hay de nuevo|novedades|que novedades)\b|^(?:que|cuales?)\b.*\b(?:nuev[oa]s?|recientes?|recientemente|instalad[oa]s?|actualizad[oa]s?|actualizado)\b|^(?:las )?(?:nuevas|ultimas|recientes)(?: extensiones)?$/,
    off: /^(?:que|cuales?|muestra\w*|lista\w*|ensena\w*|ver)\b.*\b(?:apagad[oa]s?|desactivad[oa]s?|inactiv[oa]s?|dormid[oa]s?)$/,
    on: /^(?:que|cuales?|muestra\w*|lista\w*|ensena\w*|ver)\b.*\b(?:encendid[oa]s?|activad[oa]s?|activ[oa]s?|funcionando|en marcha)$/,
  },
  weigh: /\bpes(?:a|ar|e)\b|\b(?:quien|que|cual)(?: extension)?(?: (?:se|me|esta|es|la|que))* (?:come|comiendo|consume|consumiendo|gasta|ocupa|usa|ralentiza|frena)\b/,
};
