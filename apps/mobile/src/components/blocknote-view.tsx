"use dom";

import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";

import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";
import type { PartialBlock } from "@blocknote/core";
import type { DOMProps } from "expo/dom";

/**
 * BlockNote hosted inside an Expo DOM Component.
 *
 * "use dom" tells Expo to render this file inside a hidden WebView with
 * a real DOM + browser runtime — so BlockNote (which is ProseMirror +
 * ReactDOM under the hood) loads exactly as it does on the web. Props
 * cross the RN ⇄ WebView bridge as JSON, so `initialContent` is the
 * plain block array — not the mutable BlockNote editor instance.
 *
 * This spike proves the transport works with default blocks. The
 * project's 9 custom blocks (mermaid, richCode, figure, quiz,
 * flashcards, infographic, mindmap, generativeUi, codeBlock) land in a
 * follow-up PR once they're extracted from apps/web into a shared
 * package that both surfaces can consume.
 */
interface BlockNoteViewDomProps {
  initialContent: PartialBlock[];
  editable?: boolean;
  theme?: "light" | "dark";
  /** Expo DOM Components auto-add this prop for consumers to size + style
   * the underlying WebView container. Declared explicitly here because
   * TypeScript doesn't infer it from the "use dom" directive. */
  dom?: DOMProps;
}

export default function BlockNoteViewDom({
  initialContent,
  editable = false,
  theme = "dark",
}: BlockNoteViewDomProps) {
  const editor = useCreateBlockNote({ initialContent });

  return (
    <div
      style={{
        minHeight: "100%",
        background: theme === "dark" ? "#0a0a0a" : "#ffffff",
        color: theme === "dark" ? "#fafafa" : "#0a0a0a",
      }}
    >
      <BlockNoteView editor={editor} editable={editable} theme={theme} />
    </div>
  );
}
