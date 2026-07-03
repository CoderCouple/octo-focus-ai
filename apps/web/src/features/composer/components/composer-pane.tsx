"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Code2,
  Heading as HeadingIcon,
  List,
  ListOrdered,
  Loader2,
  Send,
  Text,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics/posthog";
import { streamComposerApi } from "../api/composers-client-api";
import { composerKeys } from "../constants";
import { useCompositionMessages, useProjectComposition } from "../hooks/use-composers";
import type { ComposerBlock, Composition, CompositionMessage } from "../types";

export interface ComposerPaneProps {
  projectId: string;
  /**
   * Called when the user clicks "Add to note" on a block card.
   * Wired to `NotesEditorHandle.insertBlock` in the parent split view.
   */
  onInsertBlock?: (block: ComposerBlock) => void;
  /** Optional preloaded data to skip a client-side round trip. */
  initialComposition?: Composition;
  initialMessages?: CompositionMessage[];
}

export function ComposerPane({
  projectId,
  onInsertBlock,
  initialComposition,
  initialMessages,
}: ComposerPaneProps) {
  const { data: composition } = useProjectComposition(projectId, initialComposition);
  const { data: messages = [] } = useCompositionMessages(composition?.id, initialMessages);
  const qc = useQueryClient();
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingBlocks, setStreamingBlocks] = useState<ComposerBlock[]>([]);
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll to newest content on any thread change.
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingBlocks, pendingUserMessage]);

  async function handleSend() {
    const text = input.trim();
    if (!text || isStreaming || !composition) return;
    setInput("");
    setError(null);
    setPendingUserMessage(text);
    setStreamingBlocks([]);
    setIsStreaming(true);
    track("composer.send", { compositionId: composition.id, chars: text.length });
    await streamComposerApi(composition.id, text, {
      onBlock: (block) => setStreamingBlocks((prev) => [...prev, block]),
      onDone: async () => {
        setIsStreaming(false);
        setPendingUserMessage(null);
        setStreamingBlocks([]);
        await qc.invalidateQueries({ queryKey: composerKeys.messages(composition.id) });
      },
      onError: (message) => {
        setIsStreaming(false);
        setError(message);
        setPendingUserMessage(null);
        setStreamingBlocks([]);
      },
    });
  }

  return (
    <div className="bg-background flex h-full flex-col">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !pendingUserMessage ? (
          <EmptyState />
        ) : null}
        {messages.map((m) => (
          <MessageRow key={m.id} message={m} onInsertBlock={onInsertBlock} />
        ))}
        {pendingUserMessage ? <UserBubble text={pendingUserMessage} /> : null}
        {streamingBlocks.length > 0 || isStreaming ? (
          <AssistantBubble
            blocks={streamingBlocks}
            isStreaming={isStreaming}
            onInsertBlock={onInsertBlock}
          />
        ) : null}
        {error ? (
          <p className="text-destructive text-sm">Composer failed: {error}</p>
        ) : null}
      </div>
      <div className="border-t p-3">
        <div className="relative">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Ask Composer to research, draft, or explain…"
            rows={2}
            className="resize-none pr-11"
          />
          <Button
            size="icon"
            variant="ghost"
            className="absolute right-1 bottom-1 size-8"
            disabled={!input.trim() || isStreaming || !composition}
            onClick={() => void handleSend()}
            aria-label="Send"
          >
            {isStreaming ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 py-16 text-center text-sm">
      <p className="font-medium">Composer</p>
      <p className="max-w-xs">
        Ask a question and the answer comes back as block cards. Click{" "}
        <span className="font-medium">Add to note</span> on any card to drop it into the note next to you.
      </p>
    </div>
  );
}

function MessageRow({
  message,
  onInsertBlock,
}: {
  message: CompositionMessage;
  onInsertBlock?: (block: ComposerBlock) => void;
}) {
  if (message.role === "user") {
    return <UserBubble text={message.content.text ?? ""} />;
  }
  const blocks = message.content.blocks ?? [];
  return (
    <AssistantBubble blocks={blocks} isStreaming={false} onInsertBlock={onInsertBlock} />
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="bg-foreground text-background max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap">
        {text}
      </div>
    </div>
  );
}

function AssistantBubble({
  blocks,
  isStreaming,
  onInsertBlock,
}: {
  blocks: ComposerBlock[];
  isStreaming: boolean;
  onInsertBlock?: (block: ComposerBlock) => void;
}) {
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => (
        <BlockCard key={i} block={block} onInsertBlock={onInsertBlock} />
      ))}
      {isStreaming ? (
        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <Loader2 className="size-3 animate-spin" />
          <span>Composing…</span>
        </div>
      ) : null}
    </div>
  );
}

function BlockCard({
  block,
  onInsertBlock,
}: {
  block: ComposerBlock;
  onInsertBlock?: (block: ComposerBlock) => void;
}) {
  const meta = blockMeta(block);
  return (
    <div
      className="group border-border bg-card hover:border-foreground/40 relative rounded-lg border p-3 transition-colors"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("application/x-octofocus-composer-block", JSON.stringify(block));
        e.dataTransfer.effectAllowed = "copy";
      }}
    >
      <div className="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-[10px] font-medium tracking-wide uppercase">
        {meta.icon}
        <span>{meta.label}</span>
      </div>
      <BlockPreview block={block} />
      {onInsertBlock ? (
        <Button
          size="sm"
          variant="secondary"
          className="absolute top-2 right-2 h-6 gap-1 px-2 text-xs opacity-0 transition-opacity group-hover:opacity-100"
          onClick={() => onInsertBlock(block)}
        >
          <ArrowUpRight className="size-3" />
          Add to note
        </Button>
      ) : null}
    </div>
  );
}

function BlockPreview({ block }: { block: ComposerBlock }) {
  if (block.type === "heading") {
    const text = block.content[0]?.text ?? "";
    const sizeClass =
      block.props.level === 1
        ? "text-lg font-semibold"
        : block.props.level === 2
          ? "text-base font-semibold"
          : "text-sm font-semibold";
    return <p className={sizeClass}>{text}</p>;
  }
  if (block.type === "paragraph") {
    const text = block.content[0]?.text ?? "";
    return <p className="text-sm whitespace-pre-wrap">{text}</p>;
  }
  if (block.type === "bulletListItem") {
    return (
      <p className="text-sm whitespace-pre-wrap">
        <span className="text-muted-foreground mr-2">•</span>
        {block.content[0]?.text ?? ""}
      </p>
    );
  }
  if (block.type === "numberedListItem") {
    return (
      <p className="text-sm whitespace-pre-wrap">
        <span className="text-muted-foreground mr-2">1.</span>
        {block.content[0]?.text ?? ""}
      </p>
    );
  }
  if (block.type === "richCode") {
    return (
      <pre className="bg-muted overflow-x-auto rounded p-2 text-xs">
        <code>{block.props.code}</code>
      </pre>
    );
  }
  return null;
}

function blockMeta(block: ComposerBlock): { label: string; icon: React.ReactNode } {
  if (block.type === "heading")
    return { label: `Heading ${block.props.level}`, icon: <HeadingIcon className="size-3" /> };
  if (block.type === "paragraph") return { label: "Paragraph", icon: <Text className="size-3" /> };
  if (block.type === "bulletListItem")
    return { label: "Bullet", icon: <List className="size-3" /> };
  if (block.type === "numberedListItem")
    return { label: "Numbered", icon: <ListOrdered className="size-3" /> };
  return { label: `Code · ${block.props.language}`, icon: <Code2 className="size-3" /> };
}
