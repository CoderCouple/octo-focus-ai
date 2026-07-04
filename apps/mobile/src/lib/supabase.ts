import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { env } from "../env";

/**
 * Supabase storage adapter that uses SecureStore on device and falls
 * back to AsyncStorage on web / when SecureStore isn't available (e.g.
 * Expo Go on some devices). SecureStore is Keychain on iOS and encrypted
 * SharedPreferences on Android — the right place for session tokens.
 *
 * Keys must be strictly ASCII and short; SecureStore rejects the long
 * keys Supabase generates by default. We hash the key with a stable
 * prefix to keep things predictable.
 */
const KEY_PREFIX = "supabase.";
const KEY_MAX = 80; // SecureStore's practical limit.

function normalizeKey(key: string): string {
  const cleaned = key.replace(/[^A-Za-z0-9._-]/g, "_");
  const full = `${KEY_PREFIX}${cleaned}`;
  return full.length > KEY_MAX ? full.slice(0, KEY_MAX) : full;
}

const canUseSecureStore = Platform.OS !== "web";

const storageAdapter = canUseSecureStore
  ? {
      getItem: (key: string) => SecureStore.getItemAsync(normalizeKey(key)),
      setItem: (key: string, value: string) =>
        SecureStore.setItemAsync(normalizeKey(key), value),
      removeItem: (key: string) => SecureStore.deleteItemAsync(normalizeKey(key)),
    }
  : AsyncStorage;

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: {
    storage: storageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    // RN doesn't have a URL to sniff on cold start; deep links are handled
    // explicitly in the auth callback route.
    detectSessionInUrl: false,
    flowType: "pkce",
  },
});

export async function getBearerToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}
