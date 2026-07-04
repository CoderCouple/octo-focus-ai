import { useLocalSearchParams, useRouter } from "expo-router";
import { Fragment } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useComposition,
  useCompositionMessages,
} from "@/features/composer/api";
import type {
  ComposerBlock,
  ComposerBlockText,
  CompositionMessage,
} from "@/features/composer/types";

/**
 * Composer detail. Renders the message log — user prompts as chat
 * bubbles, assistant blocks as native text runs (heading / paragraph /
 * list / code). Rich block rendering with the DOM component swaps in
 * once the shared custom-block package lands (blocked on PR 5's
 * follow-up).
 */
export default function ComposerDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const compositionQuery = useComposition(id);
  const messagesQuery = useCompositionMessages(id);

  const loading = compositionQuery.isLoading || messagesQuery.isLoading;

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
          {compositionQuery.data?.title || "Composition"}
        </Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fafafa" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
          refreshControl={
            <RefreshControl
              refreshing={messagesQuery.isFetching}
              onRefresh={() => messagesQuery.refetch()}
              tintColor="#fafafa"
            />
          }
        >
          {(messagesQuery.data ?? []).map((msg) => (
            <MessageRow key={msg.id} message={msg} />
          ))}
          {messagesQuery.data?.length === 0 ? (
            <View className="p-8 items-center">
              <Text className="text-muted-foreground text-sm">
                No messages yet.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function MessageRow({ message }: { message: CompositionMessage }) {
  if (message.role === "user") {
    return (
      <View className="border-border/60 bg-card mb-3 rounded-2xl border p-4">
        <Text className="text-muted-foreground text-[10px] font-medium tracking-widest uppercase">
          You
        </Text>
        <Text className="text-foreground mt-1 text-sm">
          {message.content.text || ""}
        </Text>
      </View>
    );
  }
  const blocks = message.content.blocks ?? [];
  return (
    <View className="mb-4 pl-1">
      <Text className="text-muted-foreground mb-2 text-[10px] font-medium tracking-widest uppercase">
        Composer
      </Text>
      {blocks.length === 0 && message.content.text ? (
        <Text className="text-foreground/90 text-sm leading-relaxed">
          {message.content.text}
        </Text>
      ) : null}
      {blocks.map((block, i) => (
        <Fragment key={i}>{renderBlock(block)}</Fragment>
      ))}
    </View>
  );
}

function renderBlock(block: ComposerBlock) {
  switch (block.type) {
    case "heading": {
      const level = block.props.level;
      const cls =
        level === 1
          ? "text-foreground text-xl font-semibold mt-2"
          : level === 2
            ? "text-foreground text-lg font-semibold mt-2"
            : "text-foreground text-base font-semibold mt-2";
      return <Text className={cls}>{textFrom(block.content)}</Text>;
    }
    case "paragraph":
      return (
        <Text className="text-foreground/90 mt-2 text-sm leading-relaxed">
          {textFrom(block.content)}
        </Text>
      );
    case "bulletListItem":
      return (
        <View className="mt-1 flex-row gap-2 pl-1">
          <Text className="text-muted-foreground">•</Text>
          <Text className="text-foreground/90 flex-1 text-sm leading-relaxed">
            {textFrom(block.content)}
          </Text>
        </View>
      );
    case "numberedListItem":
      return (
        <View className="mt-1 flex-row gap-2 pl-1">
          <Text className="text-muted-foreground">›</Text>
          <Text className="text-foreground/90 flex-1 text-sm leading-relaxed">
            {textFrom(block.content)}
          </Text>
        </View>
      );
    case "richCode":
      return (
        <View className="border-border/60 bg-muted mt-2 rounded-lg border p-3">
          <Text className="text-muted-foreground text-[10px] tracking-wider uppercase">
            {block.props.language || "code"}
          </Text>
          <Text className="text-foreground mt-1 font-mono text-xs">
            {block.props.code}
          </Text>
        </View>
      );
    default:
      return null;
  }
}

function textFrom(content: ComposerBlockText[]): string {
  return content.map((c) => c.text).join("");
}
