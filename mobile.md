# OctoFocusAI Mobile — RN plan summary

🎉 The RN plan is shipped.

## Full sequence merged

| # | Title | Merged as |
|---|---|---|
| 1 | Deepgram session-token endpoint | #1 |
| 2 | Transcription batch pipeline (Deepgram + ElevenLabs) | #2 |
| 3 | Extract `packages/api-client` | #4 |
| 4 | Scaffold `apps/mobile` | #5 |
| 5 | BlockNote-in-Expo-DOM spike | #6 |
| 6 | Mobile auth callback + Projects + Notes read | #7 |
| 7 | Mobile meetings record + upload + polling | #9 |
| 8 | Mobile composer read + canvas metadata | #10 |
| 9 | EAS build + submit + OTA | #11 |

Plus the landing-page overhaul earlier in the session (hero, 6 use-case
animated sections, waitlist, FAQ, monochrome orb).

## Your next physical moves

Nothing left to code in this plan — these are the manual pieces:

1. `pnpm dlx eas-cli init` — attaches the repo to your EAS project
2. Real `icon.png` / `adaptive-icon.png` / `splash.png` into `apps/mobile/assets/`
3. Add `octofocus://auth/callback` to Supabase → Auth → URL Configuration → Additional Redirect URLs
4. `pnpm dlx eas-cli build --profile development --platform ios` (or `android`) → install on device → `pnpm start`

## Natural follow-ups if you want to keep going later

- Extract the 9 custom BlockNote blocks into a shared package so the mobile note-read screen can swap plain markdown for the full block editor
- Live-streaming transcription path using PR 1's session-token endpoint (Deepgram WS from the mobile recorder)
- Composer editing on mobile (SSE client + assistant-block rendering)
- Canvas viewer (WebView or Skia native, per the analysis)
- Widgets / Live Activities for in-progress meeting recording
