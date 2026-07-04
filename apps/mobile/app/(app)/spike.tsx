import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import BlockNoteViewDom from "@/components/blocknote-view";
import { SAMPLE_NOTE } from "@/lib/sample-note";

/**
 * BlockNote-in-Expo-DOM spike screen. Renders a hand-authored sample
 * note read-only. Success criteria (checked on real iOS + Android
 * devices, not just the simulator):
 *
 *   1. Content renders — headings, paragraphs, lists, inline styles.
 *   2. Scroll works inside the DOM component with native momentum.
 *   3. No blank flash > 500ms on cold start.
 *   4. Theme = dark, matches the RN chrome around it.
 *
 * When those hold, the follow-up PR extracts the 9 custom blocks from
 * apps/web into a shared package and flips this screen to render a
 * live note fetched from the API.
 */
export default function SpikeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 flex flex-row items-center justify-between border-b px-5 py-3">
        <Text className="text-foreground text-base font-medium">BlockNote spike</Text>
        <Pressable
          onPress={() => router.back()}
          className="border-border rounded-md border px-3 py-1"
        >
          <Text className="text-foreground text-xs">Close</Text>
        </Pressable>
      </View>
      <BlockNoteViewDom
        initialContent={SAMPLE_NOTE}
        editable={false}
        theme="dark"
        dom={{ style: { flex: 1, backgroundColor: "#0a0a0a" } }}
      />
    </SafeAreaView>
  );
}
