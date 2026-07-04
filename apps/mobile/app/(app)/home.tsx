import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/providers/auth-provider";

/**
 * Post-auth home. Placeholder for the real dashboard — proves auth,
 * providers, and env resolution are all wired end-to-end. The Projects
 * list + Notes view arrive in the next PR.
 */
export default function HomeScreen() {
  const { session, signOut } = useAuth();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-between px-6 py-6">
        <View>
          <Text className="text-muted-foreground text-xs tracking-widest uppercase">
            Signed in
          </Text>
          <Text className="text-foreground mt-1 text-xl font-medium">
            {session?.user?.email ?? "unknown"}
          </Text>

          <View className="border-border/60 bg-card mt-6 rounded-2xl border p-5">
            <Text className="text-foreground text-base font-medium">
              Mobile scaffold ready.
            </Text>
            <Text className="text-muted-foreground mt-1 text-sm">
              Next: projects list, note viewer, meeting record.
            </Text>
          </View>
        </View>

        <Pressable
          onPress={signOut}
          className="border-border rounded-xl border px-4 py-3 active:opacity-70"
        >
          <Text className="text-foreground text-center text-sm">Sign out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
