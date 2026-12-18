# Keeply

La preparación de la beta, los recorridos de validación y los requisitos de distribución están en [release/README.md](release/README.md).

A mobile app for organizing books, movies, TV series, games, and anime,
and keeping a history of each time you enjoy them.

## Current status

Initial library foundation built with Expo SDK 58, React Native, TypeScript in
strict mode, and Expo Router. Includes tab navigation, a local SQLite data
model, manual library CRUD, combined filters and sorting, consumption events,
private notes/context, paginated history, guest mode authentication screens,
and a public-profile preview.

The social foundation now includes Supabase authentication, remote profiles,
username search, follows, public activity feed, public/private lists, blocking,
report submission, generated avatars, and account lifecycle actions. SQLite
continues to provide the local guest database and a queue for offline social
mutations.

Type-checking and navigation tests are available through npm scripts.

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

### Supabase environment

Copy `.env.example` to `.env` and replace the placeholder values with the
project URL and either the publishable key or legacy anon key from Supabase.
Expo only exposes variables prefixed with `EXPO_PUBLIC_` to application code.
The local `.env` file is ignored by Git; never put secret or service-role keys
in the app.

### Supabase project setup

The repository contains the database migration and Edge Functions needed for
authentication, profiles, social features, account deletion, and catalog
search. Run these commands from the project root after installing the
Supabase CLI:

```sh
supabase login
supabase link YOUR_PROJECT_REF
supabase db push --remote --dry-run
supabase db push --remote
```

Configure the catalog provider secrets in Supabase Edge Function Secrets. Do
not put these values in the Expo `.env` file:

```sh
supabase secrets set TMDB_READ_ACCESS_TOKEN=YOUR_TMDB_TOKEN
supabase secrets set RAWG_API_KEY=YOUR_RAWG_KEY
```

Deploy the functions after setting their secrets:

```sh
supabase functions deploy catalog-search
supabase functions deploy account-delete
```

Supabase injects `SUPABASE_URL` and its publishable/anon keys into hosted Edge
Functions. The account deletion function accepts the current publishable-key
format and the legacy anon-key format.

In Supabase Authentication settings, enable the Email provider and set the
Site URL to the browser deployment. Add the following Redirect URLs for email
confirmation and password recovery:

- Browser: `/auth/confirm` and `/auth/reset-password` on each web origin,
  including any development origin used to send emails.
- Installed app: `keeply://auth/confirm` and `keeply://auth/reset-password`.

Keep the Supabase email templates' confirmation link (`{{ .ConfirmationURL }}`)
so the user returns to the redirect requested by the app. Request a new link
after changing the redirects.

For registration with addresses outside the Supabase organization, configure
[custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Supabase's
built-in sender is limited to organization members. If a verification email
doesn't arrive, check Auth Logs around the signup request. Keeply's registration
screen can request another confirmation email for an existing signup.

Use the development server to open the app on a device.
You can also use these commands:

```sh
npm run android
npm run ios
npm run web
```

The web option provides a preview during development. The product targets
iOS and Android.

## Checks and tests

Run the complete local check before committing:

```sh
npm run check
```

This runs TypeScript checking followed by the Jest suite in non-interactive
mode. Each step must pass for the command to succeed.

| Command                 | Purpose                                            |
| ----------------------- | -------------------------------------------------- |
| `npm run typecheck`     | Check TypeScript without emitting files.           |
| `npm test`              | Run the test suite once.                           |
| `npm run test:watch`    | Rerun tests as files change.                       |
| `npm run test:ci`       | Run tests without watch mode, in a single process. |
| `npm run test:coverage` | Run tests and generate a report in `coverage/`.    |
| `npm run format:check`  | Check Prettier formatting for this feature.        |

Tests use `jest-expo`, React Native Testing Library, and Expo Router's testing
helpers. Keep test files under `tests/`, outside `app/`, so they do not become
application routes. Test filenames must end in `.test.ts` or `.test.tsx`.
Import Jest helpers such as `describe`, `it`, and `expect` from `@jest/globals`
so TypeScript can check tests without relying on ambient test globals.

The initial suite loads the real app routes and checks the home screen and
navigation back home from an unknown route. These checks run without a device
or external credentials; they do not replace testing on iOS and Android.

## Project structure

- `app/_layout.tsx`: root navigation layout for Expo Router.
- `app/(tabs)/`: library, search, history, and profile tab screens.
- `app/(tabs)/catalog/`: catalog result preview and import routes.
- `app/(tabs)/item/`: title detail, title form, and consumption form routes.
- `app/auth/`: registration, sign-in, and password-recovery UI.
- `app/share/`: public-profile preview route.
- `src/data/`: SQLite schema, repositories, validations, dates, and drafts.
- `src/catalog/`: normalized catalog contracts and client.
- `supabase/functions/catalog-search/`: provider proxy Edge Function.
- `supabase/functions/account-delete/`: authenticated account deletion function.
- `supabase/migrations/`: Supabase schema and RLS migrations.
- `src/auth/`: authentication contract and local not-configured adapter.
- `src/social/`: remote profiles, follows, lists, feed, blocks, reports, and account APIs.
- `src/lib/supabase.ts`: optional Supabase client configuration.
- `app/+not-found.tsx`: fallback screen for unknown routes.
- `app.json`: Expo configuration and the `keeply://` URL scheme.
- `tsconfig.json`: TypeScript configuration.
- `jest.config.cjs`: Expo-aware test configuration.
- `tests/`: automated tests.

`package-lock.json` is tracked to ensure reproducible installations with `npm ci`.
No external credentials are required to start the local guest experience, but
Supabase configuration is required for authentication, social features, and
catalog search.

### Catalog providers

Catalog searches run through the `catalog-search` Supabase Edge Function. Do
not add provider keys to the Expo app or to `.env`. Configure these secrets in
Supabase instead:

- `TMDB_READ_ACCESS_TOKEN`
- `RAWG_API_KEY`

Open Library and Jikan do not use application keys in Keeply. The app displays
provider credits from the Profile screen and stores each provider identifier
and source URL with imported titles. If a provider is unavailable or
rate-limited, Keeply keeps the other results and offers a retry.

## Dependencies

The initial audit on December 2, 2026 reported three moderate-severity alerts
in the `expo → @expo/fingerprint → minimatch` dependency chain.
`npm audit fix --force` was not applied because it proposes downgrading Expo
to SDK 52. Review updates to this dependency before publishing the app.

After adding the test tooling on the same date, the full online audit reports
20 moderate-severity alerts across the Expo and Jest dependency trees, including
transitive `glob` and `minimatch` dependencies. No high or critical alerts were
reported. These alerts remain unresolved; an offline installation is not a
substitute for an online `npm audit`.
