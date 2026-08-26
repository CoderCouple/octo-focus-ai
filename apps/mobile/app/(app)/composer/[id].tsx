import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmbeddedWebView } from "@/components/embedded-web-view";
import { useComposition } from "@/features/composer/api";

/**
 * Composer surface. The SSE-driven assistant editor with custom
 * blocks (richCode, etc.) lives on the web; RN hosts a WebView
 * pointing at `/composer/{id}` so mobile users get the full editing
 * experience without a native rebuild of the streaming block engine.
 */
export default function ComposerDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const compositionQuery = useComposition(id);
  const [liveTitle, setLiveTitle] = useState<string | null>(null);
  const title = liveTitle ?? compositionQuery.data?.title ?? "Composition";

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
      <EmbeddedWebView path={`/composer/${id}`} onTitleChange={setLiveTitle} />
    </SafeAreaView>
  );
}
