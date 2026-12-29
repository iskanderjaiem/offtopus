# How it works

Offtopus is a Manifest V3 extension written in plain JavaScript modules. The files in this repository are the files Chrome runs.

## Two parts

- **The popup and the full page** share `app.css` and `js/app.js`. They are drawn with Preact and htm, bundled in `lib/preact.js`. The only difference between `popup.html` and `app.html` is a class: that is how the code knows which one it is in, since not every browser gives a right answer to that question.
- **The service worker**, `js/background.js`, sleeps most of the time. It wakes up for an alarm, a keyboard shortcut, the icon’s menu, a change in the installed extensions, a site on the user’s list, or a change asked for in the popup. Turning an extension off can close the open tab, and the popup with it: the service worker is there to finish.

The popup is small, so it puts the groups first. The rest gives way:

- With fewer than ten extensions, the search bar starts put away. The field stays in the page, out of sight, and keeps the keyboard: nothing typed is lost, not even with an input method.
- With so many groups that the memory map would be cut off, it starts as one line. `crowded()` in `state.js` decides.
- During the first two weeks, a card says how to pin Offtopus, if Chrome answers that it is not on the toolbar.

No code stays in web pages. Three small functions are injected into the current tab only, and only on demand: two read slowness figures, the other shows the question card during a search.

## Modules

| Area | Files |
| --- | --- |
| Reading and saving | `store.js` (storage and backup), `state.js` (what is shown, and every action of the interface) |
| Turning on and off | `actions.js` (on, off, timers, undo), `power.js` (the only file that asks Chrome for it), `tabs.js` (the tabs that close with an extension) |
| History | `history.js` (the lines, and how things were before one of them), `history-view.js` |
| Groups and favorites | `classify.js` (group from the name, description and permissions), `clues/` (the words of 24 languages for it), `arrange.js` (who goes where), `tiles.js`, `stars.js`, `drag.js` |
| Modes and hours | `modes.js` (logic), `modes-run.js` (switching, schedules, set hours), `mode-view.js` |
| Clear-out | `declutter.js` (logic), `declutter-run.js` (applies the answers), `declutter-view.js` |
| Commands and questions | `commands.js` (understands a sentence), `speech/` (vocabulary; `common.js` holds the grammar shared by 24 languages), `voice.js` (microphone), `bar.js`, `words.js` |
| A pasted list | `list.js` (reads it), `list-view.js` |
| Memory and slowness | `measure.js`, `insights.js`, `heat.js` (the map), `picture.js` (the map as an image) |
| Broken page | `hunt.js` (which question to ask next), `hunt-run.js`, `hunt-view.js`, `page-card.js` |
| Sites and cart | `cart.js` (recognises a cart, or one part of a site, from its address), `cart-view.js` |
| Suggestions and alerts | `habits.js` (repeated changes on a site), `rights.js` (permissions added by an update), `cards.js` |
| Interface | `parts.js`, `glyphs.js`, `keys.js`, `settings-view.js` |
| Languages | `lang.js` (which one), `lang/` (one file of sentences per language, `build.js` and `fill.js` to write them, `names.js` for their names), `say.js` (the few words of the service worker) |

`hunt.js`, `cart.js`, `rights.js`, `habits.js`, `insights.js`, `modes.js`, `list.js` and `declutter.js` hold logic with no side effect, so they are easy to test.

The popup loads one language, and the clues of that language only when there is a new extension to sort. The service worker loads none: Chrome gives it the few words it needs from `_locales/`, where `npm run words` copies them. If you chose another language than Chrome’s in the settings, the popup leaves these words in storage for it.

## Where data lives

| Storage | Content |
| --- | --- |
| `chrome.storage.local` | Groups, modes, favorites, notes, rules, hours, timers, settings, measurements, known permissions, the history (30 days), a copy of the setup for each of the last ten days |
| `chrome.storage.sync` | A copy of the groups, modes, favorites, notes, rules, hours and settings |
| `chrome.storage.session` | What only matters until Chrome closes: undo list, what “Turn all off” turned off, tabs to reopen, answers of an unfinished clear-out, search in progress |
| `localStorage` | The language and the colors, which the popup needs before anything else |

## Permissions

| Permission | Used for |
| --- | --- |
| `management` | Listing extensions and turning them on or off |
| `storage` | Everything in the table above |
| `alarms` | Timers, scheduled modes, set hours, and one local check a day |
| `activeTab`, `scripting` | Measuring the current page and asking “Does it work now?” |
| `sessions` | Reopening the tabs that closed with an extension. Chrome shows no warning for it |
| `system.memory` | Comparing free memory before and after an extension is turned off |
| `contextMenus` | The menu of the Offtopus icon |
| `webNavigation` (optional) | Site rules and the cart reminder |
| `notifications` (optional) | The clean-up question, once a week at most |

## When several things decide

An extension can be asked for by a site rule, a mode, set hours and a click at the same time. From the strongest to the weakest:

1. **A site that is open.** “Always here” and “Never here” last as long as one tab needs them. If two rules disagree, for example a site and one part of it, “Always” wins: a missing extension is worse than one too many. What the rule changed is put back after the visit.
2. **A mode**, until you leave it. What happens meanwhile outside the mode is remembered, and applied when it ends.
3. **Set hours**, at the minute they start and the minute they end. Between the two they do nothing, so a click is never undone behind your back.

## The history

Every change goes through `power.js`, with the reason that asked for it. If Chrome reports a change that did not, it comes from outside Offtopus, and the history says so. An extension that goes off and on within a few seconds during its own update is left out.

A line holds the identifiers that went on and off, never the site. To go back to a moment, Offtopus reads the lines after it from the last to the first and turns each extension back to what it was. That is a change like any other: it has its own line, and it can be undone.

## Tabs that close with an extension

When an extension goes off, Chrome closes every tab that shows one of its own pages, and does not reopen them when it comes back. For a notepad that is a nuisance. For an extension that replaces idle tabs with its own page, it can be dozens of tabs.

- Before and after each change, Offtopus compares the list of recently closed tabs. It keeps the number Chrome gives to each new one, never an address: Chrome does not tell it. Undo gives these numbers back to Chrome, which reopens the tabs in place, with their group and their pin.
- Chrome only remembers the last 25. An extension that keeps tabs asleep is therefore protected as soon as it is seen, and with more than 25 of its tabs open it stays on, unless the user insists.
- Such an extension is never paused by a weighing or by the search for a faulty extension.
- To count the tabs of other extensions without the `tabs` permission, Offtopus asks Chrome to run an empty function in each tab. Chrome refuses, and its reason is not the same for a website and for another extension’s page.

## Measuring

Chrome gives no figure per extension, so Offtopus compares with and without.

- **Memory**: it turns an extension off, then on again, and compares free memory each time.
- **Slowness**: it reloads the page and adds up the long frames that no script of the site explains. Chrome does not count them yet when a page has just been born, so Offtopus also asks the new page for an answer and times it: the page can only answer once the extensions are done. It turns off a whole group first, and only splits it in halves where the page gets faster. Whatever else the computer is doing can only add time, so the lowest of several readings is the right one. An extension is checked again, alone, before it is named.

The results are estimates.

## Finding the extension that breaks a page

Offtopus first pauses the suspects all together, to check that an extension is involved at all. It then splits them into two parts that are about equally likely to hide the culprit, reloads the page and asks if it works. Ad blockers and recently updated extensions are more suspect than a notepad, and an extension with no access to the site is left out. The innocent ones are put back, even if the search is abandoned.
