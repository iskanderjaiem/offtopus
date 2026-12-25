# Changelog

Version numbers follow [Semantic Versioning](https://semver.org). The last number goes up for a fix, the middle one for a new feature, the first one for a change that affects a saved setup.

## 1.2.0 (December 25, 2026)

- **Added**: Declutter. One question per extension: keep, now and then, or don’t need it. Nothing changes before the end, and one button puts everything back. It is suggested once, and “No thanks” is final.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.2.0/docs/images/1.2.0-declutter.gif" width="360" alt="Fifteen questions go by, one per extension. Then: 20 were on, 13 still are.">

- **Fixed**: turning off an extension that puts tabs to sleep closed all of these tabs. Turn all off, Eco, a weighing and the search for a faulty extension could do it without telling you. Such an extension is now protected.
- **Added**: Undo also reopens the tabs that closed with any other extension. Offtopus needs one more permission for this, `sessions`. Chrome shows no warning for it.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.2.0/docs/images/1.2.0-undo.gif" width="720" alt="Turn all off closes the Side Notes tab and leaves the two sleeping tabs alone. Undo brings Side Notes back.">

- **Changed**: the button that creates a mode says so, and a change made during a mode can be saved to it in one click.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.2.0/docs/images/1.2.0-mode.gif" width="360" alt="A new mode called Evening. Two groups go off, and Save to Evening keeps the change.">

- **Added**: two groups, Social and Games.
- **Changed**: far fewer extensions end up in Other. After the update, only what was in Other is sorted again: your own arrangement does not move.
- **Fixed**: a change is finished even if the popup closes halfway.

Extension names and figures in the pictures are made up.

## 1.1.0 (December 25, 2026)

- **Added**: the settings show the version number, with links to report a problem and to read the source code.

## 1.0.1 (December 25, 2026)

Offtopus is now open source, under the GPL-3.0 licence. Nothing changes in the way it works.

- **Changed**: the summary in the Chrome Web Store starts with groups.
- **Added**: the package includes the licence.

## 1.0.0 (December 24, 2026)

First public version, in English and French.

- **Groups**: extensions are sorted by themselves, one switch turns a whole group on or off, and drag and drop moves them.
- **Modes**: Work, Shopping, Eco or your own, by hand or on a schedule.
- **Weighing**: the memory and the slowness of each extension, on a map.
- **Broken page**: a few questions to find the extension that breaks a site.
- **Site rules and timers**: always on or off on a site, or off for a few minutes.
- **Commands**: spoken or typed, in both languages.
- **Reminders**: cashback in the cart, new permissions after an update, and an optional clean-up question.
