import { useRouter } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { resolveActiveMembership } from "@/features/me/active-workspace";
import { useMe } from "@/features/me/api";
import { useProjects } from "@/features/projects/api";

/**
 * Projects list for the user's active workspace. Multi-workspace
 * switching arrives after core flows work; for v1 we pick the first
 * membership and surface its projects.
 */
export default function ProjectsScreen() {
  const router = useRouter();
  const meQuery = useMe();
  const active = resolveActiveMembership(meQuery.data);
  const projectsQuery = useProjects(active?.workspace.id);

  const loading = meQuery.isLoading || projectsQuery.isLoading;
  const refreshing = meQuery.isFetching && !meQuery.isLoading;

  async function onRefresh() {
    await Promise.all([meQuery.refetch(), projectsQuery.refetch()]);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 border-b px-5 py-3">
        <Text className="text-muted-foreground text-xs tracking-widest uppercase">
          {active?.workspace.name ?? "Workspace"}
        </Text>
        <Text className="text-foreground text-2xl font-semibold tracking-tight">
          Projects
        </Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : projectsQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">Couldn't load projects.</Text>
          <Text className="text-muted-foreground text-xs">
            {(projectsQuery.error as Error).message}
          </Text>
          <Pressable
            onPress={() => projectsQuery.refetch()}
            className="border-border mt-3 rounded-md border px-4 py-2"
          >
            <Text className="text-foreground text-sm">Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={projectsQuery.data ?? []}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing || projectsQuery.isFetching}
              onRefresh={onRefresh}
              tintColor="#fafafa"
            />
          }
          ListEmptyComponent={
            <View className="p-8 items-center">
              <Text className="text-muted-foreground text-sm">
                No projects yet. Create one on web to get started.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/projects/${item.id}`)}
              className="border-border/60 mx-5 my-2 flex-row items-center justify-between rounded-2xl border bg-card p-4 active:opacity-70"
            >
              <View className="flex-1 pr-3">
                <Text className="text-foreground text-base font-medium">
                  {item.name}
                </Text>
                {item.description ? (
                  <Text
                    className="text-muted-foreground mt-1 text-sm"
                    numberOfLines={2}
                  >
                    {item.description}
                  </Text>
                ) : null}
              </View>
              <Text className="text-muted-foreground text-lg">›</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}
