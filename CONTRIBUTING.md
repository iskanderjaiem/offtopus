# Contributing

Issues and pull requests are welcome in English.

## Set up

1. Clone the repository and load the folder in `chrome://extensions` (Developer mode, **Load unpacked**).
2. After a change, click the reload icon on the Offtopus card. For the popup alone, closing and reopening it is enough.
3. Run the tests with Node 20 or later. They need no dependency:

```sh
npm test
```

They cover the logic: sorting, commands, modes, site rules, the clear-out, closed tabs, the search for a faulty extension, storage, translations and the manifest. A second set opens Offtopus in your Chrome, with a throwaway profile, and uses it like a person would:

```sh
npm run test:browser
```

Neither covers everything, so please also try your change by hand and say in the pull request what you tried.

## Ground rules

- **Light first.** No page script that runs all the time, no polling, no build step, no new dependency without a good reason.
- **Private.** Nothing leaves the browser. Keep `connect-src 'none'`.
- **No new permission** unless a feature cannot exist without it. Prefer an optional one, asked for when the user turns the feature on.
- **Every change can be undone** by the user, and Offtopus never nags.

## Common changes

| To do this | Look here |
| --- | --- |
| Make an extension land in the right group | `js/classify.js`, then add a case to `tests/classify.test.mjs` |
| Fix or reword a text | `js/lang/en.js`. A new text needs the same key in every file of `js/lang/`: write it in English there too, the maintainer translates it |
| Teach a new spoken or typed phrase | `js/speech/en.js`, then add a case to `tests/commands-en.test.mjs` |
| Change the look | `app.css` |

## Add a language

1. Copy `js/lang/en.js` and `js/speech/en.js`, and translate them.
2. Register the language in `js/lang.js` and `js/commands.js`.
3. Copy `_locales/en/messages.json` to your language’s folder and translate it. The description must stay within 132 characters.

## Propose a change

1. Work on a branch and open a pull request to `main`. The tests run by themselves.
2. Write the title in the imperative: “Fix the timer after a restart”. Pull requests are merged as one commit, so this title stays in the history.
3. If users will notice the change, add a line under `## Unreleased` at the top of `CHANGELOG.md`.

## Release (maintainer)

1. In `CHANGELOG.md`, replace `## Unreleased` with the new version and its date. Raise `version` in `manifest.json` to the same number.
2. Once this is on `main` and the tests pass, open **Actions > Release > Run workflow**. It creates the `v` tag and the GitHub release, with the notes and the zip file.
3. Upload that zip file to the Chrome Web Store dashboard.

A published version never changes. To fix it, publish the next one.

By contributing, you agree that your work is released under the [GPL-3.0](LICENSE).
