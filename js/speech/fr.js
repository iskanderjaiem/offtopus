// Giving an order in French, typed or spoken. Everything is compared without accents or punctuation.

const NUMBERS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, 'quarante cinq': 45, cinquante: 50, soixante: 60 };
const N = `\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}`;
const num = (w) => (w === undefined ? 0 : NUMBERS[w] ?? Number(w));

export default {
  // What people may call each group
  alias: {
    adblock: ['adblock', 'adblocks', 'adblocker', 'adblockers', 'adbloc', 'adblocs', 'bloqueur de pub', 'bloqueurs de pub', 'bloqueur de publicite', 'bloqueurs de publicite', 'bloqueurs de publicites', 'bloqueur', 'bloqueurs', 'anti pub', 'anti pubs', 'pub', 'pubs', 'publicite', 'publicites', 'cookies', 'traceurs', 'vie privee'],
    productivity: ['productivite', 'organisation', 'bureautique', 'travail', 'boulot', 'notes', 'onglets', 'captures', 'captures d ecran'],
    cashback: ['cashback', 'cashbacks', 'cash back', 'cache back', 'cash bac', 'cache bac', 'cashbag', 'code promo', 'codes promo', 'codes promos', 'promo', 'promos', 'promotion', 'promotions', 'bon plan', 'bons plans', 'bons de reduction', 'reduction', 'reductions', 'reduc', 'reducs', 'coupon', 'coupons', 'shopping', 'achat', 'achats', 'remise', 'remises'],
    writing: ['traduction', 'traductions', 'traducteur', 'traducteurs', 'langue', 'langues', 'ecriture', 'redaction', 'orthographe', 'correcteur', 'correcteurs', 'grammaire'],
    ai: ['ia', 'i a', 'ai', 'a i', 'intelligence artificielle', 'intelligences artificielles', 'chatbot', 'chatbots', 'assistant', 'assistants'],
    media: ['video', 'videos', 'musique', 'musiques', 'audio', 'media', 'medias', 'youtube', 'streaming', 'film', 'films'],
    social: ['reseaux', 'reseau', 'reseaux sociaux', 'reseau social', 'social', 'messagerie', 'messageries', 'discussions'],
    games: ['jeu', 'jeux', 'jeu video', 'jeux video', 'jeux videos', 'gaming'],
    security: ['mot de passe', 'mots de passe', 'gestionnaire de mots de passe', 'gestionnaires de mots de passe', 'password', 'passwords', 'securite', 'antivirus', 'protection'],
    crypto: ['crypto', 'cryptos', 'cryptographie', 'cryptographies', 'cryptographique', 'cryptographiques', 'crypto monnaie', 'crypto monnaies', 'cryptomonnaie', 'cryptomonnaies', 'cripto', 'criptos', 'bitcoin', 'wallet', 'wallets', 'portefeuille', 'portefeuilles', 'web3', 'web 3', 'blockchain', 'nft'],
    vpn: ['vpn', 'vpns', 'v p n', 'proxy', 'proxys', 'proxies', 'reseau prive'],
    dev: ['developpement', 'developpeur', 'developpeurs', 'dev', 'devs', 'devtools', 'programmation', 'debug', 'debogage'],
    marketing: ['seo', 'marketing', 'referencement', 'prospection', 'linkedin', 'analytics'],
    look: ['apparence', 'apparences', 'theme', 'themes', 'mode sombre', 'dark mode', 'personnalisation', 'nouvel onglet'],
    other: ['autre', 'autres', 'divers', 'reste', 'inclassables'],
  },

  off: 'desacti\\w*|coupe[rsz]?|eteins|eteint|eteindre|eteignez|arrete[rsz]?|stoppe[rsz]?|stop|enleve[rsz]?|retire[rsz]?|ferme[rsz]?|vire[rsz]?|suspends?|suspendre|debranche[rsz]?|met[sz]? en (?:pause|veille)|disable|turn off|switch off',
  on: 'met(?:s|z|t|tre|tez)?|(?<!extensions? )(?:re ?)?activ\\w*|reactif|r?allume[rsz]?|remet[sz]?|remettre|remettez|relance[rsz]?|lance[rsz]?|demarre[rsz]?|redemarre[rsz]?|r?ebranche[rsz]?|branche[rsz]?|enable|turn on|switch on',
  keep: '(?:ne )?(?:garde|laisse)[rsz]? (?:que|seulement|uniquement|juste)',
  again: /^(re ?activ|reactif|rallume|remet|relance|redemarre|rebranche)/,
  undo: /^(annule[rsz]?|undo|(reviens|retour) en arriere|remet[sz]? comme avant|defais)\b/,
  except: /\b(?:sauf|a part|excepte|hormis|mais pas|except)\b/,
  every: /\b(tout|toute|toutes|tous|all|everything)\b/,
  extensions: /\bextensions\b/,
  join: 'et',
  and: /\b(?:et|ou|plus|puis|ainsi que|avec|and|or)\b/,
  articles: /^(?:(?:les?|la|des?|du|d|mes|mon|ma|toutes?|tous|extensions?) )+/g,
  filler: /\b(toutes?|tous|tout|les?|la|l|des?|du|d|un|une|mes|mon|ma|ces?|cette|cet|the|all|my|of|everything|extensions?|categories?|groupes?|types?|genres?|modules?|plugins?|outils?|trucs?|machins?|liees?|lies?|concernant|pour|sur|en|a|au|aux|moi|donc|alors|euh|bon|ok|stp|svp|merci|please|maintenant|completement|actives?|s il te plait|s il vous plait|tout de suite)\b/g,

  // A place: « sur ce site », « ici », or an address
  here: '(?:sur|dans|pour) (?:ce|cette|cet) (?:site|page|boutique|magasin|onglet)(?: web)?|(?:d )?ici',
  onSite: (label) => `sur (?:le site (?:de )?)?${label}(?: (?:fr|com|net|org|io))?`,
  address: /\b(?:sur\s+)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
  named: /\bsur (?:le site (?:de )?)?((?!ce |cette |les? |la |mes |tous |toutes |l )[a-z0-9]{3,})\b/,
  always: /\b(toujours|tout le temps|a chaque fois|systematiquement|automatiquement)\b/g,
  only: /\b(seulement|uniquement|rien que|juste)\b/g,
  never: /\b(?:plus )?jamais\b/g,
  without: /^(?:pas|sans|aucune?)\b/,
  stopDoing: /\b(?:arrete[rsz]? d |ne |n )(?:e )?(?:activ\w*|allume\w*|met\w*)(?: (?:plus|pas))?\b/,
  offWord: 'desactive', onWord: 'active',

  // « pendant dix minutes » is a duration, « dans dix minutes » a delay
  lead: '(?:dans|in|pendant|pour|durant|for) (?:encore )?',
  later: /^(dans|in) /,
  durations: [
    [/\b(?:une |1 )?demi(?:e)? heure\b/, () => 30],
    [/\b(?:un |1 )?quart d heure\b/, () => 15],
    [/\b(?:trois|3) quarts d heure\b/, () => 45],
    [new RegExp(`\\b(${N}) ?(?:h|heures?|hours?) et demie?\\b`), (m) => num(m[1]) * 60 + 30],
    [new RegExp(`\\b(${N}) ?(?:h|heures?|hours?)(?: ?(${N})(?: ?(?:min|mn|minutes?))?)?\\b`), (m) => num(m[1]) * 60 + num(m[2])],
    [new RegExp(`\\b(${N}) ?(?:min|mn|minutes?)\\b`), (m) => num(m[1])],
    [new RegExp(`\\b(${N}) ?(?:j|jours?|days?)\\b`), (m) => num(m[1]) * 1440],
  ],

  // Dictation sometimes splits « désactive » into « des actives » or « 10 actives »
  prepare: (s) => s.replace(/\b(?:des|dis|dix|10) (activ\w*)/g, 'des$1'),

  // Brings together what sounds alike: « ouidilo » and « Widilo »
  sound: (s) => s.replace(/ /g, '')
    .replace(/oui/g, 'wi').replace(/ou(?=[aeiy])/g, 'w')
    .replace(/ph/g, 'f').replace(/qu|ck|q/g, 'k').replace(/c(?=[^eiyh]|$)/g, 'k')
    .replace(/eau|au/g, 'o').replace(/ai|ei|ay|ey/g, 'e').replace(/y/g, 'i').replace(/z/g, 's')
    .replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/[stxe]+$/, ''),

  mode: {
    alias: { work: ['boulot', 'bureau'], shopping: ['achat', 'achats', 'courses'], eco: ['echo', 'economie', 'economique', 'batterie'] },
    word: /\b(?:modes?|profils?)\b|\bretour a la normale\b/,
    leave: /\b(?:quitte\w*|sors|sort|sortir|sortez|arrete\w*|desacti\w*|coupe\w*|eteins|termine\w*|fini\w*|enleve\w*|stop|plus de)\b.*\b(?:mode|profil)s?\b|\b(?:mode|profil) (?:normal|habituel|par defaut)\b|\b(?:aucun|sans) (?:mode|profil)\b|\bretour a la normale\b/,
    save: /\b(?:enregistr\w*|sauvegard\w*|cree\w*|ajout\w*|nouveau|memoris\w*|retiens)\b.*\b(?:mode|profil)\b/,
    extra: /\b(?:modes?|profils?|passe[rz]?|va|vas|bascule[rz]?|change[rz]?|utilise[rz]?|choisis|prends|revien[st]|retourne|sous|nom|appele|nomme|comme)\b/g,
    nameIn: (raw) => /(?:mode|profil)\s+(?:(?:appelé|nommé|sous le nom(?: de)?)\s+)?(.+)$/i.exec(raw)?.[1],
  },
  hunt: /\b(?:page|site|ca)\b.*\b(?:casse\w*|bug\w*|bogue\w*|plante\w*|(?:marche|fonctionne) (?:pas|plus|mal))\b|\bqui casse\b|\b(?:trouve\w*|cherche\w*) (?:le |la |l )?(?:coupable|fauti(?:f|ve))\b|\bquelle extension (?:casse|bloque|bug\w*)\b/,
  // Questions, answered with a list. The first one that matches wins.
  ask: {
    history: /^(?:(?:montre|ouvre|affiche|vois|voir)\w* )?(?:moi )?(?:l |mon )?historique$|^(?:qu est ce qui|que|qu) (?:s est|a) (?:il )?(?:passe|change)\b/,
    here: /^(?:qu est ce qui|qui|quelles?|lesquelles)\b.*\b(?:ici|(?:cette|la) page|ce site|cet onglet)$|^sur (?:cette page|ce site)$/,
    reads: /^(?:qui|quelles?|lesquelles)\b(?=.*\b(?:lit|lire|lisent|voit|voir|voient|acced\w*|espionn\w*)\b)(?=.*\b(?:tout|toutes|partout)\b)/,
    fresh: /^quoi de neuf\b|^(?:quelles?|lesquelles)\b.*\b(?:nouvelles?|recentes?|installees?|mises? a jour)\b|^(?:les )?(?:nouvelles|dernieres)(?: extensions)?$/,
    off: /^(?:quelles?|lesquelles|qu est ce qui|qui|montre\w*|liste\w*|affiche\w*)\b.*\b(?:coupee?s?|eteinte?s?|desactivee?s?|inactives?|en veille)$/,
    on: /^(?:quelles?|lesquelles|qu est ce qui|qui|montre\w*|liste\w*|affiche\w*)\b.*\b(?:allumee?s?|activee?s?|actives?|marchent|tournent)$/,
  },
  weigh: /\bpese[rz]?\b|\bqui (?:mange|bouffe|prend|ralentit)\b|\bquelle extension (?:mange|prend|ralentit)\b/,
};
