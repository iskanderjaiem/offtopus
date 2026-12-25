// Microphone: Chrome transcribes, we only keep the text of the sentence.

import { L, codeOf } from './lang.js';

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
// Few accents can be installed on a computer: one per language.
const local = () => ({ langs: [L.speech], processLocally: true });
// Online, the one of the browser is better, if it is the same language: en-GB, es-MX, pt-PT…
const accent = () => { const tag = navigator.language || ''; return tag.includes('-') && codeOf(tag) === L.file ? tag : L.speech; };

export const canListen = () => Boolean(Recognition);

export async function micState() {
  try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch { return 'prompt'; }
}

// Chrome only shows its permission request in a tab, not in a popup.
export async function askMic() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch { return false; }
}

// 'available': the language is installed on the computer, the voice never leaves it.
export async function localVoice() {
  try { return (await Recognition.available?.(local())) || 'unavailable'; } catch { return 'unavailable'; }
}
export async function installLocalVoice() {
  try { return await Recognition.install(local()); } catch { return false; }
}

export async function listen({ onText, onDone, onError }) {
  const here = (await localVoice()) === 'available';
  let over = false;
  let rec;
  const end = (fn, value) => { if (!over) { over = true; fn(value); } };
  const start = (lang) => {
    rec = new Recognition();
    rec.lang = lang;
    rec.interimResults = true;
    rec.maxAlternatives = 4;
    if (here) rec.processLocally = true;
    rec.onresult = ({ results }) => {
      const last = results[results.length - 1];
      onText([...results].map((r) => r[0].transcript).join(' '));
      if (last.isFinal) end(onDone, [...last].map((a) => a.transcript));
    };
    rec.onerror = ({ error }) => {
      // Not an accent it knows: the usual one, then.
      if (error === 'language-not-supported' && lang !== L.speech) { rec.onend = null; start(L.speech); return; }
      if (error !== 'aborted') end(onError, error);
    };
    rec.onend = () => end(onError, 'no-speech');
    rec.start();
  };
  start(here ? L.speech : accent());
  return () => { over = true; rec.abort(); };
}
