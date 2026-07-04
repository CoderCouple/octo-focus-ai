import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useProjectCanvases } from "@/features/canvas/api";
import { useProjectNotes } from "@/features/notes/api";
import { useProject } from "@/features/projects/api";

type Row =
  | { kind: "section"; label: string }
  | { kind: "note"; id: string; title: string; preview: string }
  | { kind: "canvas"; id: string; title: string; updatedAt: string }
  | { kind: "empty"; label: string };

/**
 * Project detail — shows both notes and canvases in a single flat list
 * with section headers. Tapping a note opens the read screen; tapping
 * a canvas opens the read-only detail (real tldraw rendering ships
 * later).
 */
export default function ProjectDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectQuery = useProject(id);
  const notesQuery = useProjectNotes(id);
  const canvasesQuery = useProjectCanvases(id);

  const loading = notesQuery.isLoading || canvasesQuery.isLoading;
  const notes = notesQuery.data ?? [];
  const canvases = canvasesQuery.data ?? [];

  const rows: Row[] = [
    { kind: "section", label: "Notes" },
    ...(notes.length === 0
      ? [{ kind: "empty" as const, label: "No notes yet." }]
      : notes.map<Row>((n) => ({
          kind: "note",
          id: n.id,
          title: n.title || "Untitled",
          preview: previewFromMd(n.contentMd),
        }))),
    { kind: "section", label: "Canvases" },
    ...(canvases.length === 0
      ? [{ kind: "empty" as const, label: "No canvases yet." }]
      : canvases.map<Row>((c) => ({
          kind: "canvas",
          id: c.id,
          title: c.title || "Untitled",
          updatedAt: c.updatedAt,
        }))),
  ];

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

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(_, i) => `row-${i}`}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={notesQuery.isFetching || canvasesQuery.isFetching}
              onRefresh={() => {
                void notesQuery.refetch();
                void canvasesQuery.refetch();
              }}
              tintColor="#fafafa"
            />
          }
          renderItem={({ item }) => {
            if (item.kind === "section") {
              return (
                <Text className="text-muted-foreground px-5 pt-6 pb-2 text-[11px] tracking-widest uppercase">
                  {item.label}
                </Text>
              );
            }
            if (item.kind === "empty") {
              return (
                <View className="mx-5 my-1 rounded-2xl bg-card p-4">
                  <Text className="text-muted-foreground text-sm">
                    {item.label}
                  </Text>
                </View>
              );
            }
            if (item.kind === "note") {
              return (
                <Pressable
                  onPress={() => router.push(`/(app)/notes/${item.id}`)}
                  className="border-border/60 mx-5 my-1 flex-row items-center justify-between rounded-2xl border bg-card p-4 active:opacity-70"
                >
                  <View className="flex-1 pr-3">
                    <Text
                      className="text-foreground text-base font-medium"
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text
                      className="text-muted-foreground mt-1 text-xs"
                      numberOfLines={2}
                    >
                      {item.preview}
                    </Text>
                  </View>
                  <Text className="text-muted-foreground text-lg">›</Text>
                </Pressable>
              );
            }
            return (
              <Pressable
                onPress={() => router.push(`/(app)/canvas/${item.id}`)}
                className="border-border/60 mx-5 my-1 flex-row items-center justify-between rounded-2xl border bg-card p-4 active:opacity-70"
              >
                <View className="flex-1 pr-3">
                  <Text
                    className="text-foreground text-base font-medium"
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <Text
                    className="text-muted-foreground mt-1 text-xs"
                    numberOfLines={1}
                  >
                    Updated {new Date(item.updatedAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text className="text-muted-foreground text-lg">›</Text>
              </Pressable>
            );
          }}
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
