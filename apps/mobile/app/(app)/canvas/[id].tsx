import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmbeddedWebView } from "@/components/embedded-web-view";
import { useCanvas } from "@/features/canvas/api";

/**
 * Canvas surface. tldraw is DOM-only, so like the notes editor this
 * screen hands the pane to a WebView loading `/canvas/{id}` on the web
 * app. Native nav bar wraps it so back-gesture and title feel first-
 * class; the tldraw viewport gets the rest of the screen.
 */
export default function CanvasScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const canvasQuery = useCanvas(id);
  const [liveTitle, setLiveTitle] = useState<string | null>(null);
  const title = liveTitle ?? canvasQuery.data?.title ?? "Canvas";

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
      <EmbeddedWebView path={`/canvas/${id}`} onTitleChange={setLiveTitle} />
    </SafeAreaView>
  );
}
