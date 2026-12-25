import { classify, normalize } from '../js/classify.js';
import { EXTENSIONS } from './extensions.mjs';

let ok = 0,
  failed = 0;
for (const [id, l] of Object.entries(EXTENSIONS))
  for (const [name, description, permissions] of l) {
    const r = classify({ name, description, permissions });
    if (r === id) ok++;
    else {
      failed++;
      console.log(`expected ${id}, got ${r}: ${name}`);
    }
  }
// What is compared when you search: no accents, no capitals, and the letters of every alphabet.
const WRITTEN = { 'Correcteur d’Œuvres': 'correcteur d oeuvres', 'Übersetzer für Straßen': 'ubersetzer fur strassen', '広告ブロック・プロ': '広告ブロック プロ', '한국어 사전!': '한국어 사전', 'Переводчик (Beta)': 'переводчик beta' };
for (const [name, want] of Object.entries(WRITTEN)) {
  if (normalize(name) === want) ok++;
  else {
    failed++;
    console.log(`expected “${want}”, got “${normalize(name)}”`);
  }
}
console.log(`${ok} of ${ok + failed} correct`);
if (failed) process.exitCode = 1;
