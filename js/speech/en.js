// Giving an order in English, typed or spoken. Everything is compared without punctuation.

const NUMBERS = { a: 1, an: 1, one: 1, two: 2, 'a couple of': 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, fifty: 50, sixty: 60, ninety: 90 };
const N = `\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}`;
const num = (w) => (w === undefined ? 0 : NUMBERS[w] ?? Number(w));

export default {
  // What people may call each group
  alias: {
    adblock: ['ad block', 'ad blocks', 'ad blocker', 'ad blockers', 'ad blocking', 'adblock', 'adblocks', 'adblocker', 'adblockers', 'blocker', 'blockers', 'ads', 'ad', 'privacy', 'trackers', 'tracker blockers', 'cookies', 'cookie banners', 'popups', 'pop ups'],
    productivity: ['productivity', 'office', 'notes', 'tabs', 'tab managers', 'screenshots', 'screenshot', 'organization', 'organisation'],
    cashback: ['cashback', 'cashbacks', 'cash back', 'cash backs', 'coupon', 'coupons', 'promo code', 'promo codes', 'promo', 'promos', 'discount', 'discounts', 'deals', 'rewards', 'savings', 'shopping'],
    writing: ['translation', 'translations', 'translator', 'translators', 'translate', 'language', 'languages', 'writing', 'grammar', 'spelling', 'spell check', 'spell checker'],
    ai: ['ai', 'a i', 'artificial intelligence', 'chatbot', 'chatbots', 'assistant', 'assistants'],
    media: ['video', 'videos', 'video and sound', 'music', 'sound', 'audio', 'media', 'youtube', 'streaming', 'movies', 'movie'],
    social: ['social', 'social media', 'social network', 'social networks', 'messaging', 'messengers', 'chats'],
    games: ['game', 'games', 'gaming', 'video game', 'video games'],
    security: ['password', 'passwords', 'password manager', 'password managers', 'security', 'antivirus', 'protection'],
    crypto: ['crypto', 'cryptos', 'crypto currency', 'cryptocurrency', 'cryptocurrencies', 'wallet', 'wallets', 'bitcoin', 'web3', 'web 3', 'blockchain', 'nft', 'nfts'],
    vpn: ['vpn', 'vpns', 'v p n', 'proxy', 'proxies', 'private network'],
    dev: ['dev', 'devs', 'developer', 'developers', 'developer tool', 'developer tools', 'dev tools', 'devtools', 'development', 'coding', 'programming', 'debugging', 'debug'],
    marketing: ['marketing', 'seo', 'analytics', 'linkedin', 'sales'],
    look: ['appearance', 'look', 'looks', 'theme', 'themes', 'dark mode', 'dark theme', 'night mode', 'customization', 'new tab'],
    other: ['other', 'others', 'misc', 'miscellaneous', 'rest'],
  },

  off: 'turn off|switch off|shut off|shut down|disabl\\w*|deactivat\\w*|kill|stop|pause|suspend|mute|sleep|cut|close|quit|hide|remove',
  on: 'turn (?:back )?on|switch (?:back )?on|(?:re ?)?enabl\\w*|(?:re ?)?activat\\w*|start|launch|run|use|open|wake(?: up)?|resume|restore|bring back|unpause|allow|add|keep|leave',
  keep: '(?:only |just )(?:keep|leave|use)|(?:keep|leave|use) (?:only|just|nothing but)',
  again: /^(?:turn back on|switch back on|re ?enabl|re ?activat|resume|restore|bring back|unpause|wake)/,
  undo: /^(?:undo|cancel(?: that| it)?$|go back|revert|never ?mind|take (?:that|it) back|put (?:it|everything|them) back)\b/,
  except: /\b(?:except(?: for)?|but not|but|apart from|other than|besides|excluding|save for)\b/,
  every: /\b(?:all|everything|every|each)\b/,
  extensions: /\bextensions\b/,
  join: 'and',
  and: /\b(?:and|or|plus|then|as well as|along with)\b/,
  articles: /^(?:(?:the|a|an|all|my|every|extensions?) )+| extensions?$/g,
  filler: /\b(?:the|a|an|my|your|our|all|every|everything|each|of|any|some|that|those|these|this|extensions?|add ?ons?|plugins?|tools?|things?|stuff|groups?|categor(?:y|ies)|types?|kinds?|related|for|on|in|to|at|please|right now|now|hey|ok|okay|um|uh|well|so|can you|could you|would you|i want(?: you)?|thanks|thank you|running|active)\b/g,

  // A place: “on this site”, “here”, or an address
  here: '(?:on |for |in |at )?(?:this|the current) (?:site|page|website|web site|web page|webpage|shop|store|tab)|here',
  onSite: (label) => `(?<!turn |switch |back |keep |leave )on (?:the )?${label}(?: (?:com|net|org|io|co uk))?(?: site| website)?`,
  address: /\b(?:(?:on|for|at)\s+)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
  named: /\b(?<!turn |switch |back |keep |leave )on (?:the site |the )?((?!this |that |the |my |all |every |on |off )[a-z0-9]{3,})\b/,
  always: /\b(?:always|every ?time|all the time|automatically|systematically)\b/g,
  only: /\b(?:only|just)\b/g,
  never: /\bnever(?: again)?\b/g,
  without: /^(?:no|not|without)\b/,
  stopDoing: /\b(?:stop|don t|do not|dont) (?:turn\w* on|switch\w* on|us(?:e|ing)|enabl\w*|activat\w*|start\w*|run\w*)\b/,
  offWord: 'turn off', onWord: 'turn on',

  // “for ten minutes” is a duration, “in ten minutes” a delay
  lead: '(?:in|after|for|during) (?:another |the next )?',
  later: /^(?:in|after) /,
  durations: [
    [/\b(?:half an? hour|(?:a |an |1 |one )?half hour)\b/, () => 30],
    [/\b(?:a |1 |one )?quarter (?:of an )?hour\b/, () => 15],
    [/\b(?:three|3) quarters of an hour\b/, () => 45],
    [new RegExp(`\\b(${N}) (?:and a half hours?|hours? and a half)\\b`), (m) => num(m[1]) * 60 + 30],
    [new RegExp(`\\b(${N}) ?(?:hours?|hrs?)(?: (?:and )?(${N}) ?(?:minutes?|mins?))?\\b`), (m) => num(m[1]) * 60 + num(m[2])],
    [/\b(\d+) ?h(?: ?(\d+))?\b/, (m) => num(m[1]) * 60 + num(m[2])],
    [new RegExp(`\\b(${N}) ?(?:minutes?|mins?)\\b`), (m) => num(m[1])],
    [/\b(\d+) ?m\b/, (m) => num(m[1])],
    [new RegExp(`\\b(${N}) ?days?\\b`), (m) => num(m[1]) * 1440],
    [new RegExp(`\\b(${N}) ?weeks?\\b`), (m) => num(m[1]) * 10080],
  ],

  // “turn the ad blocker off” becomes “turn off the ad blocker”, and so does “ad blocker off”
  prepare: (s) => s
    .replace(/\b(?:turn|switch|shut|keep|leave)(?: back)? (?!back on\b|on\b|off\b|only\b|just\b|nothing\b)((?:(?!\b(?:turn|switch|shut|keep|leave)\b).)+?) (back on|on|off)\b/g, 'turn $2 $1')
    .replace(/\band ((?:(?!\b(?:turn|switch|and|on|off)\b).)+?) (on|off)$/, 'and turn $2 $1')
    .replace(/^((?:(?!\b(?:turn|switch|disabl\w*|enabl\w*|on|off)\b).)+?) (on|off)(?= for | in |$)/, 'turn $2 $1'),

  // Brings together what sounds alike: “you block” and “uBlock”
  sound: (s) => s.replace(/\byou(?= )/g, 'u').replace(/\bwhy(?= )/g, 'wi').replace(/ /g, '')
    .replace(/wh/g, 'w').replace(/ph/g, 'f').replace(/ght/g, 't').replace(/qu/g, 'kw').replace(/ck|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
    .replace(/ee|ea|ie/g, 'i').replace(/ay|ai|ey|ei/g, 'e').replace(/oo|ou|ew|ue/g, 'u').replace(/ow|oa|oe|au|aw/g, 'o').replace(/y/g, 'i').replace(/z/g, 's')
    .replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/[se]+$/, ''),

  mode: {
    alias: { work: ['office', 'working'], shopping: ['shop'], eco: ['echo', 'economy', 'saver', 'battery saver', 'battery'] },
    word: /\b(?:modes?|profiles?)\b|\bback to normal\b/,
    leave: /\b(?:leave|exit|quit|stop|end|turn off|disable|cancel|get out of)\b.*\b(?:mode|profile)s?\b|\b(?:normal|default|no) (?:mode|profile)\b|\bback to normal\b/,
    save: /\b(?:save|creat\w*|add|new|make|remember)\b.*\b(?:mode|profile)\b/,
    extra: /\b(?:modes?|profiles?|switch|go|going|change|set|enter|into|back|called|named|as|it|me|put|let s|time)\b/g,
    nameIn: (raw) => (/(?:mode|profile)\s+(?:called|named)\s+(.+)$/i.exec(raw) || /(?:save|create|add|make|new|remember)\s+(?:(?:this|that|it|these|as|a|an|the|my|new)\s+)*(.+?)\s+(?:mode|profile)\b/i.exec(raw))?.[1],
  },
  hunt: /\b(?:page|site|website|this|it)\b.*\b(?:broken?|breaks?|breaking|buggy|bugs?|not working|(?:doesn|isn|won) t (?:work\w*|load\w*))\b|\bfind (?:the |which )?(?:culprit|bad extension)\b|\bwhich extension (?:is )?(?:break\w*|block\w*)\b/,
  // Questions, answered with a list. The first one that matches wins.
  ask: {
    history: /^(?:(?:show|open|see) )?(?:me )?(?:the |my )?history$|^what (?:just )?(?:happened|changed)\b/,
    here: /^(?:what|which|who)\b.*\b(?:here|(?:this|the) (?:page|site|website|tab))$|^on this (?:page|site|website|tab)$/,
    reads: /^(?:what|which|who)\b(?=.*\b(?:reads?|sees?|spy|spies|spying|watch\w*|access\w*)\b)(?=.*\b(?:everything|every (?:page|site|website)|all|everywhere)\b)/,
    fresh: /^(?:what|which)\b.*\b(?:new|newest|latest|recent|recently|updated|installed)\b|^(?:new|recent) (?:ones|extensions)$/,
    off: /^(?:what|which|show|list)\b.*\b(?:off|disabled|asleep|sleeping|inactive)$/,
    on: /^(?:what|which|show|list)\b.*\b(?:on|enabled|active|running)$/,
  },
  weigh: /\bweigh\b|\b(?:who|what|which(?: extension)?)(?: is| s)? (?:eat\w*|slow\w*|tak\w*|us\w*)\b/,
};
