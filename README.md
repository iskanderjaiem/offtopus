![Offtopus: eight arms for all your extensions](docs/images/banner.png)

# Offtopus

You have 23 extensions. You use 4.

Offtopus is a Chrome extension that sorts the others into groups. One click puts a whole group to sleep, one more wakes it up.

**[Get it from the Chrome Web Store](https://chromewebstore.google.com/detail/bnbfeddnihlcgpfmnbkjlhbhnfnicacg)**

## Watch it (38 seconds)

[![Watch the video](docs/images/video-en.png)](https://www.youtube.com/watch?v=aOt07jvYCdk)

## What it does

- **Groups**: ad blockers, cashback, AI, productivity. One switch each, and drag and drop between them.
- **Declutter**: one question per extension. The ones you had forgotten go to sleep, and one click brings them back.
- **Modes**: Work, Shopping, Eco. One click changes several groups, another puts everything back.
- **Memory and slowness**: what each extension costs you.
- **Broken page**: a few questions, then the name of the culprit.
- **Site rules and timers**: on here, off there, back in ten minutes.
- **Voice**: “turn off ad blockers for ten minutes”. You can type it too.
- **Reminders**: your cashback before you pay, and a warning when an update asks for new permissions.

| | |
| --- | --- |
| ![One tap for work, one for shopping](docs/images/1-modes.png) | ![Which extension slows Chrome down?](docs/images/2-memory.png) |
| ![Broken site? Here's the culprit](docs/images/3-culprit.png) | ![Your cashback, right before you pay](docs/images/4-cashback.png) |

Extension names and figures in the pictures are made up.

## Privacy

No account, no server, no tracking. Only sync and speech recognition can send data out, and Chrome handles both. See the [privacy policy](PRIVACY.md).

## Run it from the source

There is no build step. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and choose this folder. You need Chrome 127 or later.

## Contribute

Bugs and ideas are welcome in the issues, in English. To change the code, read [CONTRIBUTING.md](CONTRIBUTING.md) and [how it works](docs/architecture.md). Each version is described in the [changelog](CHANGELOG.md).

## Licence

Copyright (C) 2026 Iskander Jaiem, [GPL-3.0](LICENSE). Share it, change it, keep it open. Please give modified copies their own name and mascot. The bundled [libraries](lib/LICENCES.txt) and [font](fonts/LICENCE-Figtree.txt) keep their own licences.
