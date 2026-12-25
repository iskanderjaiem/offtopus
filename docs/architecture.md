# How it works

Offtopus is a Manifest V3 extension written in plain JavaScript modules. The files in this repository are the files Chrome runs.

## Two parts

- **The popup and the full page** share `app.html`, `app.css` and `js/app.js`. They are drawn with Preact and htm, bundled in `lib/preact.js`.
- **The service worker**, `js/background.js`, sleeps most of the time. It wakes up for an alarm, a keyboard shortcut, the icon’s menu, a change in the installed extensions, or a site on the user’s list.

No code stays in web pages. Two small functions are injected into the current tab only, and only on demand: one reads slowness figures, the other shows the question card during a search.

## Modules

| Area | Files |
| --- | --- |
| Reading and saving | `store.js` (storage and backup), `state.js` (what is shown, and every action of the interface) |
| Turning on and off | `actions.js` (on, off, timers, undo) |
| Groups | `classify.js` (group from the name, description and permissions), `tiles.js`, `drag.js` |
| Modes | `modes.js` (logic), `modes-run.js` (switching and schedules), `mode-view.js` |
| Commands | `commands.js` (understands a sentence), `speech/` (vocabulary), `voice.js` (microphone), `bar.js`, `words.js` |
| Memory and slowness | `measure.js`, `insights.js`, `heat.js` (the map), `picture.js` (the map as an image) |
| Broken page | `hunt.js` (which question to ask next), `hunt-run.js`, `hunt-view.js`, `page-card.js` |
| Cart reminder | `cart.js` (recognises a cart from its address), `cart-view.js` |
| Suggestions and alerts | `habits.js` (repeated changes on a site), `rights.js` (permissions added by an update), `cards.js` |
| Interface | `parts.js`, `glyphs.js`, `keys.js`, `settings-view.js` |
| Languages | `lang.js`, `lang/en.js`, `lang/fr.js`, `lang/tools.js` |

`hunt.js`, `cart.js`, `rights.js`, `habits.js`, `insights.js` and `modes.js` hold logic with no side effect, so they are easy to test.

## Where data lives

| Storage | Content |
| --- | --- |
| `chrome.storage.local` | Groups, modes, rules, timers, settings, measurements, known permissions |
| `chrome.storage.sync` | A copy of the groups, modes, rules and settings |
| `chrome.storage.session` | What only matters until Chrome closes: undo list, search in progress |

## Permissions

| Permission | Used for |
| --- | --- |
| `management` | Listing extensions and turning them on or off |
| `storage` | Everything in the table above |
| `alarms` | Timers, scheduled modes, and one local check a day |
| `activeTab`, `scripting` | Measuring the current page and asking “Does it work now?” |
| `system.memory` | Comparing free memory before and after an extension is turned off |
| `contextMenus` | The menu of the Offtopus icon |
| `webNavigation` (optional) | Site rules and the cart reminder |
| `notifications` (optional) | The clean-up question, once a week at most |

## Measuring

Chrome gives no figure per extension, so Offtopus compares with and without.

- **Memory**: it turns an extension off, then on again, and compares free memory each time.
- **Slowness**: it reloads the page and adds up the long frames that no script of the site explains. It turns off a whole group first, and only splits it in halves where the page gets faster. An extension is checked again before it is named.

The results are estimates.

## Finding the extension that breaks a page

Offtopus first pauses the suspects all together, to check that an extension is involved at all. It then splits them into two parts that are about equally likely to hide the culprit, reloads the page and asks if it works. Ad blockers and recently updated extensions are more suspect than a notepad, and an extension with no access to the site is left out. The innocent ones are put back, even if the search is abandoned.
