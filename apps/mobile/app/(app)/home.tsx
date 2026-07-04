import { useRouter } from "expo-router";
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
  const router = useRouter();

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

          <Pressable
            onPress={() => router.push("/(app)/spike")}
            className="border-border/60 bg-card mt-3 flex-row items-center justify-between rounded-2xl border p-5 active:opacity-70"
          >
            <View className="flex-1 pr-3">
              <Text className="text-foreground text-base font-medium">
                BlockNote spike
              </Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Prove Expo DOM + BlockNote before we ship real notes.
              </Text>
            </View>
            <Text className="text-muted-foreground text-lg">›</Text>
          </Pressable>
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
