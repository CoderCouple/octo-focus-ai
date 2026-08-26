import type { ExpoConfig } from "expo/config";

/**
 * Expo runtime + build config. Same file drives dev, TestFlight, and
 * production — per-env values (bundle id, EAS project id, provider
 * keys) come from process.env so we don't fork this file per profile.
 *
 * Bundle IDs default to "ai.octofocus.mobile" but IOS_BUNDLE_ID +
 * ANDROID_PACKAGE overrides let preview / staging builds sit alongside
 * production installs on the same device.
 */

const variant = (process.env.APP_VARIANT ?? "development").toLowerCase();
const isPreview = variant === "preview";
const isProduction = variant === "production";

const nameSuffix = isProduction ? "" : isPreview ? " (Preview)" : " (Dev)";
const idSuffix = isProduction ? "" : isPreview ? ".preview" : ".dev";

const config: ExpoConfig = {
  name: `OctoFocusAI${nameSuffix}`,
  slug: "octofocus-ai",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "octofocus",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  icon: "./assets/icon.png",
  splash: {
    image: "./assets/splash.png",
    resizeMode: "contain",
    backgroundColor: "#000000",
  },
  updates: {
    // JS-only patches roll out via EAS Update — App Store review only
    // needed for native changes. `channel` is set per profile in eas.json.
    fallbackToCacheTimeout: 0,
    url: process.env.EAS_UPDATE_URL,
  },
  runtimeVersion: {
    // Bind OTA to the native app version so an older shell can't pull
    // a JS bundle built against newer native APIs.
    policy: "appVersion",
  },
  ios: {
    bundleIdentifier:
      process.env.IOS_BUNDLE_ID ?? `ai.octofocus.mobile${idSuffix}`,
    supportsTablet: true,
    infoPlist: {
      // Consent copy names third-party AI providers explicitly so this
      // clears Apple Guideline 5.1.2(i) (Nov 2025). Meeting-record apps
      // that gloss over this line get rejected.
      NSMicrophoneUsageDescription:
        "OctoFocusAI records your meetings so we can transcribe them and turn talking points into structured notes. Recording only starts when you tap the mic — audio is sent to your transcription provider (Deepgram or ElevenLabs) and stored on your own workspace.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package:
      process.env.ANDROID_PACKAGE ?? `ai.octofocus.mobile${idSuffix.replace(/\./g, "_")}`,
    permissions: ["android.permission.RECORD_AUDIO"],
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#000000",
    },
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-updates",
    [
      "expo-audio",
      {
        microphonePermission:
          "OctoFocusAI records your meetings so we can transcribe them into structured notes. Recording only starts when you tap the mic.",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    webUrl: process.env.EXPO_PUBLIC_WEB_URL,
    // Populated by `eas init`. Present in EAS builds via env; local dev
    // ignores it.
    eas: process.env.EAS_PROJECT_ID
      ? { projectId: process.env.EAS_PROJECT_ID }
      : undefined,
  },
};

export default config;
