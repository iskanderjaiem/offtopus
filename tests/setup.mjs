// The modules only need chrome.i18n to pick a language.
globalThis.chrome = { i18n: { getUILanguage: () => process.env.OFFTOPUS_LANG || 'en' } };
