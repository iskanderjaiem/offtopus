// Giving an order in German, typed or spoken. Everything is compared without umlauts or punctuation:
// “für” is written “fur”, and “fuer” is understood too.

const NUMBERS = { ein: 1, eine: 1, einen: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, funf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwolf: 12, zwoelf: 12, funfzehn: 15, fuenfzehn: 15, zwanzig: 20, dreissig: 30, vierzig: 40, funfundvierzig: 45, fuenfundvierzig: 45, funfzig: 50, fuenfzig: 50, sechzig: 60, neunzig: 90 };
const N = `\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}`;
const num = (w) => (w === undefined ? 0 : NUMBERS[w] ?? Number(w));

// What comes last in German, and goes first here: “Werbeblocker ausschalten”, “schalte den Werbeblocker aus”
const OFF = 'ausschalten|ausmachen|ausstellen|abschalten|abstellen|deaktivieren|pausieren|anhalten|stoppen|beenden|schliessen|entfernen';
const ON = 'einschalten|einstellen|anschalten|anmachen|anstellen|aktivieren|reaktivieren|starten|benutzen|nutzen|verwenden|zulassen|erlauben|anlassen|behalten';
const USE = '(?:benutz|nutz|verwend|aktivier|gebrauch)(?:e|en|t)?';
const LEAD = '(?:schalte?|mache?|drehe?|stelle?|knipse?|lasse?|lassen)(?: sie)?';
const END = '(?=$| (?:und|dann|fur|fuer|in|nach|ausser|bis auf|bitte)\\b)';
const side = (word) => (/^(?:aus|ab|weg)/.test(word) || new RegExp(`^(?:${OFF}|deaktiviert)$`).test(word) ? 'ausschalten' : 'einschalten');

export default {
  // What people may call each group
  alias: {
    adblock: ['werbeblocker', 'werbeblockern', 'werbe blocker', 'werbung blocker', 'werbung', 'anzeigen', 'blocker', 'adblock', 'adblocks', 'ad block', 'adblocker', 'adblockern', 'ad blocker', 'cookies', 'tracker', 'datenschutz', 'privatsphare', 'popups', 'pop ups'],
    productivity: ['produktivitat', 'produktivitaet', 'organisation', 'buro', 'buero', 'notizen', 'tabs', 'screenshots', 'bildschirmfotos'],
    cashback: ['cashback', 'cashbacks', 'cash back', 'gutschein', 'gutscheine', 'gutscheinen', 'gutscheincode', 'gutscheincodes', 'rabatt', 'rabatte', 'rabattcode', 'rabattcodes', 'coupon', 'coupons', 'promo', 'angebote', 'shopping', 'einkaufen'],
    writing: ['ubersetzung', 'ubersetzungen', 'uebersetzung', 'uebersetzungen', 'ubersetzer', 'uebersetzer', 'sprache', 'sprachen', 'schreiben', 'rechtschreibung', 'grammatik', 'korrektur'],
    ai: ['ki', 'k i', 'ai', 'kunstliche intelligenz', 'kuenstliche intelligenz', 'chatbot', 'chatbots', 'assistent', 'assistenten'],
    media: ['video', 'videos', 'video und ton', 'musik', 'ton', 'audio', 'medien', 'youtube', 'streaming', 'film', 'filme'],
    social: ['soziales', 'sozial', 'social media', 'soziale medien', 'soziale netzwerke', 'netzwerke', 'nachrichten', 'chats', 'messenger'],
    games: ['spiel', 'spiele', 'spielen', 'gaming', 'videospiele', 'computerspiele'],
    security: ['passwort', 'passworter', 'passwortern', 'passwoerter', 'passwortmanager', 'passwort manager', 'kennwort', 'kennworter', 'password', 'passwords', 'sicherheit', 'antivirus', 'virenschutz', 'schutz'],
    crypto: ['krypto', 'kryptos', 'crypto', 'kryptowahrung', 'kryptowahrungen', 'bitcoin', 'wallet', 'wallets', 'geldborse', 'web3', 'web 3', 'blockchain', 'nft', 'nfts'],
    vpn: ['vpn', 'vpns', 'v p n', 'proxy', 'proxys', 'privates netzwerk'],
    dev: ['dev', 'devs', 'entwickler', 'entwicklung', 'entwicklertools', 'entwicklerwerkzeuge', 'programmieren', 'programmierung', 'devtools', 'debugging'],
    marketing: ['marketing', 'seo', 'analytics', 'linkedin', 'vertrieb'],
    look: ['aussehen', 'design', 'thema', 'themen', 'theme', 'themes', 'dunkel modus', 'dunkler modus', 'nacht modus', 'dark mode', 'anpassung', 'neuer tab'],
    other: ['andere', 'anderen', 'anderes', 'sonstige', 'sonstiges', 'rest', 'verschiedenes'],
  },

  off: `ausschalten|deaktivier(?:e|en|t)?|stopp?(?:e|en)?|paus(?:iere?n?|e)|beende?n?|schliess(?:e|en)?|entfern(?:e|en)?`,
  on: `einschalten(?: wieder)?|(?:re)?aktivier(?:e|en|t)?(?: wieder)?|start(?:e|en)|(?:be)?nutz(?:e|en|t)?|verwend(?:e|en)|offne?n?|weck(?:e|en)?|erlaub(?:e|en)|behalte?n?|lass(?:e|en)?`,
  keep: '(?:lass(?:e|en)?|behalte?n?) nur|nur (?:lass(?:e|en)?|behalte?n?)',
  again: /^(?:reaktivier|weck)| wieder$/,
  undo: /^(?:(?:mach\w* )?(?:das |es |alles |letztes |letzte )?(?:anderung )?(?:ruckgangig|rueckgaengig|rueckgangig)|widerruf\w*|(?:nimm|nehmen sie) (?:das|es) zuruck|zuruck|abbrechen$|wie vorher|undo)\b/,
  except: /\b(?:ausser|bis auf|mit ausnahme von|mit ausnahme der|abgesehen von|aber nicht)\b/,
  every: /\b(?:alle[mnrs]?|samtliche\w*|jede[mnrs]?)\b/,
  extensions: /\berweiterungen\b/,
  join: 'und',
  and: /\b(?:und|oder|sowie|plus|dann)\b/,
  articles: /^(?:(?:de[mnrs]|die|das|eine?[mnrs]?|meine?[mnrs]?|alle[mnrs]?|erweiterung(?:en)?) )+| erweiterung(?:en)?$/g,
  filler: /\b(?:de[mnrs]|die|das|eine?[mnrs]?|meine?[mnrs]?|deine?[mnrs]?|ihre?[mnrs]?|alle[mnrs]?|samtliche\w*|jede[mnrs]?|diese[mnrs]?|vo[nm]|fur|fuer|auf|bei|i[nm]|an|aus|ein|ab|zu[mr]?|bitte|danke|mal|jetzt|gerade|sofort|doch|nun|also|ok|okay|hey|ahm|wieder|sie|es|kannst du|konntest du|konnen sie|konnten sie|ich will|ich mochte|erweiterung(?:en)?|add ?ons?|plug ?ins?|werkzeuge?|tools?|gruppen?|kategorien?|sachen|dinge|zeug|eingeschaltet\w*|aktiven?|komplett)\b/g,

  // A place: “auf dieser Seite”, “hier”, or an address
  here: '(?:(?:auf|fur|fuer|in|bei) )?diese[mnrs]? (?:seite|website|webseite|site|shop|laden|tab)|hier',
  onSite: (label) => `(?:auf|bei) (?:der (?:seite|website|webseite) (?:von )?)?${label}(?: (?:de|com|net|org|io|at|ch))?`,
  address: /\b(?:(?:auf|bei)\s+)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
  named: /\b(?:auf|bei) (?:der (?:seite|website|webseite) (?:von )?)?((?!diese\w* |de[mnrs] |die |das |alle\w* |meine\w* )[a-z0-9]{3,})\b/,
  always: /\b(?:immer|jedes mal|standig|automatisch|grundsatzlich)\b/g,
  only: /\b(?:nur|ausschliesslich)\b/g,
  never: /\b(?:nie(?: wieder| mehr)?|niemals)\b/g,
  without: /^(?:kein\w*|ohne|nicht)\b/,
  stopDoing: new RegExp(`\\b${USE} (?:nicht|kein\\w*)\\b`),
  offWord: 'ausschalten', onWord: 'einschalten',

  // “für zehn Minuten” is a duration, “in zehn Minuten” a delay
  lead: '(?:in|nach|fur|fuer) (?:weiteren? |den nachsten |die nachsten )?',
  later: /^(?:in|nach) /,
  durations: [
    [/\b(?:eine[rn]? )?(?:halbe[rn]?|halb) ?stunde(?: lang)?\b/, () => 30],
    [/\b(?:drei|3) ?viertel ?stunden?(?: lang)?\b/, () => 45],
    [/\b(?:eine[rn]? )?viertel ?stunde(?: lang)?\b/, () => 15],
    [/\b(?:anderthalb|ein(?:und)?einhalb|eineinhalb) stunden(?: lang)?\b/, () => 90],
    [new RegExp(`\\b(${N}) ?(?:und)?einhalb stunden(?: lang)?\\b`), (m) => num(m[1]) * 60 + 30],
    [new RegExp(`\\b(${N}) ?(?:h|std|stunden?)(?: (?:und )?(${N}) ?(?:min|minuten?))?(?: lang)?\\b`), (m) => num(m[1]) * 60 + num(m[2])],
    [/\b(\d+) ?h ?(\d+)\b/, (m) => num(m[1]) * 60 + num(m[2])],
    [new RegExp(`\\b(${N}) ?(?:min|minuten?)(?: lang)?\\b`), (m) => num(m[1])],
    [new RegExp(`\\b(${N}) ?tage?n?(?: lang)?\\b`), (m) => num(m[1]) * 1440],
    [new RegExp(`\\b(${N}) ?wochen?(?: lang)?\\b`), (m) => num(m[1]) * 10080],
  ],

  // Brings the verb to the front, and cuts compound words: “Kryptoerweiterungen”, “Arbeitsmodus”
  prepare: (s) => s
    .replace(/([a-z0-9]{2,})(erweiterung(?:en)?)\b/g, '$1 $2').replace(/\b([a-z0-9]{2,}?)s?modus\b/g, '$1 modus')
    .replace(/\bnur (.+?) (?:behalten|anlassen|an lassen|lassen)\b/g, 'behalte nur $1')
    .replace(/\bhalte? (.+?) an\b/g, 'ausschalten $1')
    .replace(new RegExp(`\\b${USE} (.+?) (?:nicht(?: mehr)?|kein\\w*)$`), 'ausschalten $1')
    .replace(new RegExp(`\\b${LEAD} (?!nur\\b)(.+?) (wieder )?(ausgeschaltet|deaktiviert|eingeschaltet|aktiviert|aus|ab|ein|an)\\b${END}`, 'g'), (_, what, again, end) => `${side(end)} ${again || ''}${what}`)
    .replace(new RegExp(`(^|\\b(?:und|dann) )((?:(?!\\b(?:${OFF}|${ON})\\b).)+?) (nicht(?: mehr)? )?(wieder )?(${OFF}|${ON})\\b`, 'g'), (_, start, what, not, again, end) => (/^(?:behalte|deaktivier|aktivier|benutze|nutze|verwende)/.test(what) ? _ : `${start}${not ? 'ausschalten' : side(end)} ${again || ''}${what}`))
    .replace(new RegExp(`(^|\\b(?:und|dann) )((?:(?!\\b(?:ausschalten|einschalten|deaktivier\\w*|aktivier\\w*|behalte)\\b).)+?) (wieder )?(aus|ab|ein|an)${END}`, 'g'), (_, start, what, again, end) => `${start}${side(end)} ${again || ''}${what}`),

  // Brings together what sounds alike: “Vidilo” and “Widilo”
  sound: (s) => s.replace(/ /g, '')
    .replace(/w/g, 'v').replace(/ph/g, 'f').replace(/sch/g, 's').replace(/ch|qu|ck|q/g, 'k').replace(/tz|z/g, 's').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
    .replace(/ie|ee|ea/g, 'i').replace(/ai|ei|ay|ey/g, 'e').replace(/oo|ou/g, 'u').replace(/y/g, 'i').replace(/dt|d$/g, 't').replace(/h/g, '')
    .replace(/(.)\1+/g, '$1').replace(/[ens]+$/, ''),

  mode: {
    alias: { work: ['arbeiten', 'buro', 'buero', 'job'], shopping: ['einkauf', 'shopping', 'shoppen'], eco: ['oko', 'oeko', 'echo', 'spar', 'sparen', 'energiespar', 'akku', 'batterie'] },
    word: /\b(?:modus|modi|profile?)\b|\bwieder normal\b|\bzuruck (?:zu|zum|auf) normal\w*\b/,
    leave: /\b(?:modus|profil)\b.*\b(?:verlassen|beenden|aus|raus)\b|\b(?:verlass\w*|beend\w*|ausschalten|deaktivier\w*|stopp\w*|raus)\b.*\b(?:modus|profil)\b|\b(?:normale?[rns]?|kein\w*|standard) (?:modus|profil)\b|\bwieder normal\b|\bzuruck (?:zu|zum|auf) normal\w*\b/,
    save: /\b(?:speicher\w*|sicher\w*|erstell\w*|lege?|neue[mnrs]?|merk\w*|mach\w*)\b.*\b(?:modus|profil)\b|\b(?:modus|profil)\b.*\b(?:speichern|sichern|erstellen|anlegen)\b/,
    extra: /\b(?:modus|modi|profile?|wechs\w*|gehe?n?|schalte?n?|namens|genannt|als)\b/g,
    // “Lesemodus” is called “Lese”
    nameIn: (raw) => (/(?:\bmodus|profil)\s+(?:(?:namens|genannt)\s+)?(?!(?:erstellen|anlegen|speichern|sichern)\b)(.+?)(?:\s+(?:erstellen|anlegen|speichern|sichern))?$/i.exec(raw) || /([\p{L}\d]{2,}?)s?-?modus\b/iu.exec(raw))?.[1],
  },
  hunt: /\b(?:seite|website|webseite|site|das|hier)\b.*\b(?:kaputt\w*|defekt|spinnt|hangt|(?:funktioniert|geht|ladt|laedt) (?:hier )?nicht)\b|\b(?:finde?n?|suche?n?) (?:den |die )?(?:schuldige\w*|ubeltater|taeter|tater)\b|\bwelche erweiterung (?:macht|blockiert|stort)\b/,
  // Questions, answered with a list. The first one that matches wins.
  ask: {
    history: /^(?:(?:zeige?|offne?n?) )?(?:mir )?(?:den |meinen )?verlauf(?: (?:zeigen|offnen|anzeigen))?$|^was (?:ist passiert|hat sich (?:geandert|getan)|war los)\b/,
    here: /^(?:was|welche\w*|wer)\b.*\b(?:hier|(?:auf )?diese[nr]? (?:seite|website|webseite))(?: (?:wirkt|wirken|lauft|laufen|arbeite[nt]|funktionier\w*|aktiv(?: ist| sind)?))?$|^auf dieser (?:seite|website|webseite)$/,
    reads: /^(?:was|welche\w*|wer)\b(?=.*\b(?:lesen|liest|mitlesen|sehen|sieht|zugreifen|zugriff|spionier\w*)\b)(?=.*\b(?:alles|alle[mnr]?|jede[mnrs]?|uberall)\b)/,
    fresh: /^was (?:ist|gibt es|gibt s) neu\w*\b|^(?:was|welche\w*)\b.*\b(?:neu\w*|kurzlich|zuletzt|installiert|aktualisiert)\b|^(?:die )?(?:neuen|neuesten?)(?: erweiterungen)?$/,
    off: /^(?:was|welche\w*|zeige?|liste)\b.*\b(?:aus|ausgeschaltet\w*|deaktiviert\w*|inaktiv\w*)(?: sind| ist)?$/,
    on: /^(?:was|welche\w*|zeige?|liste)\b.*\b(?:an|eingeschaltet\w*|aktiv\w*|lauft|laufen)(?: sind| ist)?$/,
  },
  weigh: /\bwiege?n?\b|\b(?:wer|was|welche erweiterung)(?: (?:denn|da|hier))? (?:frisst|verbraucht|braucht|belegt|bremst|verlangsamt)\b/,
};
