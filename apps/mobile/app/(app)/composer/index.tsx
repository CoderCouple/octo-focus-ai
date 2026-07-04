import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { resolveActiveMembership } from "@/features/me/active-workspace";
import { useMe } from "@/features/me/api";
import { useWorkspaceComposers } from "@/features/composer/api";

/**
 * Read-only Composer list. Creating a new composition requires the AI
 * streaming pipeline — that lands on mobile after we ship an on-device
 * inference story (or a mobile-friendly SSE client). For now, mobile
 * consumes what the web produces.
 */
export default function ComposerScreen() {
  const router = useRouter();
  const meQuery = useMe();
  const active = resolveActiveMembership(meQuery.data);
  const composersQuery = useWorkspaceComposers(active?.workspace.id);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 border-b px-5 py-3">
        <Text className="text-muted-foreground text-xs tracking-widest uppercase">
          {active?.workspace.name ?? "Workspace"}
        </Text>
        <Text className="text-foreground text-2xl font-semibold tracking-tight">
          Composer
        </Text>
      </View>

      {composersQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : composersQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">
            Couldn't load compositions.
          </Text>
          <Text className="text-muted-foreground text-xs">
            {(composersQuery.error as Error).message}
          </Text>
        </View>
      ) : (
        <FlatList
          data={composersQuery.data ?? []}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={composersQuery.isFetching}
              onRefresh={() => composersQuery.refetch()}
              tintColor="#fafafa"
            />
          }
          ListEmptyComponent={
            <View className="p-8 items-center">
              <Text className="text-muted-foreground text-sm">
                No compositions yet. Create one on web.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/composer/${item.id}`)}
              className="border-border/60 mx-5 my-2 flex-row items-center justify-between rounded-2xl border bg-card p-4 active:opacity-70"
            >
              <View className="flex-1 pr-3">
                <Text
                  className="text-foreground text-base font-medium"
                  numberOfLines={1}
                >
                  {item.projectName}
                </Text>
                <Text
                  className="text-muted-foreground mt-1 text-xs"
                  numberOfLines={1}
                >
                  {item.messageCount} message{item.messageCount === 1 ? "" : "s"} · updated {formatRelative(item.updatedAt)}
                </Text>
              </View>
              <Text className="text-muted-foreground text-lg">›</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const diffSec = Math.round((Date.now() - then) / 1000);
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.round(diffSec / 3600)}h ago`;
  return `${Math.round(diffSec / 86400)}d ago`;
}
