# Keeply

A mobile app for organizing books, movies, TV series, games, and anime,
and keeping a history of each time you enjoy them.

## Current status

Initial foundation built with Expo SDK 58, React Native, TypeScript in strict
mode, and Expo Router. Includes a welcome screen and a not-found route.
Library features will be implemented in subsequent tasks.

## Requirements

- Node.js 24 (specified in `.nvmrc`).
- npm.
- A device running an SDK 58-compatible version of Expo Go, an Android emulator,
  or an iOS simulator.
- The iOS simulator requires macOS with Xcode.

## Development

```sh
nvm install
nvm use
npm ci
npm start
```

Use the development server to open the app on a device.
You can also use these commands:

```sh
npm run android
npm run ios
npm run web
```

The web option provides a preview during development. The product targets
iOS and Android.

## Project structure

- `app/_layout.tsx`: root navigation layout for Expo Router.
- `app/index.tsx`: home screen.
- `app/+not-found.tsx`: fallback screen for unknown routes.
- `app.json`: Expo configuration and the `keeply://` URL scheme.
- `tsconfig.json`: TypeScript configuration.

`package-lock.json` is tracked to ensure reproducible installations with `npm ci`.
No external credentials are required to run this initial version.

## Dependencies

The initial audit on December 2, 2026 reported three moderate-severity alerts
in the `expo → @expo/fingerprint → minimatch` dependency chain.
`npm audit fix --force` was not applied because it proposes downgrading Expo
to SDK 52. Review updates to this dependency before publishing the app.
