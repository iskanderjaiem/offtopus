// Giving an order in Italian, typed or spoken. Everything is compared without accents or punctuation.

const NUMBERS = { un: 1, uno: 1, una: 1, 'un paio di': 2, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, dodici: 12, quindici: 15, venti: 20, trenta: 30, quaranta: 40, quarantacinque: 45, cinquanta: 50, sessanta: 60, novanta: 90 };
const N = `\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}`;
const num = (w) => (w === undefined ? 0 : NUMBERS[w] ?? Number(w));

// “disattiva”, “disattivare”, “disattivalo”
const verb = (stem, soft = stem) => `(?:${stem}(?:a|are|ate)|${soft}i)(?:l[aeio])?`;
const LEAVE = '(?:lasci(?:a|are|ate)?|tieni|tenere|mantieni|mantenere)';

export default {
  // What people may call each group
  alias: {
    adblock: ['blocca annunci', 'blocco annunci', 'blocca annuncio', 'bloccaannunci', 'blocca pubblicita', 'blocco pubblicita', 'bloccapubblicita', 'antipubblicita', 'anti pubblicita', 'adblock', 'adblocks', 'ad block', 'adblocker', 'adblockers', 'annunci', 'annuncio', 'pubblicita', 'cookie', 'cookies', 'traccianti', 'tracker', 'privacy', 'popup', 'pop up'],
    productivity: ['produttivita', 'organizzazione', 'ufficio', 'note', 'appunti', 'schede', 'schermate', 'screenshot'],
    cashback: ['cashback', 'cash back', 'coupon', 'buono', 'buoni', 'codice sconto', 'codici sconto', 'codici', 'promo', 'promozione', 'promozioni', 'sconto', 'sconti', 'offerte', 'rimborso', 'rimborsi', 'acquisti', 'shopping'],
    writing: ['traduzione', 'traduzioni', 'traduttore', 'traduttori', 'lingua', 'lingue', 'scrittura', 'ortografia', 'correttore', 'correttori', 'grammatica'],
    ai: ['ia', 'i a', 'ai', 'intelligenza artificiale', 'chatbot', 'assistente', 'assistenti'],
    media: ['video', 'video e audio', 'musica', 'audio', 'suono', 'multimedia', 'youtube', 'streaming', 'film'],
    social: ['social', 'social network', 'rete sociale', 'reti sociali', 'messaggi', 'messaggistica', 'chat'],
    games: ['gioco', 'giochi', 'videogioco', 'videogiochi', 'gaming'],
    security: ['password', 'parola chiave', 'gestore di password', 'gestori di password', 'gestore password', 'sicurezza', 'antivirus', 'protezione'],
    crypto: ['cripto', 'crypto', 'criptovaluta', 'criptovalute', 'cripto valute', 'bitcoin', 'wallet', 'portafoglio', 'portafogli', 'web3', 'web 3', 'blockchain', 'nft'],
    vpn: ['vpn', 'v p n', 'vi pi enne', 'proxy', 'rete privata'],
    dev: ['dev', 'sviluppo', 'sviluppatore', 'sviluppatori', 'programmazione', 'devtools', 'debug'],
    marketing: ['marketing', 'seo', 'analytics', 'linkedin', 'vendite'],
    look: ['aspetto', 'tema', 'temi', 'modalita scura', 'modalita notte', 'dark mode', 'personalizzazione', 'nuova scheda'],
    other: ['altra', 'altre', 'altri', 'altro', 'resto', 'varie'],
  },

  off: `${LEAVE} (?:spent|disattivat|disabilitat)[aeio]|mett(?:i|ere|a) in pausa|spegn(?:i|ere|a|ete)(?:l[aeio])?|${verb('disattiv')}|${verb('disabilit')}|${verb('ferm')}|${verb('silenzi', 'silenz')}|sospend(?:i|ere|a)|chiud(?:i|ere|a)|togli(?:ere)?|nascond(?:i|ere|a)|rimuov(?:i|ere|a)|interromp(?:i|ere|a)|stacc(?:a|are)`,
  on: `(?:ri)?accend(?:i|ere|a|ete)(?:l[aeio])?(?: di nuovo)?|(?:ri)?${verb('attiv')}(?: di nuovo)?|(?:ri)?${verb('abilit')}|${verb('us')}|${verb('utilizz')}|(?:ri)?avvi(?:a|are)|lanci(?:a|are)|svegli(?:a|are)|riprend(?:i|ere)|ripristin(?:a|are)|consent(?:i|ire)|aggiung(?:i|ere)|apr(?:i|ire)|(?:ri)?mett(?:i|ere|a)|${LEAVE}`,
  keep: `${LEAVE} (?:solo|soltanto|solamente|unicamente)|(?:solo|soltanto|solamente) ${LEAVE}`,
  again: /^(?:riaccend|riattiv|riabilit|riavvi|riprend|ripristin|rimett|svegli)| di nuovo$/,
  undo: /^(?:annulla\w*|torna(?:re)? indietro|indietro|disfa|(?:rimetti|lascia|metti)(?: tutto)? com(?:e prima| era)|come? (?:prima|era))\b/,
  except: /\b(?:tranne|eccetto|salvo|meno|a parte|ma non|esclus[aeio])\b/,
  every: /\b(?:tutt[aeio]|ogni)\b/,
  extensions: /\bestensioni\b/,
  join: 'e',
  and: /\b(?:ed?|od?|oppure|piu|poi|anche|insieme a)\b/,
  articles: /^(?:(?:il|lo|la|i|gli|le|l|un|uno|una|mi[ao]|miei|mie|tutt[aeio]|di|de[il]|dell[aeo]?|degli|estension[ei]) )+/g,
  filler: /\b(?:per favore|il|lo|la|i|gli|le|l|un|uno|una|mi[ao]|miei|mie|tu[ao]|tuoi|tue|quest[aeio]|quell[aeio]|tutt[aeio]|ogni|di nuovo|di|de[il]|dell[aeo]?|degli|a[il]?|all[aeo]?|agli|in|ne[il]|nell[aeo]?|negli|su[il]?|sull[aeo]?|sugli|per|con|da|estension[ei]|component[ei]|plugin|strument[oi]|cos[ae]|grupp[oi]|categori[ae]|tip[oi]|grazie|ora|adesso|subito|ok|allora|ehi|ciao|puoi|potresti|voglio(?: che)?|mi|acces[aeio]|attivat[aeio]|attive|completamente)\b/g,

  // A place: “su questo sito”, “qui”, or an address
  here: '(?:(?:su|in|per|di) )?(?:questo|questa) (?:sito|pagina|negozio|scheda)(?: web)?|qui|qua',
  onSite: (label) => `(?:su|sul sito(?: di)?|sulla pagina(?: di)?) ${label}(?: (?:it|com|net|org|io))?`,
  address: /\b(?:su\s+)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
  named: /\b(?:su|sul sito(?: di)?|sulla pagina(?: di)?) ((?!quest[ao] |tutt[aeio] |il |la |mi[ao] )[a-z0-9]{3,})\b/,
  always: /\b(?:sempre|ogni volta|tutto il tempo|automaticamente|sistematicamente)\b/g,
  only: /\b(?:solo|soltanto|solamente|unicamente)\b/g,
  never: /\bmai(?: piu)?\b/g,
  without: /^(?:senza|niente|nessun[ao]?|non)\b/,
  stopDoing: /\b(?:smett\w* di|non) (?:accend\w*|attiv\w*|us\w*|utilizz\w*|mett\w*)\b/,
  offWord: 'spegni', onWord: 'accendi',

  // “per dieci minuti” is a duration, “tra dieci minuti” a delay
  lead: '(?:tra|fra|dopo|in|per|durante) (?:altr[ie] )?',
  later: /^(?:tra|fra|dopo|in) /,
  durations: [
    [/\b(?:una )?mezz ?ora\b/, () => 30],
    [/\b(?:un )?quarto d ora\b/, () => 15],
    [/\b(?:tre|3) quarti d ora\b/, () => 45],
    [new RegExp(`\\b(${N}) ?(?:h|or[ae]) e mezz[ao]\\b`), (m) => num(m[1]) * 60 + 30],
    [new RegExp(`\\b(${N}) ?(?:h|or[ae]) e un quarto\\b`), (m) => num(m[1]) * 60 + 15],
    [new RegExp(`\\b(${N}) ?(?:h|or[ae])(?: (?:e )?(${N}) ?(?:min|minut[oi]))?\\b`), (m) => num(m[1]) * 60 + num(m[2])],
    [/\b(\d+) ?h ?(\d+)\b/, (m) => num(m[1]) * 60 + num(m[2])],
    [new RegExp(`\\b(${N}) ?(?:min|minut[oi])\\b`), (m) => num(m[1])],
    [new RegExp(`\\b(${N}) ?giorn[oi]\\b`), (m) => num(m[1]) * 1440],
    [new RegExp(`\\b(${N}) ?settiman[ae]\\b`), (m) => num(m[1]) * 10080],
  ],

  // “metti il blocca annunci in pausa” becomes “spegni il blocca annunci”, “lascia la VPN spenta” “lascia spenta la VPN”
  prepare: (s) => s
    .replace(/\bdis attiva/g, 'disattiva')
    .replace(/\bmett(?:i|ere|a) (?!in )(.+?) in pausa\b/g, 'spegni $1')
    .replace(new RegExp(`\\b(${LEAVE}) (?!spent|disattivat|acces|attivat|solo\\b|soltanto\\b|solamente\\b)(.+?) ((?:spent|disattivat|acces|attivat)[aeio])\\b`, 'g'), '$1 $3 $2')
    .replace(/\b(accendi|accendere|attiva|attivare) (.+?) (di nuovo)\b/g, '$1 $3 $2'),

  // Brings together what sounds alike: “uidilo” and “Widilo”
  sound: (s) => s.replace(/ /g, '')
    .replace(/w/g, 'u').replace(/ph/g, 'f').replace(/y/g, 'i').replace(/gli/g, 'li').replace(/gn/g, 'n').replace(/gh/g, 'g')
    .replace(/ch|qu|ck|q/g, 'k').replace(/c(?=[ei])|z/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks')
    .replace(/ee|ea/g, 'i').replace(/oo|ou/g, 'u').replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/[aeis]+$/, ''),

  mode: {
    alias: { work: ['ufficio', 'lavorare'], shopping: ['acquisti', 'acquisto', 'spesa', 'compere'], eco: ['ecologica', 'economica', 'risparmio', 'batteria'] },
    word: /\b(?:modalita|modo|profil[oi])\b|\btorna(?:re)? alla normalita\b/,
    leave: /\b(?:esci|uscire|lascia|abbandona|termina\w*|chiudi|spegni|disattiva|ferma|fine)\b.*\b(?:modalita|modo|profilo)\b|\b(?:modalita|modo|profilo) (?:normale|abituale|predefinit[ao])\b|\b(?:nessuna?|senza) (?:modalita|modo|profilo)\b|\btorna(?:re)? alla normalita\b/,
    save: /\b(?:salva\w*|crea\w*|aggiungi|nuov[ao]|memorizza\w*|ricorda\w*|fai)\b.*\b(?:modalita|modo|profilo)\b/,
    extra: /\b(?:modalita|modo|profil[oi]|passa\w*|vai|cambia\w*|entra\w*|scegli|torna\w*|chiamat[ao]|nome|come)\b/g,
    nameIn: (raw) => /(?:modalit[àa]|modo|profilo)\s+(?:(?:chiamat[ao]|di nome|con il nome(?: di)?)\s+)?(.+)$/i.exec(raw)?.[1],
  },
  hunt: /\b(?:pagina|sito|questo)\b.*\b(?:rott[aeio]|romp\w*|non (?:funziona|va|carica|si apre)\w*|(?:funziona|va) male)\b|\b(?:trova|trovare|cerca|cercare) (?:il |la )?(?:colpevole|responsabile)\b|\b(?:quale|che) estensione (?:rompe|blocca|rovina)\b|\bchi rompe\b/,
  // Questions, answered with a list. The first one that matches wins.
  ask: {
    history: /^(?:(?:mostra\w*|apri|vedi|fammi vedere) )?(?:la )?(?:mia )?cronologia$|^(?:cosa|che cosa|che) (?:e successo|e cambiato)\b/,
    here: /^(?:cosa|che cosa|quali|quale|chi)\b.*\b(?:qui|qua|questa pagina|questo sito|questa scheda)$|^su (?:questa pagina|questo sito)$/,
    reads: /^(?:cosa|che cosa|quali|quale|chi)\b(?=.*\b(?:legg\w*|vede|vedono|vedere|spia\w*|accede\w*)\b)(?=.*\b(?:tutt[aeio]|ogni|ovunque)\b)/,
    fresh: /^(?:cosa|che cosa) c e di nuovo\b|^(?:quali )?novita\b|^(?:cosa|quali|quale)\b.*\b(?:nuov[aeio]|recenti?|recentemente|installat[aeio]|aggiornat[aeio])\b|^(?:le )?(?:nuove|ultime|recenti)(?: estensioni)?$/,
    off: /^(?:cosa|quali|quale|chi|mostra\w*|elenca\w*)\b.*\b(?:spent[aeio]|disattivat[aeio]|disabilitat[aeio]|inattiv[aeio])$/,
    on: /^(?:cosa|quali|quale|chi|mostra\w*|elenca\w*)\b.*\b(?:acces[aeio]|attiv[aeio]|attivat[aeio]|in funzione)$/,
  },
  weigh: /\bpesa(?:re)?\b|\b(?:chi|cosa|che cosa|quale estensione)(?: (?:si|mi|sta))* (?:mangia|mangiando|consuma|consumando|occupa|occupando|usa|usando|rallenta|rallentando|frena)\b/,
};
