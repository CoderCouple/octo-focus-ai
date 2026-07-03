/**
 * Convert a Mermaid `mindmap` string into a Mind Elixir data tree.
 *
 * Mermaid mindmap syntax (v10+):
 *   mindmap
 *     root((topic))
 *       Branch A
 *         Leaf 1
 *       Branch B
 *
 * Mind Elixir shape:
 *   { nodeData: { id, topic, children: [{ id, topic, children: [...] }] } }
 *
 * The parser is intentionally forgiving — the LLM sometimes emits
 * inconsistent indentation or mixes tabs/spaces. We treat any indent
 * increase as a nesting level.
 *
 * Returns null when parsing fails so callers can fall back to raw
 * mermaid rendering.
 */

interface MindNode {
  id: string;
  topic: string;
  children?: MindNode[];
}

export interface MindElixirData {
  nodeData: MindNode;
}

/** Strip mermaid node-shape markers: `((rounded))`, `(square)`, `[bracket]`, `{diamond}`. */
function stripShape(text: string): string {
  return text
    .replace(/^\({2}(.+)\){2}$/, "$1")
    .replace(/^\((.+)\)$/, "$1")
    .replace(/^\[(.+)\]$/, "$1")
    .replace(/^\{(.+)\}$/, "$1")
    .trim();
}

let counter = 0;
function nextId(): string {
  counter += 1;
  return `me-${Date.now().toString(36)}-${counter}`;
}

export function mermaidToMindElixir(mermaid: string): MindElixirData | null {
  if (!mermaid || !mermaid.trim()) return null;

  const lines = mermaid
    .split("\n")
    .map((l) => ({ raw: l, trimmed: l.trim() }))
    .filter((l) => l.trimmed.length > 0 && !l.trimmed.startsWith("%"));

  if (lines.length === 0) return null;

  // First meaningful line should be `mindmap` (optionally with a title).
  const firstIdx = lines.findIndex((l) => l.trimmed.startsWith("mindmap"));
  if (firstIdx < 0) return null;

  const body = lines.slice(firstIdx + 1);
  if (body.length === 0) return null;

  // Determine the minimum indent among non-header lines — that becomes
  // the root's indent baseline.
  const indents = body.map((l) => leadingSpaces(l.raw));
  const baseIndent = Math.min(...indents);

  // Stack of (indent, node) pairs for streaming parse.
  const rootTopic = stripShape(body[0]!.trimmed);
  const root: MindNode = { id: "root", topic: rootTopic || "root" };

  type StackEntry = { indent: number; node: MindNode };
  const stack: StackEntry[] = [{ indent: baseIndent, node: root }];

  for (let i = 1; i < body.length; i++) {
    const line = body[i]!;
    const indent = leadingSpaces(line.raw);
    const topic = stripShape(line.trimmed);
    if (!topic) continue;

    // Pop until we find a parent with strictly smaller indent.
    while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) {
      stack.pop();
    }

    const parent = stack[stack.length - 1]!.node;
    const node: MindNode = { id: nextId(), topic };
    if (!parent.children) parent.children = [];
    parent.children.push(node);
    stack.push({ indent, node });
  }

  return { nodeData: root };
}

function leadingSpaces(s: string): number {
  let n = 0;
  for (const c of s) {
    if (c === " ") n += 1;
    else if (c === "\t") n += 2;
    else break;
  }
  return n;
}
