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
import { useWorkspaceMeetings } from "@/features/meetings/api";
import type { TranscriptionStatus } from "@/features/meetings/types";

/**
 * Meetings list for the active workspace. Each row shows transcription
 * state so the user knows whether the transcript's ready to open.
 */
export default function MeetingsScreen() {
  const router = useRouter();
  const meQuery = useMe();
  const active = resolveActiveMembership(meQuery.data);
  const meetingsQuery = useWorkspaceMeetings(active?.workspace.id);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 flex flex-row items-center justify-between border-b px-5 py-3">
        <View className="flex-1">
          <Text className="text-muted-foreground text-xs tracking-widest uppercase">
            {active?.workspace.name ?? "Workspace"}
          </Text>
          <Text className="text-foreground text-2xl font-semibold tracking-tight">
            Meetings
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/(app)/meetings/new")}
          className="bg-foreground rounded-xl px-4 py-2 active:opacity-80"
        >
          <Text className="text-background text-sm font-medium">+ New</Text>
        </Pressable>
      </View>

      {meetingsQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : meetingsQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">Couldn't load meetings.</Text>
          <Text className="text-muted-foreground text-xs">
            {(meetingsQuery.error as Error).message}
          </Text>
        </View>
      ) : (
        <FlatList
          data={meetingsQuery.data ?? []}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={meetingsQuery.isFetching}
              onRefresh={() => meetingsQuery.refetch()}
              tintColor="#fafafa"
            />
          }
          ListEmptyComponent={
            <View className="p-8 items-center">
              <Text className="text-muted-foreground text-sm">
                No meetings yet. Tap “+ New” to record one.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/meetings/${item.id}`)}
              className="border-border/60 mx-5 my-2 flex-row items-center justify-between rounded-2xl border bg-card p-4 active:opacity-70"
            >
              <View className="flex-1 pr-3">
                <Text className="text-foreground text-base font-medium" numberOfLines={1}>
                  {item.title || "Untitled"}
                </Text>
                <View className="mt-1 flex-row items-center gap-2">
                  <StatusChip status={item.transcriptionStatus} />
                  {item.audioDurationSec ? (
                    <Text className="text-muted-foreground text-xs">
                      {formatDuration(item.audioDurationSec)}
                    </Text>
                  ) : null}
                </View>
              </View>
              <Text className="text-muted-foreground text-lg">›</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function StatusChip({ status }: { status: TranscriptionStatus }) {
  const label =
    status === "done"
      ? "Transcribed"
      : status === "pending"
        ? "Transcribing…"
        : status === "failed"
          ? "Failed"
          : "No audio";
  return (
    <View className="border-border/60 rounded-full border px-2 py-0.5">
      <Text className="text-muted-foreground text-[10px] tracking-wider uppercase">
        {label}
      </Text>
    </View>
  );
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
