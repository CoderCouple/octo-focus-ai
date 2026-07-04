# OctoFocusAI Mobile

Expo (SDK 54) React Native app that shares `@octofocus/api-client` and
`@octofocus/shared` with the web workspace. Same API contract, same
envelope shape, same Supabase auth — no duplicated types.

## Quick start

1. Install once from the repo root:
   ```
   pnpm install
   ```
2. Copy env vars for local dev:
   ```
   cd apps/mobile
   cp .env.example .env
   # Fill EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY,
   # and EXPO_PUBLIC_API_URL. See services/api/.env for values.
   ```
3. Start the dev server:
   ```
   pnpm start
   ```
4. In another terminal, prebuild native projects (first time only):
   ```
   pnpm prebuild
   pnpm ios      # or `pnpm android`
   ```

## Auth flow

- Sign-in uses Supabase magic links (`signInWithOtp`) with the
  `octofocus://auth/callback` redirect. The scheme is registered via
  `app.config.ts`; the AuthProvider listens for `onAuthStateChange`
  and routes the tree accordingly.
- Session tokens live in **SecureStore** (iOS Keychain / Android
  encrypted SharedPreferences), never in AsyncStorage on device.

## Architecture

- **Routing:** Expo Router (file-based). `app/index.tsx` is the boot
  redirect; `app/(auth)/*` unauthenticated screens; `app/(app)/*`
  session-gated screens.
- **Data:** TanStack Query with a mobile-tuned default (retry 1,
  staleTime 30s, refetchOnWindowFocus off).
- **HTTP:** `src/lib/api.ts` builds a client from
  `@octofocus/api-client` with `getBearerToken` pulling fresh Supabase
  session tokens per request. Same envelope + error shape as web.
- **Styling:** NativeWind v4 with a monochrome token set that mirrors
  the web design system.

## Shipping to devices / stores

See [`DEPLOY.md`](./DEPLOY.md) for the EAS build + submit + OTA workflow.
tl;dr: three profiles — `development` (local dev-client),
`preview` (share link to testers), `production` (App Store + Play Store).

## Why not a shared UI package?

We keep types + data + envelope contracts shared, and let each surface
own its UI. Mobile UI patterns (bottom sheets, native scroll, gesture
handlers) differ enough from the web's shadcn/Radix stack that a
universal component library would slow both sides down.
