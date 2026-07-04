import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "@/providers/auth-provider";

/**
 * Boot route. Waits for the first getSession() to resolve, then routes
 * into the authed stack or the sign-in flow. Kept split so we never
 * flash the sign-in screen for a user who has a stored session.
 */
export default function Index() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#fafafa" />
      </View>
    );
  }

  return session ? <Redirect href="/(app)/home" /> : <Redirect href="/(auth)/sign-in" />;
}
