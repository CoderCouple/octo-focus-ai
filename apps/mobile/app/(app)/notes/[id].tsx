import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmbeddedWebView } from "@/components/embedded-web-view";
import { useNote } from "@/features/notes/api";

/**
 * Note reader/editor. The native shell owns the nav bar (back button,
 * title); the actual BlockNote editor is hosted in a WebView pointing
 * at the web app's focus route. This matches Notion's iOS/Android
 * model: DOM-based editor code stays in one place, native chrome wraps
 * it for a first-class feel.
 */
export default function NoteScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const noteQuery = useNote(id);
  // Live title from the web editor via the RN bridge — takes precedence
  // over the initial API-fetched title so a rename in-editor updates
  // the nav bar immediately (no pull-to-refresh required).
  const [liveTitle, setLiveTitle] = useState<string | null>(null);
  const title = liveTitle ?? noteQuery.data?.title ?? "Note";

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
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
          {title}
        </Text>
      </View>
      <EmbeddedWebView path={`/note/${id}`} onTitleChange={setLiveTitle} />
    </SafeAreaView>
  );
}
