# OctoFocusAI Mobile — deploy guide

This is the runbook for taking a change from `main` to a phone. It's
opinionated: three build profiles (`development`, `preview`,
`production`) that map to what you actually do — iterate on device,
share a build with testers, ship to the stores.

## One-time setup

### 1. Provider accounts

- **Apple Developer** — https://developer.apple.com/programs/ ($99/year).
  Enroll under your own name for solo / small-team dev; move to an org
  before you take investment.
- **Google Play Console** — https://play.google.com/console/ ($25 one-off).
- **Expo (EAS)** — https://expo.dev/. Free tier is fine to start; the
  Production plan ($199/mo) makes sense once builds fail to fit inside
  the free-tier quota.

### 2. Get your accounts wired into this repo

```bash
cd apps/mobile
pnpm dlx eas-cli login             # Expo account
pnpm dlx eas-cli init              # Attaches this repo to an EAS project
```

`eas init` writes an `EAS_PROJECT_ID` into `app.config.ts`'s `extra.eas`
via `eas.json` — commit whatever it changes.

### 3. Assets

The following files must exist before a production build:

| Path | Size | Notes |
|------|------|-------|
| `assets/icon.png` | 1024×1024 | Full-bleed. Corners get rounded by iOS. |
| `assets/adaptive-icon.png` | 1024×1024 | Foreground only. Background is set to `#000000` in `app.config.ts`. |
| `assets/splash.png` | 1284×2778 (or similar) | Centered logo on a black background. `resizeMode: contain`. |

None of these are checked in yet — provide real ones from the design
system before shipping. Placeholders will fail App Store review.

### 4. Store secrets

Put them in EAS's secret store, not `.env`:

```bash
pnpm dlx eas-cli secret:create --scope project \
  --name EXPO_PUBLIC_API_URL --value https://api.octofocus.ai

pnpm dlx eas-cli secret:create --scope project \
  --name EXPO_PUBLIC_SUPABASE_URL --value <your-value>

pnpm dlx eas-cli secret:create --scope project \
  --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <your-value>
```

For submit-time Google Play, put the service-account JSON at
`apps/mobile/google-play-service-account.json` locally (already
`.easignore`-d) — or use `eas submit --key-path` per-run.

For iOS submit, fill `ascAppId` and `appleTeamId` in `eas.json` after
you've created the record in App Store Connect.

## Build profiles — what maps to what

| Profile | Purpose | Distribution | iOS | Android |
|---------|---------|--------------|-----|---------|
| `development` | Local dev-client (fastest iterate loop) | internal | simulator ipa | apk |
| `development-device` | Dev-client for physical iPhone | internal | device ipa | apk |
| `preview` | Share with testers via link | internal | ipa | apk |
| `production` | App Store / Play Store | store | ipa | aab |

## Everyday workflows

### First time on a device (dev-client)

Only build the dev-client once. All subsequent JS edits hot-reload; only
native changes trigger a rebuild.

```bash
# iOS Simulator
pnpm dlx eas-cli build --profile development --platform ios

# Physical iPhone (needs your Apple ID registered)
pnpm dlx eas-cli build --profile development-device --platform ios

# Android
pnpm dlx eas-cli build --profile development --platform android
```

Install the resulting build on the device (EAS links). Then:

```bash
pnpm start                         # opens the dev-client
```

### Ship a preview to a tester

```bash
pnpm dlx eas-cli build --profile preview --platform all
```

EAS returns a shareable install link (via internal distribution). Send
it to the tester — no App Store account needed.

### Ship a production build

```bash
pnpm dlx eas-cli build --profile production --platform all
pnpm dlx eas-cli submit --profile production --platform ios
pnpm dlx eas-cli submit --profile production --platform android
```

`--platform ios` uploads to App Store Connect (TestFlight). Add
external testers there once it processes; promote to production via
App Store Connect when ready. `--platform android` uploads to the
internal track by default — promote via Play Console.

### Push a JS-only hotfix without an App Store review

```bash
pnpm dlx eas-cli update --branch production --message "fix: crash on X"
```

Only works for changes that don't touch native code. `runtimeVersion:
{ policy: "appVersion" }` in `app.config.ts` guarantees an older shell
won't receive a JS bundle built against newer native APIs.

## Rollback

```bash
pnpm dlx eas-cli update:rollback --branch production
```

## Guideline landmines (Apple)

- **5.1.2(i)** — Nov 2025 rule requiring explicit third-party AI
  provider disclosure. Our `NSMicrophoneUsageDescription` names
  Deepgram and ElevenLabs directly. Do not soften that copy.
- **4.7** — dynamic code execution. We don't ship react-live on
  mobile; the Components surface (the JSX-executing block on web)
  stays web-only.
- **Meeting-recording apps** need a clear consent screen before the
  first recording. The mic-permission prompt handles it, but if you
  add background recording, add an in-app consent UX ahead of the
  permission dialog.

## Guideline landmines (Google)

- **Foreground Service — Microphone** — declare
  `foregroundServiceType="microphone"` and the associated Play Console
  content page before enabling background recording. We only record
  foreground today.
- **Data safety form** — declare that audio and text data are
  transmitted to third-party providers.
