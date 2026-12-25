// Microphone: Chrome transcribes, we only keep the text of the sentence.

import { L } from './lang.js';

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const local = () => ({ langs: [L.speech], processLocally: true });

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
  const rec = new Recognition();
  rec.lang = L.speech;
  rec.interimResults = true;
  rec.maxAlternatives = 4;
  if ((await localVoice()) === 'available') rec.processLocally = true;
  let over = false;
  const end = (fn, value) => { if (!over) { over = true; fn(value); } };
  rec.onresult = ({ results }) => {
    const last = results[results.length - 1];
    onText([...results].map((r) => r[0].transcript).join(' '));
    if (last.isFinal) end(onDone, [...last].map((a) => a.transcript));
  };
  rec.onerror = ({ error }) => { if (error !== 'aborted') end(onError, error); };
  rec.onend = () => end(onError, 'no-speech');
  rec.start();
  return () => { over = true; rec.abort(); };
}
