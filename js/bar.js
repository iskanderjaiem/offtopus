// The top bar: search, type a command, or say it.

import { html, useEffect, useRef } from '../lib/preact.js';
import { pickTranscript } from './commands.js';
import { L } from './lang.js';
import { IS_POPUP, S, answerTo, barHidden, catalog, execute, flipExtension, foldBar, lookAround, onSite, openList, openMicSettings, placeProblem, prepare, read, set, siteHere, weighable } from './state.js';
import { Icon } from './parts.js';
import { matches } from './tiles.js';
import { announce } from './words.js';
import { askMic, canListen, listen, micState } from './voice.js';

let hush = null; // stops the current listening

export function quiet() {
  hush?.();
  hush = null;
  set({ voice: null });
}

const useless = (cmd) => cmd && !cmd.clauses.some((c) => c.all || c.targets.length);

// A command that does not target a specific extension: what it will do, and whether it can be done now.
function special(cmd) {
  if (cmd.undo) return { text: L.bar.undo, ready: true };
  if (cmd.hunt) return onSite() ? { text: L.foot.brokenHint, ready: true } : { text: L.bar.openFirst };
  if (cmd.weigh) return { text: L.bar.weigh, ready: weighable().length > 0 };
  if (cmd.ask === 'history') return { text: L.ask.history, ready: true };
  if (cmd.ask === 'here' && !onSite()) return { text: L.bar.openFirst };
  if (cmd.ask) return { text: ['here', 'reads'].includes(cmd.ask) && !S.sight ? '…' : L.ask[cmd.ask](answerTo(cmd.ask).length), answer: true };
  if (!cmd.mode) return null;
  const { act, name, minutes, unknown } = cmd.mode;
  if (unknown !== undefined) return { text: L.bar.noMode(unknown) };
  if (act === 'save') return { text: L.announce.save(name || L.mode.fresh), ready: true };
  return act === 'leave' ? { text: S.mode ? L.announce.leave : L.report.nothing, ready: Boolean(S.mode) } : { text: L.announce.enter(name, minutes), ready: true };
}

async function heard(alternatives) {
  hush = null;
  const { text, cmd } = pickTranscript(alternatives, catalog(), siteHere());
  // A search, or a question: the answer is the list below the bar.
  if (!cmd || (cmd.ask && cmd.ask !== 'history')) { set({ voice: null, view: 'home', list: null, query: text }); return; }
  const other = special(cmd);
  const problem = other ? !other.ready && other.text
    : useless(cmd) ? (cmd.unknown.length ? L.bar.nobody(cmd.unknown[0]) : L.bar.which) : placeProblem(cmd);
  if (problem) { set({ voice: { state: 'miss', text, message: problem } }); return; }
  set({ voice: { state: 'done', text } });
  await execute(cmd);
  if (S.voice?.state === 'done') set({ voice: null });
}

export async function talk() {
  if (hush) { quiet(); return; }
  let state = await micState();
  if (state === 'prompt' && IS_POPUP) { await chrome.tabs.create({ url: 'app.html#micro' }); window.close(); return; }
  set({ query: '', menu: null, toast: null, list: null, view: 'home' });
  if (state === 'prompt') {
    set({ voice: { state: 'asking' } });
    state = (await askMic()) ? 'granted' : 'denied';
  }
  if (state === 'denied') { set({ voice: { state: 'error', error: 'not-allowed' } }); return; }
  set({ voice: { state: 'listening', text: '' } });
  try {
    hush = await listen({
      onText: (text) => set({ voice: { state: 'listening', text } }),
      onDone: heard,
      onError: (error) => { hush = null; set({ voice: { state: 'error', error } }); },
    });
  } catch { hush = null; set({ voice: { state: 'error', error: 'audio-capture' } }); }
}

// Takes the place of the map while listening.
export function VoicePanel() {
  const v = S.voice;
  const ref = useRef();
  useEffect(() => ref.current.scrollIntoView({ block: 'nearest' }), [v.state]);
  const live = v.state === 'listening' || v.state === 'done';
  const waves = html`<div class="waves" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => html`<i key=${i}></i>`)}</div>`;
  const said = L.capital(v.text || '');
  const texts = {
    asking: L.voice.asking,
    error: [L.voice.errors[v.error] || L.voice.stopped, ''],
    permit: L.voice.permit,
    miss: [L.voice.quote(said), v.message],
  }[v.state] || [said || L.voice.ready, ''];
  return html`<section ref=${ref} class=${`heat voice${live ? ' live' : ''}`} aria-label=${L.voice.label}>
    <p class=${`said${live ? '' : ' small'}`} role="status">${texts[0]}</p>
    ${texts[1] && html`<p>${texts[1]}</p>`}
    ${v.state === 'error' && v.error === 'not-allowed' && html`<button type="button" class="bright" onClick=${openMicSettings}>${L.voice.openMic}</button>`}
    ${v.state === 'permit' && html`<button type="button" class="bright" onClick=${() => { set({ voice: null }); v.go(); }}>${L.voice.agree}</button>`}
    ${live && !v.text && html`<ul class="tries">${L.voice.tries.map((t) => html`<li key=${t}>${t}</li>`)}</ul>`}
    ${live && waves}
    ${!live && html`<button type="button" class="quiet leave" aria-label=${L.close} onClick=${quiet}><${Icon} name="close" size=${15}/></button>`}
  </section>`;
}

export function Bar() {
  const input = useRef();
  const live = S.voice?.state === 'listening';
  const away = barHidden();
  // Ready to type at once. Put away, the field keeps the keyboard, out of sight: nothing typed is lost, not
  // even accents in two keys, or the first letter of a Japanese word.
  useEffect(() => {
    if (!IS_POPUP || S.view !== 'home') return;
    if (away) document.querySelector('main').scrollTop = 0;
    input.current.focus({ preventScroll: true });
  }, [away]);
  const cmd = S.query ? read(S.query) : null;
  useEffect(() => { if (['here', 'reads'].includes(cmd?.ask)) lookAround(); }, [cmd?.ask]);
  const other = cmd && special(cmd);
  const problem = other ? !other.ready && other.text : placeProblem(cmd);
  const blocked = Boolean(problem) || (!other && useless(cmd));
  const submit = async (e) => {
    e.preventDefault();
    // Only one extension found: Enter turns it on or off.
    if (!cmd) { const [only, ...more] = S.query.trim().length > 1 ? matches() : []; if (only && !more.length) await flipExtension(only); return; }
    if (blocked) return;
    set({ query: '' });
    await execute(cmd);
  };
  const lines = () => {
    if (other?.ready || other?.answer) return other.text;
    if (!cmd || problem) return html`<span class="unknown">${problem}</span>`;
    return html`${prepare(cmd).map((s, i) => html`<span key=${i}>${announce(s, S.byId)}</span>`)}
      ${cmd.unknown.map((u) => html`<span key=${u} class="unknown">${L.bar.nothing(u)}</span>`)}
      ${useless(cmd) && !cmd.unknown.length && html`<span class="unknown">${L.bar.which}</span>`}`;
  };
  return html`<header class=${`bar${away ? ' away' : ''}`}><form role="search" onSubmit=${submit}>
    <div class="bar-line"><label class="field"><${Icon} name="search" size=${17}/><span class="sr">${L.bar.label}</span>
      <input ref=${input} id="q" type="text" autocomplete="off" spellcheck="false" placeholder=${L.bar.hint} value=${S.query} tabindex=${away ? -1 : null}
        onKeyDown=${(e) => { if (away && e.key === ' ') e.preventDefault(); }}
        onInput=${(e) => { if (S.voice) quiet(); set({ query: e.target.value, find: true, view: 'home', list: null, menu: null }); }}
        onPaste=${(e) => { if (openList(e.clipboardData?.getData('text') || '')) e.preventDefault(); }}/>
      ${S.query && html`<button type="button" class="quiet" aria-label=${L.bar.clear} onClick=${() => { set({ query: '' }); input.current.focus(); }}><${Icon} name="close" size=${14}/></button>`}
      ${!away && canListen() && html`<button type="button" class="mic" aria-pressed=${String(live)} aria-label=${live ? L.bar.hush : L.bar.talk} title=${live ? L.bar.hush : L.bar.talk} onClick=${talk}><${Icon} name="mic" size=${19}/></button>`}
    </label>${IS_POPUP && !away && html`<button type="button" class="quiet fold" aria-label=${L.bar.fold} title=${L.bar.fold} onClick=${foldBar}><${Icon} name="up" size=${15}/></button>`}</div>
    ${cmd && html`<button type="submit" class="preview" disabled=${blocked}><span>${lines()}</span>${!blocked && html`<kbd>${L.bar.enter}</kbd>`}</button>`}
  </form></header>`;
}
