import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";

type Status = "idle" | "submitting" | "sent" | "error";

/**
 * Magic-link sign-in. Supabase emails a link like
 * `octofocus://auth/callback?...` and RN opens it via the app's
 * registered scheme; onAuthStateChange in <AuthProvider> flips the
 * session and index.tsx redirects into (app).
 */
export default function SignInScreen() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("That doesn't look like an email.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setError(null);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { emailRedirectTo: "octofocus://auth/callback" },
    });
    if (err) {
      setError(err.message);
      setStatus("error");
      return;
    }
    setStatus("sent");
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-center px-6">
        <View className="mb-8">
          <Text className="text-foreground text-3xl font-semibold tracking-tight">
            OctoFocusAI
          </Text>
          <Text className="text-muted-foreground mt-2 text-base">
            Notes, canvas, and agents in one workspace.
          </Text>
        </View>

        {status === "sent" ? (
          <View className="border-border/60 bg-card rounded-2xl border p-5">
            <Text className="text-foreground text-base font-medium">
              Check your email.
            </Text>
            <Text className="text-muted-foreground mt-1 text-sm">
              We sent a sign-in link to {email}. Tap it on this device to finish.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            <TextInput
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                if (status === "error") setStatus("idle");
              }}
              placeholder="you@work.com"
              placeholderTextColor="#525252"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              inputMode="email"
              className="border-border bg-card text-foreground rounded-xl border px-4 py-4 text-base"
            />
            <Pressable
              onPress={onSubmit}
              disabled={status === "submitting"}
              className="bg-foreground rounded-xl px-4 py-4 active:opacity-80 disabled:opacity-60"
            >
              {status === "submitting" ? (
                <ActivityIndicator color="#0a0a0a" />
              ) : (
                <Text className="text-background text-center text-base font-medium">
                  Send magic link
                </Text>
              )}
            </Pressable>
            {status === "error" && error ? (
              <Text className="text-red-500 text-xs">{error}</Text>
            ) : null}
            <Text className="text-muted-foreground mt-2 text-xs">
              No password. We'll email you a one-tap sign-in link.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
