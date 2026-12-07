# Repository Guidelines

## Project Structure & Module Organization

Keeply is an Expo/React Native TypeScript app. Application routes live in
`app/`; the `(tabs)` group contains the Library, Search, History, and Profile
screens. Shared UI components are in `src/components/`, design tokens in
`src/theme.ts`, translations in `src/i18n/`, and backend configuration in
`src/lib/`. Tests belong in `tests/` and must not be placed under `app/`, where
Expo Router treats files as routes. Runtime configuration is documented in
`.env.example`; local `.env` files are intentionally ignored.

## Build, Test, and Development Commands

Install dependencies with `npm ci`, then start Expo with `npm start`.
Platform-specific commands are `npm run android`, `npm run ios`, and
`npm run web`. Use `npm run typecheck` for strict TypeScript checking,
`npm test` for the Jest suite, and `npm run check` for the complete CI-style
check. `npm run test:watch` is useful during implementation; coverage is
available with `npm run test:coverage`.

## Coding Style & Naming Conventions

Use TypeScript with strict checking, two-space indentation, double quotes, and
semicolons, matching the existing files. Use PascalCase for React components
(`KeeplyCard.tsx`), camelCase for functions and variables, and lowercase route
filenames required by Expo Router. Keep reusable styles near their component
and use tokens from `src/theme.ts` instead of introducing ad hoc colors or
spacing. Always use curly braces `{}` for all conditional statements (`if`, `else`, `else if`) and loops, even when the block contains a single statement. Always use curly braces for function bodies. Avoid implicit or brace-less control flow.

## Formatting

Use Prettier as the code formatter. Format files automatically on save (format on save).
Follow the project's Prettier configuration (.prettierrc or prettier.config.js).
Do not manually override formatting rules or introduce inconsistent styles.
Format only the files being modified; avoid unrelated formatting changes.

## Testing Guidelines

Tests use Jest, `jest-expo`, and React Native Testing Library. Name files
`*.test.ts` or `*.test.tsx`; test user-visible navigation and behavior rather
than implementation details. Run `npm run check` before opening a pull request.

## Commit & Pull Request Guidelines

Use Conventional Commit-style subjects such as `feat: add library filters`,
`fix: preserve selected locale`, or `docs: update setup instructions`. Keep
commits focused and explain user-facing behavior in the body when needed.
Pull requests should describe the change, list validation commands, link a
related issue when applicable, and include screenshots or a short recording
for visual or navigation changes.

## Security & Configuration

Copy `.env.example` to `.env` for local Supabase configuration. Only use
`EXPO_PUBLIC_` values intended for client exposure; never commit service-role
keys, passwords, or generated credentials. Enforce authorization with Supabase
Row Level Security policies.
