import { useRouter } from "expo-router";
import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { resolveActiveMembership } from "@/features/me/active-workspace";
import { useMe } from "@/features/me/api";
import { useCreateMeeting } from "@/features/meetings/api";
import { uploadMeetingAudio } from "@/features/meetings/upload";

type Phase = "idle" | "recording" | "stopped" | "saving";

/**
 * New meeting screen. Records mic audio via expo-audio, then uploads
 * the file to POST /meetings/:id/audio. The API auto-transcribes on
 * upload (Deepgram / ElevenLabs behind a flag) — mobile just needs to
 * navigate to the detail screen and let its refetch loop poll.
 */
export default function NewMeetingScreen() {
  const router = useRouter();
  const meQuery = useMe();
  const active = resolveActiveMembership(meQuery.data);
  const createMeeting = useCreateMeeting(active?.workspace.id);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 250);

  const [title, setTitle] = useState("Untitled meeting");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (phase !== "recording") return;
    setElapsedMs(recorderState.durationMillis);
  }, [phase, recorderState.durationMillis]);

  async function ensurePermission(): Promise<boolean> {
    const { granted } =
      await AudioModule.requestRecordingPermissionsAsync();
    if (!granted) {
      Alert.alert(
        "Microphone required",
        "OctoFocusAI needs microphone access to record meetings. Enable it in Settings.",
      );
    }
    return granted;
  }

  async function onStart() {
    setError(null);
    const ok = await ensurePermission();
    if (!ok) return;
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
      setElapsedMs(0);
      setPhase("recording");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start recording.");
    }
  }

  async function onStop() {
    try {
      await recorder.stop();
      setPhase("stopped");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't stop cleanly.");
    }
  }

  async function onSave() {
    if (!active?.workspace.id || !recorder.uri) return;
    setError(null);
    setPhase("saving");
    try {
      const meeting = await createMeeting.mutateAsync({
        title: title.trim() || "Untitled meeting",
      });
      await uploadMeetingAudio({
        meetingId: meeting.id,
        fileUri: recorder.uri,
        mimeType: "audio/m4a",
        durationSec: Math.round(elapsedMs / 1000),
      });
      router.replace(`/(app)/meetings/${meeting.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the meeting.");
      setPhase("stopped");
    }
  }

  const canStart = phase === "idle";
  const canStop = phase === "recording";
  const canSave = phase === "stopped";
  const busy = phase === "saving";
  const seconds = Math.floor(elapsedMs / 1000);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="border-border/60 flex flex-row items-center gap-3 border-b px-5 py-3">
        <Pressable
          onPress={() => router.back()}
          disabled={busy}
          className="border-border rounded-md border px-3 py-1"
        >
          <Text className="text-foreground text-xs">Back</Text>
        </Pressable>
        <Text className="text-foreground flex-1 text-base font-medium">
          New meeting
        </Text>
      </View>

      <View className="flex-1 justify-between p-6">
        <View className="gap-4">
          <View>
            <Text className="text-muted-foreground text-[11px] tracking-wider uppercase">
              Title
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              editable={!busy}
              placeholder="Untitled meeting"
              placeholderTextColor="#525252"
              className="border-border bg-card text-foreground mt-2 rounded-xl border px-4 py-3 text-base"
            />
          </View>

          <View className="border-border/60 bg-card rounded-2xl border p-5">
            <Text className="text-muted-foreground text-[11px] tracking-wider uppercase">
              {phase === "recording"
                ? "Recording…"
                : phase === "stopped"
                  ? "Recorded"
                  : phase === "saving"
                    ? "Saving…"
                    : "Ready"}
            </Text>
            <Text className="text-foreground mt-1 font-mono text-4xl tracking-widest">
              {formatMs(elapsedMs)}
            </Text>
            {phase === "recording" ? (
              <View className="mt-3 flex-row items-center gap-2">
                <View className="bg-destructive size-2 rounded-full" />
                <Text className="text-muted-foreground text-xs">
                  Audio is being captured on-device. Nothing is uploaded until you save.
                </Text>
              </View>
            ) : null}
            {phase === "stopped" ? (
              <Text className="text-muted-foreground mt-3 text-xs">
                Tap Save to upload and start transcription. Discarding backs out.
              </Text>
            ) : null}
          </View>

          {error ? (
            <View className="border-border/60 bg-card rounded-xl border p-3">
              <Text className="text-red-500 text-xs">{error}</Text>
            </View>
          ) : null}
        </View>

        <View className="gap-2">
          {canStart ? (
            <Pressable
              onPress={onStart}
              className="bg-foreground rounded-xl px-4 py-4 active:opacity-80"
            >
              <Text className="text-background text-center text-base font-medium">
                Start recording
              </Text>
            </Pressable>
          ) : null}
          {canStop ? (
            <Pressable
              onPress={onStop}
              className="bg-destructive rounded-xl px-4 py-4 active:opacity-80"
            >
              <Text className="text-center text-base font-medium text-white">
                Stop
              </Text>
            </Pressable>
          ) : null}
          {canSave ? (
            <>
              <Pressable
                onPress={onSave}
                className="bg-foreground rounded-xl px-4 py-4 active:opacity-80"
              >
                <Text className="text-background text-center text-base font-medium">
                  Save + transcribe
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.back()}
                className="border-border rounded-xl border px-4 py-3 active:opacity-70"
              >
                <Text className="text-foreground text-center text-sm">
                  Discard
                </Text>
              </Pressable>
            </>
          ) : null}
          {busy ? (
            <View className="flex-row items-center justify-center gap-2 py-4">
              <ActivityIndicator color="#fafafa" />
              <Text className="text-muted-foreground text-sm">Uploading…</Text>
            </View>
          ) : null}
          <Text className="text-muted-foreground mt-2 text-center text-[11px]">
            Audio is sent to your configured transcription provider (Deepgram or
            ElevenLabs). It's stored in your workspace and never used to train
            third-party models.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
