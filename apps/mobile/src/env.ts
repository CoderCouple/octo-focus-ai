import Constants from "expo-constants";

/**
 * Runtime env shim. Reads from Expo's `extra` (populated in app.config.ts
 * at build time) and falls back to `process.env` for dev + tests.
 * Throws early with a clear message when a required key is missing so we
 * fail at boot rather than deep inside a fetch call.
 */
type Extra = {
  apiUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  webUrl?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

function require(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} is not set. Copy apps/mobile/.env.example → .env and populate it, ` +
        `or set the value in EAS build environment.`,
    );
  }
  return value;
}

export const env = {
  API_URL: require(
    "EXPO_PUBLIC_API_URL",
    extra.apiUrl ?? process.env.EXPO_PUBLIC_API_URL,
  ),
  SUPABASE_URL: require(
    "EXPO_PUBLIC_SUPABASE_URL",
    extra.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL,
  ),
  SUPABASE_ANON_KEY: require(
    "EXPO_PUBLIC_SUPABASE_ANON_KEY",
    extra.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  ),
  WEB_URL: require(
    "EXPO_PUBLIC_WEB_URL",
    extra.webUrl ?? process.env.EXPO_PUBLIC_WEB_URL,
  ),
} as const;
