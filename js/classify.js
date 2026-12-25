// Sorts each extension into a group from its name, description and permissions. Everything
// happens here, nothing is sent.

export function normalize(text) {
  return (text || '')
    .replace(/œ/gi, 'oe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// “Name - what it does” becomes “Name”.
export const headOf = (name) => name.split(/\s[-–—|]\s|\s?[:|(]|,\s|™|®/)[0].trim() || name;

// brands: a known name is enough to decide. words: clues that add up.
// The order is the order of the tiles: first, what people turn on and off most often.
export const CATEGORIES = [
  {
    id: 'adblock', color: 'rouge', glyph: 'hand',
    brands: /\b(ublock|adblock\w*|ad ?block(er|ers|ing)?|adguard|ghostery|privacy badger|duckduckgo|adlock|poper blocker|pop ?up ?blocker|consent o matic|cookie autodelete|care about cookies|ninja cookie|super agent|clearurls|decentraleyes|localcdn|noscript)\b/,
    words: /\b(ads?|publicites?|pubs?|trackers?|traceurs?|pistage|popups?|pop ups?|cookie (consent|banner|notice|popup)s?|bandeaux? cookies?)\b/g,
  },
  {
    id: 'productivity', color: 'indigo', glyph: 'check',
    brands: /\b(obsidian|\w+ clipper|single ?file|google (docs|drive|keep|agenda|calendar)|for drive|notion|evernote|pocket|instapaper|raindrop|todoist|trello|asana|clickup|jira|confluence|slack|zoom|webex|google meet|calendly|loom|scribe|tango|onetab|workona|toby|session buddy|great suspender|momentum|toggl|clockify|rescuetime|stayfocusd|blocksite|pomodoro|gofullpage|awesome screenshot|lightshot|fireshot|nimbus|screencastify|acrobat|pdf|kami|docusign|print friendly|gmail|mailtrack|boomerang|mixmax|microsoft (365|office)|onenote|dropbox|save to|enregistrer dans|readwise|vimium|text blaze|zapier|power automate|speed dial)\b/,
    words: /\b(onglets?|tabs?|notes?|taches?|tasks?|to ?do|agenda|calendar|calendrier|captures? d ecran|screenshots?|screen (capture|record\w*)|favoris|bookmarks?|signets|documents?|productivite|productivity|concentration|reunions?|meetings?|e ?mails?|imprimer|raccourcis clavier|clipboard|presse papiers)\b/g,
  },
  {
    id: 'cashback', color: 'ambre', glyph: 'piggy', remind: true,
    brands: /\b(widilo|igraal|poulpeo|joko|ebuyclub|capital koala|wanteeed|honey|rakuten|shopback|shoop|topcashback|quidco|swagbucks|letyshops|coupert|cently|capital one shopping|keepa|camelizer|idealo|dealabs|fakespot|safeprice|radins|cash ?backs?|simplycodes|retailmenot)\b/,
    words: /\b(codes? promos?|promos?|promotions?|coupons?|bons? plans?|bons? de reduction|reductions?|remises?|deals?|discounts?|vouchers?|rewards|recompenses|prix|prices?|comparateur|shopping|achats?|marchands?|soldes)\b/g,
  },
  {
    id: 'writing', color: 'sarcelle', glyph: 'translate',
    brands: /\b(deepl|google (translate|traduction)|reverso|immersive translate|mate translate|translat(e|or)|traduct(ion|eur)|grammarly|languagetool|antidote|scribens|quillbot|wordtune|merci ?app|toucan|linguee|microsoft editor|prowritingaid|language reactor|speechify|read aloud|natural ?reader)\b/,
    words: /\b(traduire|traduction|traducteur|traduisez|translat\w+|grammaire|grammar|orthograph\w*|spelling|spell ?check\w*|correcteur|writing|redaction|ecriture|dictionnaire|dictionary|languages?|langues?|text to speech|dictee|dictation)\b/g,
  },
  {
    id: 'ai', color: 'violet', glyph: 'sparkle',
    brands: /\b(chatgpt\w*|\w*gpt|openai|claude|gemini|perplexity|copilot|monica|sider|merlin|maxai|harpa|poe|mistral|le chat|deepseek|grok|notebooklm|gpt\w*|glasp|bardeen)\b/,
    words: /\b(ai|ia|gpt|llms?|intelligence artificielle|artificial intelligence|chatbots?|prompts?)\b/g,
  },
  {
    id: 'media', color: 'rose', glyph: 'play',
    brands: /\b(youtube|netflix|twitch|spotify|soundcloud|deezer|prime video|sponsorblock|unhook|teleparty|downloadhelper|betterttv|7tv|picture in picture|volume (master|booster)|equalizer|turn off the lights|shazam|imagus)\b/,
    words: /\b(videos?|films?|musique|music|audio|sound|volume|streaming|subtitles?|sous titres?|playlists?|podcasts?|radio|telecharge\w*|downloader)\b/g,
  },
  {
    id: 'security', color: 'vert', glyph: 'key',
    brands: /\b(bitwarden|1password|dashlane|lastpass|keeper|nordpass|proton pass|roboform|enpass|passbolt|keepass\w*|zoho vault|icloud passwords|mots de passe icloud|authenticator|authentificateur|authy|okta|zscaler|citrix|crowdstrike|malwarebytes|avast|avg|norton|mcafee|kaspersky|bitdefender|eset|sophos|web of trust|wot|netcraft|virustotal|guardio|single sign on|sso)\b/,
    words: /\b(passwords?|mots? de passe|passkeys?|cles? d acces|2fa|mfa|otp|totp|two factor|double authentification|phishing|hameconnage|malwares?|antivirus|securite|security|coffre fort)\b/g,
  },
  {
    id: 'crypto', color: 'orange', glyph: 'bitcoin',
    brands: /\b(metamask|coinbase|rabby|trust wallet|binance|ledger|trezor|keplr|okx|tronlink|xverse|unisat|zerion|yoroi|eternl|talisman|subwallet|braavos|solflare)\b/,
    words: /\b(crypto\w*|wallets?|portefeuilles?|bitcoin|btc|ethereum|eth|solana|web3|nfts?|blockchains?|defi|dapps?|cardano|tezos|starknet|evm)\b/g,
  },
  {
    id: 'vpn', color: 'bleu', glyph: 'globe',
    brands: /\b(vpn|\w+vpn|surfshark|windscribe|tunnelbear|hotspot shield|hola|browsec|zenmate|foxyproxy|switchyomega|warp|proxy)\b/,
    words: /\b(proxy|proxies|socks5?|unblock|debloquer|geo ?restrict\w*|geoblocage|adresse ip|ip address|anonym\w+)\b/g,
  },
  {
    id: 'dev', color: 'olive', glyph: 'code',
    brands: /\b(react|redux|vue|vuejs|angular|svelte|apollo client|graphql|devtools|developer tools|lighthouse|wappalyzer|web developer|colorzilla|whatfont|fonts ninja|visbug|perfectpixel|page ruler|json\w*|postman|requestly|modheader|cors|cookie ?editor|editthiscookie|octotree|github|gitlab|bitbucket|tampermonkey|violentmonkey|selenium|playwright|cypress|axe|headingsmap|accessibility insights|datadog|sentry|browserstack|figma|zeplin|storybook|user ?agent|xpath|selectorshub|web vitals)\b/,
    words: /\b(developp\w+|developers?|debug\w*|code|html|css|javascript|typescript|api|front ?end|inspect\w*|git|accessibilite|accessibility|userscripts?|regex|localhost|color picker|pipette)\b/g,
  },
  {
    id: 'marketing', color: 'brun', glyph: 'chart',
    brands: /\b(semrush|ahrefs|moz ?bar|seoquake|ubersuggest|keywords everywhere|keyword surfer|similarweb|detailed seo|seo|tag assistant|tag manager|google analytics|pixel helper|hotjar|hubspot|waalaxy|dux soup|kaspr|lusha|dropcontact|phantombuster|linkedin|hootsuite|builtwith|vidiq|tubebuddy|lemlist|salesforce|pipedrive)\b/,
    words: /\b(referencement|keywords?|mots cles|backlinks?|serp|marketing|analytics|prospect\w*|leads?|crm|campagnes?|social media|reseaux sociaux|instagram|facebook|tiktok)\b/g,
  },
  {
    id: 'look', color: 'prune', glyph: 'palette',
    brands: /\b(dark reader|dark mode|night eye|mode sombre|stylus|stylebot|custom cursor|infinity new tab|tabliss|bonjourr|new tab|nouvel onglet)\b/,
    words: /\b(dark|sombre|themes?|apparence|personnalis\w+|customi[sz]\w+|curseurs?|cursors?|fonds? d ecran|wallpapers?|polices?|fonts?|emojis?|night|luminosite|brightness)\b/g,
  },
  {
    id: 'other', color: 'ardoise', glyph: 'puzzle',
  },
];

export const COLORS = ['rouge', 'orange', 'ambre', 'olive', 'vert', 'sarcelle', 'bleu', 'indigo', 'violet', 'prune', 'rose', 'brun', 'ardoise'];

// These groups work without you thinking about them: do not ask if they are still useful.
export const QUIET = new Set(['adblock', 'vpn', 'security', 'look']);

// With equal scores, the most telling one wins.
const PRIORITY = ['vpn', 'adblock', 'security', 'cashback', 'crypto', 'ai', 'writing', 'marketing', 'dev', 'media', 'look', 'productivity'];

export function classify(ext) {
  const name = normalize(`${ext.real || ext.name} ${ext.shortName && ext.shortName !== ext.name ? ext.shortName : ''}`);
  const desc = normalize(ext.description);
  const perms = ext.permissions || [];
  let best = 'other';
  let top = 1;
  for (const id of PRIORITY) {
    const cat = CATEGORIES.find((c) => c.id === id);
    let score = cat.brands.test(name) ? 12 : 0;
    const inName = new Set(name.match(cat.words) || []).size;
    const inDesc = new Set(desc.match(cat.words) || []).size;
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
