import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/providers/auth-provider";

/**
 * Post-auth home. Session summary + entry point into the real data
 * screens (Projects) plus the BlockNote-in-DOM spike we keep around
 * as a smoke-test surface. Workspace switching + a search-first home
 * land after meeting record + composer edit are wired.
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

          <Pressable
            onPress={() => router.push("/(app)/projects")}
            className="border-border/60 bg-card mt-6 flex-row items-center justify-between rounded-2xl border p-5 active:opacity-70"
          >
            <View className="flex-1 pr-3">
              <Text className="text-foreground text-base font-medium">Projects</Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Browse your workspaces and read notes.
              </Text>
            </View>
            <Text className="text-muted-foreground text-lg">›</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(app)/meetings")}
            className="border-border/60 bg-card mt-3 flex-row items-center justify-between rounded-2xl border p-5 active:opacity-70"
          >
            <View className="flex-1 pr-3">
              <Text className="text-foreground text-base font-medium">Meetings</Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Record on device — transcript arrives automatically.
              </Text>
            </View>
            <Text className="text-muted-foreground text-lg">›</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(app)/composer")}
            className="border-border/60 bg-card mt-3 flex-row items-center justify-between rounded-2xl border p-5 active:opacity-70"
          >
            <View className="flex-1 pr-3">
              <Text className="text-foreground text-base font-medium">Composer</Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Read your AI-drafted compositions — editing stays on web.
              </Text>
            </View>
            <Text className="text-muted-foreground text-lg">›</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(app)/spike")}
            className="border-border/60 bg-card mt-3 flex-row items-center justify-between rounded-2xl border p-5 active:opacity-70"
          >
            <View className="flex-1 pr-3">
              <Text className="text-foreground text-base font-medium">
                BlockNote spike
              </Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Read-only smoke test for the Expo DOM + BlockNote transport.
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
