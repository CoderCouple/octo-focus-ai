import type { ExpoConfig } from "expo/config";

/**
 * Expo runtime + build config. Scheme "octofocus" is what Supabase magic
 * links redirect back into ("octofocus://auth/callback"), and what iOS +
 * Android use as their custom URL scheme.
 *
 * Values that need to change per-env (bundle id, EAS project id, sentry
 * dsn) come from process.env so a single config file drives dev,
 * TestFlight, and production.
 */
const config: ExpoConfig = {
  name: "OctoFocusAI",
  slug: "octofocus-ai",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "octofocus",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  ios: {
    bundleIdentifier: process.env.IOS_BUNDLE_ID ?? "ai.octofocus.mobile",
    supportsTablet: true,
    infoPlist: {
      NSMicrophoneUsageDescription:
        "OctoFocusAI records your meetings so we can transcribe them and turn talking points into structured notes. Recording only starts when you tap the mic — audio is sent to your transcription provider (Deepgram or ElevenLabs) and stored on your own workspace.",
    },
  },
  android: {
    package: process.env.ANDROID_PACKAGE ?? "ai.octofocus.mobile",
    permissions: ["android.permission.RECORD_AUDIO"],
    adaptiveIcon: {
      backgroundColor: "#000000",
    },
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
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
  },
};

export default config;
