import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useProjectNotes } from "@/features/notes/api";
import { useProject } from "@/features/projects/api";

/**
 * Pages list for a single project. Read-only for now — tapping a page
 * opens the note read screen.
 */
export default function ProjectDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectQuery = useProject(id);
  const notesQuery = useProjectNotes(id);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 flex flex-row items-center gap-3 border-b px-5 py-3">
        <Pressable
          onPress={() => router.back()}
          className="border-border rounded-md border px-3 py-1"
        >
          <Text className="text-foreground text-xs">Back</Text>
        </Pressable>
        <View className="flex-1">
          <Text className="text-muted-foreground text-xs tracking-widest uppercase">
            Project
          </Text>
          <Text
            className="text-foreground text-lg font-semibold tracking-tight"
            numberOfLines={1}
          >
            {projectQuery.data?.name ?? "…"}
          </Text>
        </View>
      </View>

      {notesQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : notesQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">Couldn't load notes.</Text>
          <Text className="text-muted-foreground text-xs">
            {(notesQuery.error as Error).message}
          </Text>
        </View>
      ) : (
        <FlatList
          data={notesQuery.data ?? []}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={notesQuery.isFetching}
              onRefresh={() => notesQuery.refetch()}
              tintColor="#fafafa"
            />
          }
          ListEmptyComponent={
            <View className="p-8 items-center">
              <Text className="text-muted-foreground text-sm">
                No notes in this project yet.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/notes/${item.id}`)}
              className="border-border/60 mx-5 my-2 flex-row items-center justify-between rounded-2xl border bg-card p-4 active:opacity-70"
            >
              <View className="flex-1 pr-3">
                <Text className="text-foreground text-base font-medium" numberOfLines={1}>
                  {item.title || "Untitled"}
                </Text>
                <Text className="text-muted-foreground mt-1 text-xs" numberOfLines={2}>
                  {previewFromMd(item.contentMd)}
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

function previewFromMd(md: string): string {
  const stripped = md
    .replace(/^#+\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\n+/g, " ")
    .trim();
  return stripped || "No content yet";
}
