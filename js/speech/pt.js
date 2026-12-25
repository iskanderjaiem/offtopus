// Giving an order in Portuguese, typed or spoken. Everything is compared without accents or punctuation.

const NUMBERS = { um: 1, uma: 1, 'um par de': 2, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, doze: 12, quinze: 15, vinte: 20, trinta: 30, quarenta: 40, 'quarenta e cinco': 45, cinquenta: 50, sessenta: 60, noventa: 90 };
const N = `\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}`;
const num = (w) => (w === undefined ? 0 : NUMBERS[w] ?? Number(w));

// “desliga”, “desligar”, “desligue”, “desliguem”
const verb = (stem, soft = stem) => `(?:${stem}(?:a|ar)|${soft}(?:e|es|em))`;
const LEAVE = '(?:deix(?:a|ar|e)|mant(?:enha|er|em))';

export default {
  // What people may call each group
  alias: {
    adblock: ['bloqueador', 'bloqueadores', 'bloqueador de anuncios', 'bloqueadores de anuncios', 'bloqueador de anuncio', 'bloqueador de propaganda', 'bloqueadores de propaganda', 'bloqueador de publicidade', 'bloqueadores de publicidade', 'antianuncios', 'anti anuncios', 'adblock', 'adblocks', 'ad block', 'adblocker', 'adblockers', 'anuncios', 'anuncio', 'propaganda', 'propagandas', 'publicidade', 'cookies', 'rastreadores', 'privacidade', 'popups', 'pop ups'],
    productivity: ['produtividade', 'organizacao', 'escritorio', 'notas', 'guias', 'abas', 'capturas', 'capturas de tela', 'prints'],
    cashback: ['cashback', 'cashbacks', 'cash back', 'cupom', 'cupons', 'cupao', 'cupoes', 'codigo promocional', 'codigos promocionais', 'codigos', 'promo', 'promocao', 'promocoes', 'desconto', 'descontos', 'ofertas', 'compras', 'reembolso', 'reembolsos'],
    writing: ['traducao', 'traducoes', 'tradutor', 'tradutores', 'idioma', 'idiomas', 'escrita', 'redacao', 'ortografia', 'corretor', 'corretores', 'gramatica'],
    ai: ['ia', 'i a', 'ai', 'inteligencia artificial', 'chatbot', 'chatbots', 'assistente', 'assistentes'],
    media: ['video', 'videos', 'video e som', 'musica', 'som', 'audio', 'midia', 'youtube', 'streaming', 'filme', 'filmes'],
    social: ['rede', 'redes', 'rede social', 'redes sociais', 'social', 'mensagens', 'conversas', 'chats'],
    games: ['jogo', 'jogos', 'videogame', 'videogames', 'games', 'game'],
    security: ['senha', 'senhas', 'palavra passe', 'palavras passe', 'gerenciador de senhas', 'gerenciadores de senhas', 'gestor de senhas', 'password', 'passwords', 'seguranca', 'antivirus', 'protecao'],
    crypto: ['cripto', 'criptos', 'crypto', 'criptomoeda', 'criptomoedas', 'cripto moedas', 'bitcoin', 'wallet', 'wallets', 'carteira', 'carteiras', 'web3', 'web 3', 'blockchain', 'nft'],
    vpn: ['vpn', 'vpns', 'v p n', 've pe ene', 'proxy', 'proxies', 'rede privada'],
    dev: ['dev', 'devs', 'desenvolvimento', 'desenvolvedor', 'desenvolvedores', 'programacao', 'devtools', 'depuracao'],
    marketing: ['marketing', 'seo', 'analytics', 'linkedin', 'vendas'],
    look: ['aparencia', 'visual', 'tema', 'temas', 'modo escuro', 'modo noturno', 'dark mode', 'personalizacao', 'nova guia', 'nova aba'],
    other: ['outra', 'outras', 'outros', 'resto', 'diversos', 'demais'],
  },

  off: `${LEAVE} (?:desligad|desativad|desabilitad)[oa]s?|(?:coloqu|pon)\\w* em pausa|${verb('deslig', 'desligu')}|${verb('desativ')}|${verb('desabilit')}|${verb('apag', 'apagu')}|${verb('cort')}|${verb('tir')}|${verb('paus')}|${verb('silenci')}|${verb('fech')}|pare|parar|(?<!.)para|suspend(?:a|er|e)|escond(?:a|er|e)|remov(?:a|er|e)`,
  on: `volt(?:a|ar|e) a (?:ligar|ativar|usar|colocar)|(?:re)?${verb('lig', 'ligu')}(?: de novo| novamente)?|(?:re)?${verb('ativ')}(?: de novo| novamente)?|(?:re)?${verb('habilit')}|${verb('us')}|${verb('utiliz')}|${verb('coloc', 'coloqu')}|${verb('inici')}|${verb('acord')}|${verb('retom')}|${verb('restaur')}|${verb('recuper')}|${verb('adicion')}|permit(?:a|ir|e)|abr(?:a|ir|e)|bot(?:a|ar|e)|${LEAVE}`,
  keep: `${LEAVE} (?:so|somente|apenas)|(?:so|somente|apenas) ${LEAVE}|fi(?:ca|car|que) (?:so|somente|apenas) com`,
  again: /^(?:volt|relig|reativ|reabilit|acord|retom|restaur|recuper)| (?:de novo|novamente)$/,
  undo: /^(?:desfaz\w*|desfac\w*|cancela\w*$|cancele$|(?:volta|voltar|volte) atras|revert\w*|(?:deixa|deixar|deixe)(?: tudo)? como (?:estava|antes)|como (?:estava|antes))\b/,
  except: /\b(?:exceto|menos|salvo|tirando|fora|mas nao|a nao ser|com excecao d[aeo]s?)\b/,
  every: /\b(?:tudo|todos?|todas?|cada)\b/,
  extensions: /\bextensoes\b/,
  join: 'e',
  and: /\b(?:e|ou|mais|tambem|depois|assim como|junto com)\b/,
  articles: /^(?:(?:os?|as?|um|uma|uns|umas|meus?|minhas?|todos?|todas?|d[aeo]s?|extensao|extensoes) )+/g,
  filler: /\b(?:por favor|os?|as?|um|uma|uns|umas|meus?|minhas?|seus?|suas?|este|esta|estes|estas|esse|essa|esses|essas|tudo|todos?|todas?|cada|d[aeo]s?|n[ao]s?|em|para|pra|por|com|sobre|extensao|extensoes|complementos?|plugins?|ferramentas?|coisas?|grupos?|categorias?|tipos?|relacionad[oa]s?|obrigad[oa]|agora|ja|ok|bom|entao|ei|oi|me|voce|pode|poderia|quero(?: que)?|ligad[oa]s?|ativad[oa]s?|ativ[oa]s|de novo|novamente|completamente)\b/g,

  // A place: “neste site”, “aqui”, or an address
  here: '(?:n|d|(?:em|para) )?(?:este|esta|esse|essa) (?:site|pagina|loja|guia|aba)(?: web)?|aqui',
  onSite: (label) => `(?:em|no|na) (?:(?:site|pagina) (?:d[aeo] )?)?${label}(?: (?:com|br|pt|net|org|io))*`,
  address: /\b(?:(?:em|no|na)\s+)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s?#]+)?)(?![a-z0-9-])/i,
  named: /\b(?:em|no|na) (?:(?:site|pagina) (?:d[aeo] )?)?((?!este |esta |meus? |minhas? |tod[oa]s? |uma? |pausa\b|modo\b)[a-z0-9]{3,})\b/,
  always: /\b(?:sempre|o tempo todo|toda vez|automaticamente|sistematicamente)\b/g,
  only: /\b(?:so|somente|apenas|unicamente)\b/g,
  never: /\b(?:nunca(?: mais)?|jamais)\b/g,
  without: /^(?:sem|nao|nenhuma?)\b/,
  stopDoing: /\b(?:(?:pare|para|parar|deixa|deixar|deixe) de|nao) (?:lig\w*|ativ\w*|us\w*|utiliz\w*|colo\w*)\b/,
  offWord: 'desligue', onWord: 'ligue',

  // “por dez minutos” is a duration, “daqui a dez minutos” a delay
  lead: '(?:em|daqui a|dentro de|depois de|apos|por|durante) (?:mais |outr[oa]s? )?',
  later: /^(?:em|daqui a|dentro de|depois de|apos) /,
  durations: [
    [/\b(?:uma )?meia hora\b/, () => 30],
    [/\b(?:um )?quarto de hora\b/, () => 15],
    [/\b(?:tres|3) quartos de hora\b/, () => 45],
    [new RegExp(`\\b(${N}) ?(?:h|horas?) e meia\\b`), (m) => num(m[1]) * 60 + 30],
    [new RegExp(`\\b(${N}) ?(?:h|horas?)(?: (?:e )?(${N}) ?(?:min|minutos?))?\\b`), (m) => num(m[1]) * 60 + num(m[2])],
    [/\b(\d+) ?h ?(\d+)\b/, (m) => num(m[1]) * 60 + num(m[2])],
    [new RegExp(`\\b(${N}) ?(?:min|minutos?)\\b`), (m) => num(m[1])],
    [new RegExp(`\\b(${N}) ?dias?\\b`), (m) => num(m[1]) * 1440],
    [new RegExp(`\\b(${N}) ?semanas?\\b`), (m) => num(m[1]) * 10080],
  ],

  // “coloque o bloqueador em pausa” becomes “desligue o bloqueador”, “deixe a VPN desligada” “deixe desligada a VPN”
  prepare: (s) => s
    .replace(/\bdes (liga|ativa)/g, 'des$1')
    .replace(/\b(?:coloqu|coloc|pon)\w* (?!em )(.+?) em pausa\b/g, 'desligue $1')
    .replace(new RegExp(`\\b(${LEAVE}) (?!desligad|desativad|ligad|ativad|so\\b|somente\\b|apenas\\b|de\\b)(.+?) ((?:desligad|desativad|ligad|ativad)[oa]s?)\\b`, 'g'), '$1 $3 $2')
    .replace(/\b(ligue|liga|ligar|ative|ativa|ativar) (.+?) (de novo|novamente)\b/g, '$1 $3 $2'),

  // Brings together what sounds alike: “uidilo” and “Widilo”
  sound: (s) => s.replace(/ /g, '')
    .replace(/w/g, 'u').replace(/ph/g, 'f').replace(/ch/g, 'x').replace(/lh/g, 'l').replace(/nh/g, 'n').replace(/y/g, 'i')
    .replace(/qu|ck|q/g, 'k').replace(/c(?=[ei])|z/g, 's').replace(/c/g, 'k').replace(/g(?=[ei])/g, 'j')
    .replace(/ee|ea/g, 'i').replace(/oo|ou/g, 'u').replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/[sei]+$/, ''),

  mode: {
    alias: { work: ['escritorio', 'trabalhar', 'servico'], shopping: ['compra', 'comprar', 'shopping', 'loja'], eco: ['ecologico', 'economico', 'economia', 'bateria'] },
    word: /\b(?:modos?|perfil|perfis)\b|\bvolt\w* ao normal\b/,
    leave: /\b(?:sai|sair|saia|deixa|deixar|deixe|deslig\w*|desativ\w*|encerr\w*|termin\w*|acab\w*|cancel\w*|fech\w*|pare|parar|fim)\b.*\b(?:modo|perfil)\b|\b(?:modo|perfil) (?:normal|habitual|padrao)\b|\b(?:nenhum|sem) (?:modo|perfil)\b|\bvolt\w* ao normal\b/,
    save: /\b(?:salv\w*|guard\w*|cri(?:a|ar|e)|adicion\w*|novo|memoriz\w*|lembr\w*|faca|fazer)\b.*\b(?:modo|perfil)\b/,
    extra: /\b(?:modos?|perfil|perfis|entr\w*|pass\w*|mud\w*|troc\w*|va|vai|ir|escolh\w*|volt\w*|pro|chamad[oa]|nome|como)\b/g,
    nameIn: (raw) => /(?:modo|perfil)\s+(?:(?:chamado|com o nome(?: de)?)\s+)?(.+)$/i.exec(raw)?.[1],
  },
  hunt: /\b(?:pagina|site|isso|isto)\b.*\b(?:quebrad[oa]s?|quebra\w*|estragad[oa]s?|bugad[oa]s?|nao (?:funciona|carrega|abre|vai)\w*|(?:funciona|vai) mal)\b|\b(?:encontr\w*|ache|achar|procur\w*) (?:o |a )?(?:culpad[oa]|responsavel)\b|\b(?:que|qual) extensao (?:quebra|bloqueia|estraga)\b|\bquem (?:quebra|estraga)\b/,
  // Questions, answered with a list. The first one that matches wins.
  ask: {
    history: /^(?:(?:mostr\w*|abr\w*|ver|veja) )?(?:o |meu )?historico$|^o que (?:aconteceu|mudou|houve)\b/,
    here: /^(?:o que|que|quais|qual|quem)\b.*\b(?:aqui|n?esta pagina|n?este site|nesta guia|nesta aba)$|^(?:nesta pagina|neste site)$/,
    reads: /^(?:o que|que|quais|qual|quem)\b(?=.*\b(?:le|leem|ler|ve|veem|ver|espia\w*|acessa\w*)\b)(?=.*\b(?:tudo|todos|todas|cada pagina)\b)/,
    fresh: /^(?:o que (?:ha|tem) de novo|novidades|quais (?:as )?novidades)\b|^(?:o que|que|quais|qual)\b.*\b(?:nov[oa]s?|recentes?|recentemente|instalad[oa]s?|atualizad[oa]s?)\b|^(?:as )?(?:novas|ultimas|recentes)(?: extensoes)?$/,
    off: /^(?:o que|que|quais|qual|mostr\w*|list\w*|ver)\b.*\b(?:desligad[oa]s?|desativad[oa]s?|inativ[oa]s?|dormindo)$/,
    on: /^(?:o que|que|quais|qual|mostr\w*|list\w*|ver)\b.*\b(?:ligad[oa]s?|ativad[oa]s?|ativ[oa]s?|funcionando|rodando)$/,
  },
  weigh: /\bpes(?:a|ar|e)\b|\b(?:quem|o que|qual)(?: extensao)?(?: (?:esta|e|que|me|mais))* (?:come|comendo|consome|consumindo|gasta|ocupa|usa|usando|atrasa|deixa (?:.+ )?lent[oa]s?)\b/,
};
