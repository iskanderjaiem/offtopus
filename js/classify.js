// Sorts each extension into a group from its name, description and permissions. Everything
// happens here, nothing is sent.

// Without accents, capitals or punctuation. Letters of every alphabet are kept, and so are the vowels that
// some of them write as marks. The digits of every alphabet become ours.
const LETTERS = { œ: 'oe', æ: 'ae', ß: 'ss', ł: 'l', đ: 'd', ø: 'o', ı: 'i' };
export function normalize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[œæßłđøı]/g, (letter) => LETTERS[letter])
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0591-\u05c7\u0640\u064b-\u0655\u0670]/g, '')
    .normalize('NFC')
    .replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g, (digit) => (digit < '\u0966' ? digit.charCodeAt() & 15 : digit.charCodeAt() - 0x966))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

// “Name - what it does” becomes “Name”.
export const headOf = (name) => name.split(/\s[-–—|]\s|\s?[:|(]|,\s|™|®/)[0].trim() || name;

// brands: a known name is enough to decide. sites: where the extension works, which says less about what
// it does. words: clues that add up, in English and French, with the most common ones in German, Italian,
// Portuguese and Spanish.
// The order is the order of the tiles: first, what people turn on and off most often.
export const CATEGORIES = [
  {
    id: 'adblock', color: 'rouge', glyph: 'hand',
    brands: /\b(ublock|adblock\w*|ad ?block(er|ers|ing)?|adguard|ghostery|privacy badger|duckduckgo|adlock|poper blocker|pop ?up ?block(er)?|consent o matic|cookie autodelete|care about cookies|ninja cookie|super agent|clearurls|decentraleyes|localcdn|noscript|disconnect|werbe ?blocker|werbung blockieren|(bloqueador|bloqueio) de (anuncios?|propagandas?|publicidade|publicidad)|(blocca|blocco) (annunci|pubblicita)|analytics opt out)\b/,
    words: /\b(ads?|publicites?|publicidad(es)?|publicidade|pubblicita|anuncios|propagandas|werbung|pubs?|trackers|(ad|hidden|invisible) tracker|tracker (block\w*|protection)|traceurs?|pistage|(block\w*|remove|stop|kill|close|bloque\w*) (\w+ ){0,2}(pop ?ups?|cookies?)|accept\w* (all )?cookies|cookie (consent|banner|notice|popup|warning)s?|bandeaux? cookies?|cookie (hinweis\w*|meldung\w*)|avisos? de cookies|(avviso|avvisi|banner) (dei |sui )?cookie)\b/g,
  },
  {
    id: 'productivity', color: 'indigo', glyph: 'check',
    brands: /\b(obsidian|\w+ clipper|single ?file|google (docs|drive|keep|agenda|calendar|scholar|classroom|voice|tasks|mail)|for (drive|docs|gmail)|notion|evernote|pocket|instapaper|raindrop|todoist|trello|asana|clickup|jira|confluence|slack|zoom|webex|google meet|skype|calendly|loom|scribe|tango|onetab|workona|toby|session buddy|\w+ suspender|momentum|toggl|clockify|rescuetime|stayfocusd|forest|(block ?site|site ?block|website ?block)(er|ed)?|pomodoro|gofullpage|awesome screenshot|lightshot|fireshot|nimbus|screencastify|vidyard|acrobat|pdf|kami|docusign|print ?friendly|gmail|mailtrack|boomerang|mixmax|microsoft (365|office)|office|onenote|dropbox|save to (drive|google drive|notion|pocket|pinterest)|enregistrer dans|readwise|vimium|text blaze|zapier|power automate|speed dial|zotero|mendeley|endnote|mybib|scribbr|scopus|nearpod|edpuzzle|quizlet|kahoot|clever|classlink|equatio|remote desktop|teamviewer|ie tab|bitly|pushbullet|send to kindle|url shortener|qr codes?|codes? qr|codigos? qr|free download manager|\w*jdownloader)\b/,
    words: /\b(onglets?|tabs?|pestanas|abas|(gerenciador|organizador) de guias|schede|notes?|notepad|notiz\w*|notas|appunti|taches?|tasks?|aufgaben\w*|tareas?|tarefas?|attivita|to ?do|agenda|calendar|calendrier|calendario|kalender|captures? d ecran|captura de pantalla|capturas? de tela|cattura schermo|schermat[ae]|screenshots?|bildschirm\w*|screen ?(capture|record\w*|shar\w*)|record (your |the )?screen|favoris|bookmarks?|signets|marcadores|lesezeichen|segnalibri|documents?|productivite|productivity|productividad|produtividade|produktivitat|produttivita|concentration|focused|reunions?|meetings?|e ?mails?|inbox|imprim(er|ir)|drucken|print\w*|raccourcis clavier|clipboard|presse papiers|zwischenablage|portapapeles|copy (and |or )?paste|(allow|enable|absolute|simple|super|supreme) (right click|copy)|supercopy|right click(ing)?|highlight\w*|annotat\w*|draw on|(auto|page|pages) ?(refresh|reload)\w*|refresh(es|ing)? (the |web ?)?pages?|citations?|bibliograph\w*|scholarly|research papers|teachers?|students?|classrooms?|lessons?|learning|education\w*|quiz(zes)?|equations?|dictaphone|reader|reading list|rss|feeds?|ebooks?|epub|schools?|homework|cloud storage|paint|ocr|weather|meteo|countdown|timers?|clock|planner|mind ?maps?|distract\w+|spreadsheets?|convert\w*|autofill|form filler|calculat\w*|emojis?)\b/g,
  },
  {
    id: 'cashback', color: 'ambre', glyph: 'piggy', remind: true,
    brands: /\b(widilo|igraal|poulpeo|joko|ebuyclub|capital koala|wanteeed|honey|rakuten|shopback|shoop|topcashback|quidco|swagbucks|letyshops|coupert|cently|capital one shopping|keepa|camelizer|idealo|dealabs|fakespot|safeprice|radins|cash ?backs?|simplycodes|retailmenot|klarna|affirm|meliuz|slickdeals)\b/,
    words: /\b(cash ?backs?|codes? promos?|promos?|promotions?|coupons?|cupones|cupom|cupons|gutschein(e|codes?)?|rabattcodes?|buoni sconto|codic[ei] sconto|codigos? (promocional|promocionales|promocionais|de descuento|de desconto)|reembolsos?|preisvergleich|bons? plans?|bons? de reduction|reductions?|remises?|deals?|discounts?|descuentos?|descontos?|sconti|rabatte?|vouchers?|rewards|recompenses|prix|prices?|price (track\w*|histor\w*|drops?)|comparateur|shopping|shoppers?|shop and save|online (shop|store)s?|achats?|marchands?|soldes|pay later)\b/g,
  },
  {
    id: 'writing', color: 'sarcelle', glyph: 'translate',
    brands: /\b(deepl|google (translate|traduction|dictionary|input tools)|reverso|immersive (translate|reader)|mate translate|translat(e|or)|traduct(ion|eur)|traductor|tradutor|traduttore|ubersetzer|grammarly|languagetool|antidote|scribens|quillbot|wordtune|merci ?app|toucan|linguee|microsoft editor|prowritingaid|language reactor|speechify|read aloud|natural ?reader|read ?write|text to speech|speech to text)\b/,
    words: /\b(traduire|traduction|traducteur|traduisez|traducir|traduzir|tradurre|ubersetz\w*|translat\w+|grammaire|grammar|gramatica\w*|grammatic\w*|grammatik\w*|orthograph\w*|ortografi\w*|rechtschreib\w*|spelling|spell ?check\w*|correcteur|corretor|correttore|writing|redaction|ecriture|dictionnaire|dictionary|diccionario|dicionario|dizionario|worterbuch|vocabular\w*|languages?|langues?|idiomas?|text to speech|speech to text|tts|voice (typing|recognition)|speech recognition|aloud|dyslexi\w*|dictee|dictation)\b/g,
  },
  {
    id: 'ai', color: 'violet', glyph: 'sparkle',
    brands: /\b(chatgpt\w*|\w*gpt|openai|claude|gemini|perplexity|copilot|monica|^sider|merlin|maxai|harpa|poe|mistral|le chat|deepseek|grok|notebooklm|gpt\w*|glasp|bardeen|chatgenie|aiprm)\b/,
    words: /\b(gpt|chat ?gpt|openai|llms?|intelligence artificielle|artificial intelligence|inteligencia artificial|intelligenza artificiale|kunstliche intelligenz|chat ?bots?|copilot|prompts?)\b/g,
  },
  {
    id: 'media', color: 'rose', glyph: 'play',
    sites: /\b(youtube|netflix|twitch|spotify|soundcloud|deezer|prime videos?|disney plus|crunchyroll|vimeo)\b/,
    brands: /\b(sponsorblock|savefrom|unhook|teleparty|watch2gether|scener|downloadhelper|betterttv|frankerfacez|7tv|picture in picture|pip|volume (master|booster)|equalizer|turn off the lights|shazam|imagus|giphy|tineye)\b/,
    words: /\b(videos?|films?|movies?|(watch|tv) shows|peliculas|filmes|musique|music|musica|musik|songs?|audio|sound|volume|volumen|lautstarke\w*|streaming|hls|m3u8|subtitles?|sous titres?|playlists?|anime|watch\w* together|podcasts?|radio|player|reproductor|lecteur (video|audio|multimedia)|telecharge\w*|downloader|descargar?\w*|baixar|scarica\w*|herunterladen|photos?|(save|download|view|find|search|reverse) (\w+ ){0,2}images?|images? (as|download\w*|search)|gifs?)\b/g,
  },
  {
    id: 'social', color: 'cyan', glyph: 'chat',
    sites: /\b(whatsapp|wa web|messenger|telegram|discord|reddit|facebook|instagram|tiktok|twitter|pinterest|snapchat|tumblr|mastodon|bluesky|vkontakte)\b/,
    brands: /\b(line|bitmoji|social (fixer|book\w*)|premid)\b/,
    words: /\b(social (media|networks?)|reseaux sociaux|redes sociales|redes sociais|reti sociali|soziale (medien|netzwerke)|(free|instant) messaging|messagerie|stories|reels)\b/g,
  },
  {
    id: 'games', color: 'lime', glyph: 'game',
    sites: /\b(\w*roblox\w*|steam|minecraft|fortnite|twitch drops)\b/,
    brands: /\b(ropro|rogold|rosearcher|robox|steamdb|steamcito|flappy bird|2048|tetri\w*|pac ?man|minesweeper|bomberman|wordle|solitaire|sudoku|chess|echecs|boxel|dino|spelunky|among us|faceit|geforce|poki|krunker|beyond 20|roll20|minijuegos|shimeji)\b/,
    words: /\b(games?|gamers?|gaming|jeux?|juegos?|jogos?|spiele?|giochi|gioco|arcade|flash (games?|player|content)|play offline|puzzles?|casse tete)\b/g,
  },
  {
    id: 'security', color: 'vert', glyph: 'key',
    brands: /\b(bitwarden|1password|dashlane|lastpass|keeper|nordpass|proton pass|roboform|enpass|passbolt|keepass\w*|zoho vault|icloud passwords|mots de passe icloud|authenticator|authentificateur|authy|okta|onelogin|zscaler|citrix|crowdstrike|malwarebytes|avast|avg|norton|mcafee|kaspersky|bitdefender|trafficlight|eset|sophos|withsecure|trellix|web of trust|wot|netcraft|virustotal|guardio|single sign on|sso|endpoint|bark|cryptopro|web ?signer|web pki|eid|password manager|gestor de contrasenas|gerenciador de senhas|passwort ?manager)\b/,
    words: /\b(passwords?|mots? de passe|contrasenas?|senhas?|passwort\w*|kennwort\w*|passkeys?|cles? d acces|2fa|mfa|otp|totp|two factor|double authentification|credentials?|sign in|digital (signature|certificate|id)s?|(electronic|e) signatures?|assinatura digital|firma digital|certificad\w+ digita\w+|certificates?|smart ?cards?|phishing|hameconnage|malwares?|antivirus|virenschutz|securite|security|seguridad|seguranca|sicherheit|sicurezza|threats?|dangerous (web)?sites|safe browsing|browser safety|(internet|web|browsing|browser) (protection|safety|shield)|web threat|private and secure|coffre fort)\b/g,
  },
  {
    id: 'crypto', color: 'orange', glyph: 'bitcoin',
    brands: /\b(metamask|coinbase|rabby|trust wallet|binance|ledger|trezor|keplr|okx|tronlink|xverse|unisat|zerion|yoroi|eternl|talisman|subwallet|braavos|solflare)\b/,
    words: /\b(crypto(s|currenc\w*|monnaies?|moedas?|monedas?|wallets?)?|wallets?|portefeuilles?|krypto(s|wahrung\w*|wallets?)?|cripto(s|moed\w*|moned\w*|valut\w*)?|bitcoin|btc|ethereum|eth|solana|web3|nfts?|blockchains?|defi|dapps?|cardano|tezos|starknet|evm)\b/g,
  },
  {
    id: 'vpn', color: 'bleu', glyph: 'globe',
    brands: /\b(vpn|\w+vpn|surfshark|windscribe|tunnelbear|hotspot shield|hola|browsec|zenmate|foxyproxy|switchyomega|warp|proxy)\b/,
    words: /\b(proxy|proxies|socks5?|unblock(?!s? (the )?(right|context|copy|select|highlight|text|paste|menu|download))|debloquer (des )?sites?|desbloquear|geo ?restrict\w*|country restrictions|geoblocage|adresse ip|ip address(es)?|(hide|mask|change|spoof) (your |my )?(\w+ )?(ip|location)|censorship|anonym\w+)\b/g,
  },
  {
    id: 'dev', color: 'olive', glyph: 'code',
    brands: /\b(react|redux|vue|vuejs|angular|svelte|apollo client|graphql|devtools|developer tools|lighthouse|wappalyzer|web developer|colorzilla|(color|colour|click color) ?pick\w*|eye ?dropper|what ?font|fonts? (finder|ninja|face)|visbug|perfectpixel|pixel ?ruler|page ruler|metric spy|window resizer|json\w*|xml|postman|requestly|modheader|cors|cookie ?editor|editthiscookie|clear cache|octotree|github|gitlab|bitbucket|tampermonkey|violentmonkey|greasemonkey|orangemonkey|userscripts?|selenium|playwright|cypress|axe|headingsmap|accessibility insights|datadog|sentry|dynatrace|browserstack|figma|zeplin|storybook|user ?agent|xpath|selectorshub|web vitals|web scraper|data scraper|secure shell|grepper|muzli|webrtc)\b/,
    words: /\b(developp\w+|developers?|entwickler\w*|desarrollador\w*|desenvolvedor\w*|sviluppator\w*|debug\w*|(source|open|your) code|coders?|coding|html|css|javascript|typescript|apis?|front ?end|inspect\w*|git|markdown|(accessibilite|accessibility) (test\w*|check\w*|audit\w*|issues)|wcag|user ?scripts?|regex|localhost|colou?r (pick\w*|chooser)|(farb)?pipette|(selector|seletor|selettore) d[ei] color\w*|seletor de cor(es)?|cuentagotas|conta ?gotas|contagocce|cookies? (editor|manager)|cookie manager|scrap(er|ing)|http headers?|measur\w+|responsive|web (elements|accessibility))\b/g,
  },
  {
    id: 'marketing', color: 'brun', glyph: 'chart',
    brands: /\b(semrush|ahrefs|moz ?bar|seoquake|ubersuggest|keywords everywhere|keyword surfer|similarweb|detailed seo|seo|tag assistant|tag manager|google analytics(?! opt)|pixel helper|hotjar|hubspot|waalaxy|dux soup|kaspr|lusha|zoominfo|apollo io|dropcontact|phantombuster|linkedin|hootsuite|buffer|builtwith|vidiq|tubebuddy|social blade|lemlist|salesforce|pipedrive|helium 10|dsers|jungle scout|pendo|redirect path)\b/,
    words: /\b(referencement|seo|keywords?|mots cles|backlinks?|serp|marketing|analytics(?! opt)|prospect\w*|leads?|crm|sales|campagnes?|campaigns?|followers|influenceurs?|influencers?|creators|merchants?|sellers?|b2b|dropship\w*|product research|social media manage\w*)\b/g,
  },
  {
    id: 'look', color: 'prune', glyph: 'palette',
    brands: /\b(dark reader|dark (mode|theme)|night (eye|theme)|mode sombre|modo oscuro|modo escuro|modalita (scura|notte)|dunkel ?modus|dunkler modus|nachtmodus|stylus|stylish|stylebot|(custom|cute) cursors?|infinity new tab|tabliss|bonjourr|new tab|nouvel onglet|neuer tab|nueva pestana|nova (guia|aba)|nuova scheda|high contrast|homepage)\b/,
    words: /\b(dark|sombre|oscuro|escuro|scur[ao]|dunk(el|l)\w*|themes?|temas?|apparence|personnalis\w+|personaliz\w+|customi[sz]\w+|curseurs?|cursors?|fonds? d ecran|fondos? de pantalla|hintergrund(e|bild\w*)?|sfond[oi]|wallpapers?|polices?|fonts?|night|luminosite|brightness|invert\w*|home ?page|start page|page d accueil|new tab|nouvel onglet|nueva pestana|nova aba|neuer tab|contrast)\b/g,
  },
  {
    id: 'other', color: 'ardoise', glyph: 'puzzle',
  },
];

export const COLORS = ['rouge', 'orange', 'ambre', 'olive', 'lime', 'vert', 'sarcelle', 'cyan', 'bleu', 'indigo', 'violet', 'prune', 'rose', 'brun', 'ardoise'];

// These groups work without you thinking about them: do not ask if they are still useful.
export const QUIET = new Set(['adblock', 'vpn', 'security', 'look']);

// Replaces idle tabs with a page of its own, sometimes dozens of them. Turning it off closes them all.
const SLEEP = /\b(suspen\w*|sospend\w*|hibern\w*|ibern\w*)\b/;
const TABS = /\b(tabs?|onglets?|pestanas?|guias?|abas?|sched[ae])\b/;
const ASLEEP = /\b(tabs? (asleep|to sleep|schlafen)|(sleeping|schlafende) tabs?|onglets? en veille|veille d\w+ onglets?|pestanas dormidas|(guias|abas) (adormecidas|dormindo)|schede dormienti)\b/;
export function keepsTabs(ext) {
  const name = normalize(ext.real || ext.name);
  const all = `${name} ${normalize(ext.description)}`;
  return /\bsuspend/.test(name) || (SLEEP.test(all) && TABS.test(all)) || ASLEEP.test(all);
}

// The clues of the other languages are in clues/, one file each. A word counts from its start, or anywhere in
// the languages that stick words together (“before”: what Arabic and Hebrew stick in front of them). “*” is the
// end of a word, “!” says that it stops there, and “_” is
// up to three words that do not matter.
const LETTER = '[\\p{L}\\p{M}\\p{N}]';
let own = {}; // the ones in use, ready to be searched
function searches(clues) {
  if (own.clues !== clues) {
    const { anywhere, before = '', ...lists } = clues;
    const word = (text) => text.split(' ').map((w) => (w === '_' ? `(?:${LETTER}+ ){0,3}` : `${normalize(w)}${/\*$/.test(w) ? `${LETTER}*` : ''} `)).join('').trim() + (text.endsWith('!') ? `(?!${LETTER})` : '');
    // The whole word is taken, so that one found in both lists only counts once.
    const search = (list) => new RegExp(`${anywhere ? '' : `(?<!${LETTER})${before}`}(?:${list.split(', ').map(word).join('|')})${anywhere ? '' : `${LETTER}*`}`, 'gu');
    own = { clues, ...Object.fromEntries(Object.entries(lists).map(([id, list]) => [id, search(list)])) };
  }
  return own;
}

// “ai” is an ordinary word in Italian or in Romanian, and “ki” in Hungarian. Only the capitals tell, or “.ai”.
const AI = /(?<![\p{Script=Latin}\p{N}])(?:AI|IA|KI|(?<=\.)ai)(?![\p{Script=Latin}\p{N}])/gu;

// With equal scores, the most telling one wins.
const PRIORITY = ['vpn', 'adblock', 'security', 'cashback', 'crypto', 'ai', 'writing', 'marketing', 'games', 'dev', 'media', 'social', 'look', 'productivity'];

export function classify(ext, clues) {
  const read = (text) => normalize((text || '').replace(AI, ' artificial intelligence '));
  const name = read(`${ext.real || ext.name} ${ext.shortName && ext.shortName !== ext.name ? ext.shortName : ''}`);
  const desc = read(ext.description);
  const perms = ext.permissions || [];
  const theirs = clues ? searches(clues) : {};
  const count = (text, id, words) => new Set([...(text.match(words) || []), ...((theirs[id] && text.match(theirs[id])) || [])]).size;
  let best = 'other';
  let top = 1;
  for (const id of PRIORITY) {
    const cat = CATEGORIES.find((c) => c.id === id);
    let score = cat.brands.test(name) ? 12 : 0;
    if (cat.sites) score += cat.sites.test(name) ? 7 : cat.sites.test(desc) ? 2 : 0;
    const inName = count(name, id, cat.words);
    const inDesc = count(desc, id, cat.words);
    if (inName) score += 4 + Math.min(inName, 3);
    if (inDesc) score += 1 + Math.min(inDesc, 3);
    if (id === 'vpn' && (perms.includes('vpnProvider') || perms.includes('proxy'))) score += 6;
    if (score > top) { top = score; best = id; }
  }
  return best;
}

// Extensions that do the same job when several run at the same time.
const TWINS = [
  { id: 'adblock', test: /\b(ublock|adblock\w*|ad ?block(er)?|adguard|ghostery)\b/ },
  { id: 'vpn', test: /\b(vpn|\w+vpn|surfshark|windscribe|tunnelbear|browsec|hola)\b/ },
  { id: 'cashback', test: /\b(widilo|igraal|poulpeo|joko|ebuyclub|wanteeed|honey|rakuten|shopback|shoop|coupert|cash ?backs?)\b/ },
  { id: 'password', test: /\b(bitwarden|1password|dashlane|lastpass|keeper|nordpass|proton pass|roboform|enpass|password manager)\b/ },
];

export function twinOf(ext) {
  const name = normalize(ext.real || ext.name);
  return TWINS.find((t) => t.test.test(name)) || null;
}
