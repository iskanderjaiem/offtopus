// Which accent Chrome is asked to listen for, with a made-up speech service that only knows some of them.
const KNOWN = ['en-US', 'en-GB'];
let onComputer = 'unavailable';
const heard = [];
globalThis.SpeechRecognition = class {
  static available = async () => onComputer;
  start() {
    heard.push(`${this.lang}${this.processLocally ? ' here' : ''}`);
    setTimeout(() => {
      if (KNOWN.includes(this.lang)) {
        const words = [{ transcript: 'work mode' }];
        this.onresult({ results: [Object.assign(words, { isFinal: true })] });
      } else this.onerror({ error: 'language-not-supported' });
      this.onend?.();
    });
  }
  abort() {}
};
const { listen } = await import('../js/voice.js');
const { speak } = await import('../js/lang.js');

let n = 0;
let failed = 0;
async function check(browser, computer, accents, answer = 'work mode') {
  Object.defineProperty(globalThis, 'navigator', { value: { language: browser }, configurable: true });
  onComputer = computer;
  heard.length = 0;
  const got = await new Promise((resolve) => { listen({ onText() {}, onDone: ([text]) => resolve(text), onError: (error) => resolve(error) }); });
  n++;
  if (heard.join() === accents && got === answer) return;
  failed++;
  console.log(`FAILED ${browser}, ${computer}: listened in ${heard.join()}, got ${got}`);
}
await check('en-US', 'unavailable', 'en-US');
await check('en-GB', 'unavailable', 'en-GB');
await check('en-ZW', 'unavailable', 'en-ZW,en-US');
await check('fr-FR', 'unavailable', 'en-US');
await check('en-GB', 'available', 'en-US here');
await check(undefined, 'unavailable', 'en-US');
KNOWN.push('pt-PT', 'pt-BR', 'nb-NO', 'zh-TW');
await speak('pt');
await check('pt-PT', 'unavailable', 'pt-PT');
await speak('no');
await check('nb', 'unavailable', 'nb-NO');
await speak('zh_TW');
await check('zh-CN', 'unavailable', 'zh-TW');
await speak('en');
KNOWN.length = 0;
await check('en-GB', 'unavailable', 'en-GB,en-US', 'language-not-supported');
console.log(`${n - failed} of ${n} correct`);
if (failed) process.exitCode = 1;
