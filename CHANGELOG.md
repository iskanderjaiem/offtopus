# Changelog

The last number of a version goes up for fixes and small improvements, the middle one for a new feature, the first one for a change that affects a saved setup.

## 1.4.3 (December 29, 2026)

- **Added**: the search bar can be put away. Press the arrow beside it: a magnifier stays, and any letter you type brings the bar back. With fewer than ten extensions, it starts that way. To keep it in sight for good, see **Search bar** in the settings.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.4.3/docs/images/1.4.3-search.gif" width="360" alt="One click on the arrow puts the search bar away, and the groups move up. The word “cash” is typed: the bar comes back with two extensions. One more click, and it is gone again.">

- **Added**: during its first two weeks, if Offtopus hides behind Chrome’s puzzle piece, a card says how to pin it. Close it once, and it does not come back.
- **Changed**: with many groups, the memory map no longer gets cut off at the bottom of the popup. It starts as one line, and opens with a click.
- **Changed**: a group of one extension says which one.
- **Changed**: the dark colors are closer to Chrome’s own, and the search bar no longer stands out more than the groups.
- **Fixed**: black icons could hardly be seen on the dark background, nor white ones on the light one. They now have a thin edge.
- **Fixed**: a list of extensions can be pasted as soon as Offtopus is open, without looking for the search field first.
- **Fixed**: after a weighing, an unrelated card could push the result out of sight.
- **Fixed**: “Turn all off”, pressed while a group was still coming back on, left that group on.
- **Fixed**: the scales at the bottom did nothing when the memory map was already in sight. They now only show when there is something further down.

Extension names in the picture are made up.

## 1.4.2 (December 29, 2026)

- **Fixed**: in Vivaldi, the popup was a small strip without any group, and “Page broken?” was missing. Vivaldi tells extensions that no popup is open, even from inside one, so Offtopus drew its full page there. It no longer asks. Thank you to the person who reported it.
- **Fixed**: the search for what slows your pages missed most of the extensions that work before a page appears, as ad blockers and dark modes often do.
- **Fixed**: on a busy computer, that search could also name an innocent extension. Whatever else your computer is doing can only add time, so Offtopus now trusts the lowest of several readings.

## 1.4.1 (December 28, 2026)

- **Fixed**: after a cart, the cashback offer could still show on another page, if you went there in the same tab. It now shows in the cart only.
- **Changed**: when you open Offtopus yourself in a cart, you get your groups as usual, with one line about your cashback above them. The offer still opens by itself when you arrive.

## 1.4.0 (December 25, 2026)

- **Added**: 24 languages, which makes 30. Arabic, simplified and traditional Chinese, Czech, Danish, Dutch, Finnish, Greek, Hebrew, Hindi, Hungarian, Indonesian, Japanese, Korean, Norwegian, Polish, Romanian, Russian, Slovak, Swedish, Thai, Turkish, Ukrainian and Vietnamese join English, French, German, Italian, Portuguese and Spanish. Offtopus speaks the language of Chrome, unless you choose another one in the settings.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.4.0/docs/images/1.4.0-languages.gif" width="360" alt="The popup goes from English to Polish, Arabic, Hindi, then Japanese. An order typed in Japanese turns off the ad blockers for 10 minutes.">

- **Added**: orders and questions in each of them, typed or spoken. “Wyłącz adblocki na 10 minut” and “広告ブロッカーを10分間オフにして” both turn off your ad blockers for ten minutes.
- **Added**: extensions described in one of these languages find their group. Until now, most of them ended up in “Other”. What you have already sorted does not move.
- **Added**: Arabic and Hebrew are laid out from right to left.
- **Changed**: the part of Offtopus that runs in the background takes 15% less memory than in 1.3.0. With 30 languages on board, only yours is loaded.
- **Changed**: a name you gave to a group or a mode stays, even if it is the usual one in another language.
- **Fixed**: “In ten minutes, turn off crypto” turned it off at once. An order can now start with the time, or with an exception.
- **Fixed**: “ai” is an ordinary word in Italian and Romanian, and “ki” in Hungarian. Extensions no longer land in the AI group because of it.
- **Fixed**: on a shop whose own name is a word like “basket”, every page looked like a cart to the cashback reminder.

No native speaker has read these 24 languages yet. If a sentence sounds odd, please tell us.

Extension names in the pictures are made up.

## 1.3.0 (December 25, 2026)

- **Added**: a history. What went on or off, when, and what asked for it: you, a mode, a timer, a site rule, an update. Type “history” in the search field, or open it from the settings. The arrow on a line puts everything back as it was just before, and what you undo can be redone. It stays on your computer for 30 days, without any site name.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.3.0/docs/images/1.3.0-history.gif" width="360" alt="Someone types “what happened?”. The history opens, and one click on a line of the afternoon turns five extensions back on.">

- **Added**: set hours. In the menu of a group or an extension, open **Timer**, then **At set hours**. It is on during the hours you choose and off the rest of the time. In between, you can still change it by hand.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.3.0/docs/images/1.3.0-hours.gif" width="360" alt="The Video & sound group is set to weekends only. It is a Friday: the group goes off.">

- **Added**: favorites. Choose **Favorite** in the menu of an extension, and it gets its own button above the groups.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.3.0/docs/images/1.3.0-favorites.gif" width="360" alt="Snappy Capture becomes a favorite. Its button appears above the groups: one click turns it off, another turns it back on.">

- **Added**: questions. Type or say “what’s off?”, “who can read every page?”, “what works here?” or “what’s new?”.
- **Added**: shared lists. **Copy my list**, in the settings, gives you yours. Paste someone else’s in the search field to see the extensions you are missing.

  <img src="https://raw.githubusercontent.com/iskanderjaiem/offtopus/v1.3.0/docs/images/1.3.0-questions.gif" width="360" alt="“Who can read every page?” lists 13 extensions, and “what’s off?” lists one. A pasted list of three shows the two that are missing, with a button to get each.">

- **Added**: Spanish, Portuguese, German and Italian, for the interface and the commands. Offtopus speaks the language of Chrome, unless you choose another one in the settings. No native speaker has read these four yet: if a sentence sounds odd, please tell us.
- **Added**: site rules for one part of a site, such as `github.com/offtopus`. In the menu of a group or an extension, open **On github.com** and choose the part at the top.
- **Added**: Alt+Shift+O turns everything off, or back on. Each of your first three modes can have its own shortcut too, in the settings.
- **Added**: a mode can start with Chrome. It is in the menu of the mode. Modes can be dragged into the order you like, and groups moved earlier from their menu.
- **Added**: a note on each extension. It is in its menu, under **Details**, next to what the extension can see. The search finds it.
- **Added**: light or dark, whatever the rest of your computer does. It is in the settings, under **Appearance**.
- **Added**: your setup of the last ten days, one copy a day. **Go back to…** is in the settings.
- **Changed**: switches are easier to see in light and dark mode, above all when they are off. With Windows high contrast, buttons keep their edges. Icons are sharp in Declutter.
- **Changed**: a menu no longer jumps above or below its button when you go from one page of it to the next.
- **Changed**: the popup only loads your language, so all of this takes no more memory than 1.2.0.
- **Fixed**: holding Enter down turned a switch on and off again and again. It now counts as one press.
- **Fixed**: “Turn all off”, one extension turned on by hand, then “Turn all off” again: Offtopus forgot the others. “Turn all back on” now means all of them.
- **Fixed**: with Chrome zoomed in to 125% or more, the bottom bar with “Turn all off” was out of sight.
- **Fixed**: when you typed a name in Japanese, Chinese or Korean, the Enter that picks a word also closed the field. Names in these alphabets can now be searched too.
- **Fixed**: a name you were typing went back to the old one if an extension changed in the meantime.
- **Fixed**: when Chrome cannot read or save anything, Offtopus says so instead of doing nothing.
- **Fixed**: the copy synced with your Chrome account could fail with many names in Japanese, Chinese or other alphabets. If there is too much to sync, the settings now say so.
- **Fixed**: very long names no longer spill out of menus and messages. A group name that is cut ends with “…” and shows in full under the mouse.

Extension names and figures in the pictures are made up.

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
