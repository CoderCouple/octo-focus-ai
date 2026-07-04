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
import { useMeeting } from "@/features/meetings/api";
import type { TranscriptionStatus } from "@/features/meetings/types";

/**
 * Meeting detail. When transcription is pending, useMeeting auto-polls
 * every 3s until the status flips to done / failed.
 */
export default function MeetingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const meetingQuery = useMeeting(id);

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
          <Text
            className="text-foreground text-base font-medium"
            numberOfLines={1}
          >
            {meetingQuery.data?.title || "Meeting"}
          </Text>
          <View className="mt-1 flex-row items-center gap-2">
            {meetingQuery.data ? (
              <StatusChip status={meetingQuery.data.transcriptionStatus} />
            ) : null}
            {meetingQuery.data?.audioDurationSec ? (
              <Text className="text-muted-foreground text-xs">
                {formatDuration(meetingQuery.data.audioDurationSec)}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {meetingQuery.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : meetingQuery.error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-foreground text-base">
            Couldn't load the meeting.
          </Text>
          <Text className="text-muted-foreground text-xs">
            {(meetingQuery.error as Error).message}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
          refreshControl={
            <RefreshControl
              refreshing={meetingQuery.isFetching}
              onRefresh={() => meetingQuery.refetch()}
              tintColor="#fafafa"
            />
          }
        >
          {meetingQuery.data?.transcriptionStatus === "pending" ? (
            <PendingBanner />
          ) : null}

          {meetingQuery.data?.transcriptionStatus === "failed" ? (
            <FailureBanner
              provider={meetingQuery.data.transcriptionProvider}
              message={meetingQuery.data.transcriptionError}
            />
          ) : null}

          <Text className="text-muted-foreground text-[11px] tracking-wider uppercase">
            Transcript
          </Text>
          <Text className="text-foreground/90 mt-2 text-base leading-relaxed">
            {meetingQuery.data?.transcript?.trim() ||
              "Transcript will appear here once the provider finishes."}
          </Text>

          {meetingQuery.data?.summary ? (
            <View className="mt-8">
              <Text className="text-muted-foreground text-[11px] tracking-wider uppercase">
                Summary
              </Text>
              <Text className="text-foreground/90 mt-2 text-base leading-relaxed">
                {meetingQuery.data.summary}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function PendingBanner() {
  return (
    <View className="border-border/60 bg-card mb-4 flex-row items-center gap-3 rounded-xl border p-3">
      <ActivityIndicator color="#fafafa" />
      <View className="flex-1">
        <Text className="text-foreground text-sm font-medium">
          Transcribing…
        </Text>
        <Text className="text-muted-foreground mt-0.5 text-xs">
          Usually 5–30 seconds. This screen refreshes when it's ready.
        </Text>
      </View>
    </View>
  );
}

function FailureBanner({
  provider,
  message,
}: {
  provider: string | null;
  message: string | null;
}) {
  return (
    <View className="border-border/60 bg-card mb-4 rounded-xl border p-3">
      <Text className="text-foreground text-sm font-medium">
        Transcription failed{provider ? ` (${provider})` : ""}
      </Text>
      {message ? (
        <Text className="text-muted-foreground mt-1 text-xs">{message}</Text>
      ) : null}
    </View>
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
