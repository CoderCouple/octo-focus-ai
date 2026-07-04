import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNote } from "@/features/notes/api";

/**
 * Note read screen. v1 renders the markdown source (`contentMd`) as
 * scrollable text so we can validate the read path end-to-end without
 * depending on the still-in-review BlockNote-in-DOM spike. When the
 * spike lands + custom blocks are extracted into a shared package,
 * this screen swaps the plain-text view for the block editor.
 */
export default function NoteReadScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const noteQuery = useNote(id);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 flex flex-row items-center gap-3 border-b px-5 py-3">
        <Pressable
          onPress={() => router.back()}
          className="border-border rounded-md border px-3 py-1"
        >
          <Text className="text-foreground text-xs">Back</Text>
        </Pressable>
        <Text
          className="text-foreground flex-1 text-base font-medium"
          numberOfLines={1}
        >
          {noteQuery.data?.title || "Note"}
        </Text>
      </View>

      {noteQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : noteQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">Couldn't load the note.</Text>
          <Text className="text-muted-foreground text-xs">
            {(noteQuery.error as Error).message}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
          <Text className="text-foreground text-2xl font-semibold tracking-tight">
            {noteQuery.data?.title || "Untitled"}
          </Text>
          <Text className="text-foreground/90 mt-4 text-base leading-relaxed">
            {noteQuery.data?.contentMd || "This note is empty."}
          </Text>
          <View className="border-border/60 bg-card mt-8 rounded-xl border p-3">
            <Text className="text-muted-foreground text-[11px] tracking-wider uppercase">
              Markdown view
            </Text>
            <Text className="text-muted-foreground mt-1 text-xs">
              Read-only preview. Rich rendering with block support lands in the
              next release.
            </Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
