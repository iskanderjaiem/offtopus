import { html, useEffect, useState } from '../lib/preact.js';
import { sitesIn } from './habits.js';
import { L, LANGS } from './lang.js';
import { IS_POPUP, S, allow, allowed, barAway, canWatchSites, clearCount, copyList, forgetHabits, nameOfKey, openClear, openCopy, openEarlier, openFull, openHistory, openIssue, openShortcuts, openSource, refresh, resetGroups, saveCopy, saveSettings, set, tell, unpin } from './state.js';
import { Icon, Switch } from './parts.js';
import { bare } from './store.js';
import { dayOf } from './words.js';
import { canListen, installLocalVoice, localVoice } from './voice.js';

function Voice() {
  const [state, setState] = useState('');
  useEffect(() => { localVoice().then(setState); }, [L.code]);
  if (!canListen() || !state) return null;
  const install = async () => { setState('downloading'); setState((await installLocalVoice()) ? 'available' : 'failed'); };
  const T = L.settings;
  return html`<div class="setting"><${Icon} name="mic" size=${20}/><div><h2>${T.voice}</h2><p>${T.voiceStates[state] || T.voiceStates.online}</p></div>
    ${state === 'downloadable' && html`<button type="button" class="soft" onClick=${install}>${T.voiceHere}</button>`}</div>`;
}

function Shortcuts() {
  const [list, setList] = useState([]);
  useEffect(() => { chrome.commands.getAll().then(setList); }, []);
  const key = (name) => list.find((c) => c.name === name)?.shortcut || L.settings.keyNone;
  const T = L.settings;
  return html`<div class="setting"><${Icon} name="keyboard" size=${20}/><div><h2>${T.keys}</h2>
    <p class="keys"><span>${T.keyOpen} <kbd>${key('_execute_action')}</kbd></span><span>${T.keyTalk} <kbd>${key('listen')}</kbd></span><span>${T.keyMode} <kbd>${key('next-mode')}</kbd></span><span>${T.keyAll} <kbd>${key('all')}</kbd></span></p></div>
    <button type="button" class="soft" onClick=${openShortcuts}>${T.change}</button></div>`;
}

function Sites() {
  const T = L.settings;
  const sites = Object.entries(S.sites).sort(([a], [b]) => a.localeCompare(b));
  const nameOf = (k) => nameOfKey(k) || (k[0] === 'g' ? T.goneGroup : T.goneExt);
  const say = (keys) => {
    const [on, off] = [false, true].map((cut) => L.listOf(keys.filter((k) => (k[0] === '-') === cut).map((k) => nameOf(bare(k))), 4));
    return [on, off && T.without(off)].filter(Boolean).join(L.comma);
  };
  return html`<div class="setting"><${Icon} name="pin" size=${20}/><div><h2>${T.sites}</h2>
    <p>${sites.length ? T.sitesText : T.sitesNone}</p>
    ${sites.length > 0 && !canWatchSites() && html`<p>${T.sitesPaused}</p>`}
    ${sites.length > 0 && html`<ul class="sites">${sites.map(([site, keys]) => html`<li key=${site}><span><b>${site}</b> ${say(keys)}</span><button type="button" class="quiet" aria-label=${T.forgetSite(site)} title=${T.forgetOne} onClick=${() => unpin({ site, keys, names: say(keys) })}><${Icon} name="close" size=${13}/></button></li>`)}</ul>`}
    <p>${T.habits}${sitesIn(S.habits).length > 0 && html` <button type="button" class="link" onClick=${forgetHabits}>${T.forgetHabits}</button>`}</p></div></div>`;
}

function Copy() {
  const [input] = useState(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => i.files[0] && openCopy(i.files[0]); return i; });
  // Choosing a file closes the popup on some systems: use the full page instead.
  const T = L.settings;
  return html`<div class="setting"><${Icon} name="save" size=${20}/><div><h2>${T.copy}</h2><p>${S.unsynced ? T.copyBig : T.copyText}</p><p>${T.copyHint}</p>
    <div class="pair-buttons"><button type="button" class="soft" onClick=${saveCopy}>${T.copySave}</button><button type="button" class="soft" onClick=${() => (IS_POPUP ? openFull('#reglages') : input.click())}>${T.copyOpen}</button><button type="button" class="soft" onClick=${copyList}>${T.copyList}</button>
    ${S.copies.length > 0 && html`<select value="" aria-label=${T.copyEarlier} onChange=${(e) => openEarlier(Number(e.target.value))}><option value="">${T.copyEarlier}</option>${S.copies.map(({ at }) => html`<option key=${at} value=${String(at)}>${dayOf(at)}</option>`)}</select>`}</div></div></div>`;
}

function Language() {
  const T = L.settings;
  const pick = async (e) => { await saveSettings({ lang: e.target.value }); await refresh(); tell('modes'); };
  return html`<div class="setting"><${Icon} name="translate" size=${20}/><div><h2>${T.lang}</h2><p>${T.langText}</p></div>
    <select value=${S.settings.lang} aria-label=${T.lang} onChange=${pick}><option value="">${T.langAuto}</option>${LANGS.map(({ code, label }) => html`<option key=${code} value=${code}>${label}</option>`)}</select></div>`;
}

function Appearance() {
  const T = L.settings;
  return html`<div class="setting"><${Icon} name="palette" size=${20}/><div><h2>${T.theme}</h2><p>${T.themeText}</p></div>
    <select value=${S.settings.theme} aria-label=${T.theme} onChange=${(e) => saveSettings({ theme: e.target.value })}>${Object.entries(T.themes).map(([code, name]) => html`<option key=${code} value=${code}>${name}</option>`)}</select></div>`;
}

function SearchBar() {
  const T = L.settings;
  const shown = !barAway();
  return html`<div class="setting"><${Icon} name="search" size=${20}/><div><h2>${T.bar}</h2><p>${T.barText}</p></div>
    <${Switch} on=${shown} label=${T.bar} onFlip=${() => { set({ find: false }); saveSettings({ bar: shown ? 'away' : 'shown' }); }}/></div>`;
}

function About() {
  const T = L.settings;
  return html`<div class="setting about"><${Icon} name="code" size=${20}/><div><h2>Offtopus ${chrome.runtime.getManifest().version}</h2><p>${T.about}</p>
    <div class="pair-buttons"><button type="button" class="soft" onClick=${openIssue}>${T.issue}</button><button type="button" class="soft" onClick=${openSource}>${T.source}</button></div></div></div>`;
}

export function SettingsView() {
  const s = S.settings;
  const shops = Object.keys(S.shops);
  const never = shops.filter((k) => S.shops[k].never).length;
  const forget = () => { chrome.storage.local.set({ shops: {} }); set({ shops: {} }); };
  const T = L.settings;
  return html`<div class="settings">
    <h1>${T.title}</h1>
    <div class="setting"><${Icon} name="history" size=${20}/><div><h2>${T.past}</h2><p>${T.pastText}</p></div><button type="button" class="soft" onClick=${openHistory}>${T.pastOpen}</button></div>
    <div class="setting"><${Icon} name="cart" size=${20}/><div><h2>${T.cart}</h2><p>${T.cartText}</p>
      ${shops.length > 0 && html`<p>${T.shops(shops.length, never)} <button type="button" class="link" onClick=${forget}>${T.forget}</button></p>`}</div>
      <${Switch} on=${allowed('remind')} label=${T.cart} onFlip=${() => allow('remind', !allowed('remind'))}/></div>
    <${Sites}/>
    <div class="setting"><${Icon} name="broom" size=${20}/><div><h2>${T.clear}</h2><p>${T.clearText}</p>
      <div class="pair-buttons"><button type="button" class="soft" disabled=${!clearCount()} onClick=${openClear}>${L.clear.start}</button></div></div>
      <div class="sub-setting"><h3>${T.newcomers}</h3><p>${T.newcomersText}</p></div>
      <${Switch} on=${s.newcomers} label=${T.newcomers} onFlip=${() => saveSettings({ newcomers: !s.newcomers })}/>
      <div class="sub-setting"><h3>${T.clean}</h3><p>${T.cleanText}</p>
        <label>${T.cleanDays[0]} <select value=${String(s.unusedDays)} onChange=${(e) => saveSettings({ unusedDays: Number(e.target.value) })}>${[30, 60, 90, 180].map((d) => html`<option key=${d} value=${String(d)}>${T.days(d)}</option>`)}</select> ${T.cleanDays[1]}</label></div>
      <${Switch} on=${allowed('notify')} label=${T.clean} onFlip=${() => allow('notify', !allowed('notify'))}/></div>
    <div class="setting"><${Icon} name="again" size=${20}/><div><h2>${T.reload}</h2><p>${T.reloadText}</p></div>
      <${Switch} on=${s.autoReload} label=${T.reload} onFlip=${() => saveSettings({ autoReload: !s.autoReload })}/></div>
    <${Voice}/>
    <${Shortcuts}/>
    <${Copy}/>
    <div class="setting"><${Icon} name="puzzle" size=${20}/><div><h2>${T.sort}</h2><p>${T.sortText}</p></div><button type="button" class="soft" onClick=${resetGroups}>${T.sortDo}</button></div>
    <${Language}/>
    <${Appearance}/>
    ${IS_POPUP && html`<${SearchBar}/>`}
    <${About}/>
  </div>`;
}
