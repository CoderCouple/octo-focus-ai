import { useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";

/**
 * Deep-link landing route for Supabase magic links.
 *
 * Supabase emails a link like
 *   octofocus://auth/callback?code=<pkce_code>
 *
 * The custom scheme is registered in app.config.ts, so tapping the link
 * launches the app and Expo Router matches this route. We exchange the
 * code for a session; onAuthStateChange in <AuthProvider> flips the
 * tree and the boot redirect at app/index.tsx routes us into (app).
 */
export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (params.error) {
        setError(params.error_description ?? params.error ?? "Sign-in failed.");
        return;
      }
      if (!params.code) {
        setError("Magic link is missing the sign-in code.");
        return;
      }
      const { error: err } = await supabase.auth.exchangeCodeForSession(params.code);
      if (cancelled) return;
      if (err) {
        setError(err.message);
        return;
      }
      router.replace("/");
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [params.code, params.error, params.error_description, router]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center px-8">
        {error ? (
          <View className="gap-3">
            <Text className="text-foreground text-lg font-medium">
              Couldn't sign you in
            </Text>
            <Text className="text-muted-foreground text-sm">{error}</Text>
            <Text
              className="text-foreground mt-4 underline"
              onPress={() => router.replace("/(auth)/sign-in")}
            >
              Try again
            </Text>
          </View>
        ) : (
          <View className="items-center gap-4">
            <ActivityIndicator color="#fafafa" />
            <Text className="text-muted-foreground text-sm">Signing you in…</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
