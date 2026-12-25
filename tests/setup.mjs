// The modules only need chrome.i18n to pick a language, which is ready before each test starts.
globalThis.chrome = { i18n: { getUILanguage: () => process.env.OFFTOPUS_LANG || 'en' } };
await (await import('../js/lang.js')).speak();
