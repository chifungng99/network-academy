# Contributing

Thanks for helping people understand networks. Contributions of every size are welcome: typo fixes, accuracy corrections, new questions, new lessons and engine features.

## Ground rules

- **Accuracy first.** Cite primary sources. If you correct something, link the source.
- **Original material only.** No copied text, no images you don't have rights to, and **never** real or "remembered" exam questions.
- **Use documentation addresses** (RFC 5737, RFC 3849, RFC 5398). No real organisations' addresses or names.
- **Keep the architecture boundaries:** `src/engine` must not import React or UI code.

## Workflow

1. Fork the repository and create a branch.
2. Run `npm install`, then `npm run dev`.
3. Make your change. For content, follow [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md); for engine work, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
4. Run `npm run format`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run test:e2e` (and `npm run test:deploy` if you touched routing, the build or the base path).
5. Open a pull request describing what changed and why, with sources for technical claims.

## End-to-end tests in other browsers

`npm run test:e2e` runs the browser tests in Chromium, on desktop and phone sizes. That's what CI runs on every pull request. The same tests also run in WebKit (`iphone` and `safari`) and Firefox; CI runs those on release pull requests, and anyone can start the "Other browsers" workflow by hand.

- **Firefox:** `npx playwright install firefox` once, then `npm run test:e2e:firefox`.
- **WebKit:** `npm run test:e2e:webkit`. It runs the tests inside Playwright's own Docker image (free; needs Docker or OrbStack), against the app served from your machine, because Playwright's WebKit doesn't launch on some macOS versions (14.2, for example). Extra arguments go to Playwright: `npm run test:e2e:webkit -- tests/e2e/backup.spec.ts`.

## Reporting inaccuracies

Open an issue with the lesson or simulation, what it says, what is correct, and a source. Accuracy reports are the most valuable contributions this project can receive.
