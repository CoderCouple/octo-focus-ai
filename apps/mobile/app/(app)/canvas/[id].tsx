import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCanvas } from "@/features/canvas/api";

/**
 * Canvas detail — read-only metadata only for v1.
 *
 * Real tldraw rendering on mobile is a Phase-2 investment (either a
 * WebView wrapper of the web canvas page for private canvases, or a
 * ground-up Skia rebuild for public / share-link canvases). Neither
 * lands here; this screen tells the user honestly and points them at
 * the web app.
 */
export default function CanvasDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const canvasQuery = useCanvas(id);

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
          {canvasQuery.data?.title || "Canvas"}
        </Text>
      </View>

      {canvasQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : canvasQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">Couldn't load canvas.</Text>
          <Text className="text-muted-foreground text-xs">
            {(canvasQuery.error as Error).message}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
          refreshControl={
            <RefreshControl
              refreshing={canvasQuery.isFetching}
              onRefresh={() => canvasQuery.refetch()}
              tintColor="#fafafa"
            />
          }
        >
          <View className="border-border/60 bg-card rounded-2xl border p-5">
            <Text className="text-muted-foreground text-[11px] tracking-wider uppercase">
              Canvas
            </Text>
            <Text className="text-foreground mt-1 text-xl font-semibold tracking-tight">
              {canvasQuery.data?.title}
            </Text>
            <Text className="text-muted-foreground mt-3 text-xs">
              Updated{" "}
              {canvasQuery.data?.updatedAt
                ? new Date(canvasQuery.data.updatedAt).toLocaleString()
                : "—"}
            </Text>
          </View>

          <View className="border-border/60 bg-card mt-4 rounded-2xl border p-5">
            <Text className="text-foreground text-base font-medium">
              Canvas viewing on mobile is coming
            </Text>
            <Text className="text-muted-foreground mt-2 text-sm leading-relaxed">
              tldraw runs in the browser today. Open this canvas on the web
              app to view or edit. A native viewer (WebView-hosted for
              private canvases, Skia-native for public shares) is on the
              roadmap.
            </Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
