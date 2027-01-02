# Cookbook

A private cookbook for the recipes you added yourself. "Cookbook" is a working name.

Built with TypeScript, React and Vite, and served from Cloudflare Workers static assets.

## Install

You need Node 24 or later.

```sh
npm ci
npx playwright install chromium webkit
```

The second command downloads the browsers the tests run in.

## Start

```sh
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

## Check

```sh
npm run check
```

This runs the type check, the linter and all the tests, and fails if any of them fail.
GitHub runs the same command on every pull request.

- Unit tests sit beside the code in `src/`.
- Tests of the whole app through its screens are in `tests/`, and run at phone and tablet sizes.

## Put it online

```sh
npx wrangler login
npm run deploy
```

Deploying is done by hand. The checks on GitHub hold no deploy keys.

## Every screen

- It fits the width of an iPhone 15 and a Galaxy Tab S9 FE and scrolls only up and down.
  `tests/fits-width.ts` checks this.
- Text sizes are written with `--design-px`, so they follow the device's text size setting.
- Pinch zoom stays on until that has been confirmed on both real devices.
- Colours, the font and corners come from `src/styles/`.

## Licences

The [Besley](public/licences/Besley-OFL.txt) font is under the SIL Open Font License.
Fraction characters use [Noto Serif](public/licences/NotoSerif-OFL.txt), under the same licence.
The [card paper](public/licences/Paper002.txt) is public domain.
The licence files are served with the app.
