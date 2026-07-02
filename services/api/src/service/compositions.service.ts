/**
 * Composer thread business logic.
 *
 * A composition is a chat thread scoped to one project. Assistant
 * responses are constrained to emit BlockNote-compatible block cards
 * via Anthropic tool-use, so the ComposerPane can render each output
 * as a hoverable card that drops into an open note.
 *
 * 1:1 with project: `getOrCreateForProject` returns the sole
 * non-deleted composition, creating one if none exists. Matches the
 * pages/canvases model.
 */
import { Injectable, Logger } from "@nestjs/common";
import Anthropic from "@anthropic-ai/sdk";
import { NotFound } from "../common/error/error-factory";
import type { ComposerStreamRequest } from "../api/v1/request/composition.request";
import {
  CompositionsRepository,
  type WorkspaceCompositionSummaryRow,
} from "../db/repository/compositions.repository";
import { ProjectsRepository } from "../db/repository/projects.repository";
import {
  toComposition,
  toCompositionMessage,
  type Composition,
  type CompositionMessage,
} from "../model/composition.model";
import { WorkspacesService } from "./workspaces.service";

const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-7";
const MAX_TOKENS = 4096;

const SYSTEM_PROMPT = `You are Composer, an AI research partner inside OctoFocusAI.

Every response you produce MUST be emitted as one or more block cards using the provided tools. The user pins these cards into a notes document, so each card should be a self-contained, well-titled unit of thought.

Guidelines:
- Lead with an emit_heading (level 2 or 3) that titles the section.
- Follow with emit_paragraph for prose. Keep paragraphs tight — one idea per block.
- Use emit_bullet or emit_numbered for lists — one call per item, in sequence.
- Use emit_code for any snippet, config, or command. Always set a specific language.
- If the user asks a short question, still emit at least one block (a paragraph is fine).
- Do not add filler like "Sure!" or "Here's what I found:". Go straight to the content.

You have access to the current conversation history. Refer back to earlier cards by their content when helpful.`;

const TOOLS: Anthropic.Messages.Tool[] = [
  {
    name: "emit_heading",
    description: "Emit a heading block. Use for section titles inside your answer.",
    input_schema: {
      type: "object",
      properties: {
        level: { type: "integer", enum: [1, 2, 3], description: "1 largest, 3 smallest" },
        text: { type: "string" },
      },
      required: ["level", "text"],
    },
  },
  {
    name: "emit_paragraph",
    description: "Emit a paragraph block. Use for prose.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string" },
      },
      required: ["text"],
    },
  },
  {
    name: "emit_bullet",
    description:
      "Emit a bullet-list item. Call once per item — a sequence of consecutive emit_bullet calls renders as a bulleted list.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string" },
      },
      required: ["text"],
    },
  },
  {
    name: "emit_numbered",
    description:
      "Emit a numbered-list item. Call once per item — a sequence of consecutive emit_numbered calls renders as an ordered list.",
    input_schema: {
      type: "object",
      properties: {
        text: { type: "string" },
      },
      required: ["text"],
    },
  },
  {
    name: "emit_code",
    description: "Emit a syntax-highlighted code block. Use for code, config, or shell commands.",
    input_schema: {
      type: "object",
      properties: {
        language: {
          type: "string",
          description:
            "Language id (typescript, javascript, python, sql, bash, json, yaml, plaintext, etc.)",
        },
        code: { type: "string" },
      },
      required: ["language", "code"],
    },
  },
];

export type ComposerBlock =
  | { type: "heading"; props: { level: 1 | 2 | 3 }; content: BlockText[] }
  | { type: "paragraph"; content: BlockText[] }
  | { type: "bulletListItem"; content: BlockText[] }
  | { type: "numberedListItem"; content: BlockText[] }
  | { type: "richCode"; props: { language: string; code: string } };

interface BlockText {
  type: "text";
  text: string;
  styles: Record<string, never>;
}

export type StreamEvent =
  | { type: "block"; block: ComposerBlock }
  | { type: "done" }
  | { type: "error"; message: string };

function toolCallToBlock(name: string, input: unknown): ComposerBlock | null {
  if (typeof input !== "object" || input === null) return null;
  const obj = input as Record<string, unknown>;
  switch (name) {
    case "emit_heading": {
      const level = obj.level;
      const text = typeof obj.text === "string" ? obj.text : "";
      if (level !== 1 && level !== 2 && level !== 3) return null;
      return {
        type: "heading",
        props: { level },
        content: [{ type: "text", text, styles: {} }],
      };
    }
    case "emit_paragraph": {
      const text = typeof obj.text === "string" ? obj.text : "";
      return {
        type: "paragraph",
        content: [{ type: "text", text, styles: {} }],
      };
    }
    case "emit_bullet": {
      const text = typeof obj.text === "string" ? obj.text : "";
      return {
        type: "bulletListItem",
        content: [{ type: "text", text, styles: {} }],
      };
    }
    case "emit_numbered": {
      const text = typeof obj.text === "string" ? obj.text : "";
      return {
        type: "numberedListItem",
        content: [{ type: "text", text, styles: {} }],
      };
    }
    case "emit_code": {
      const language = typeof obj.language === "string" ? obj.language : "plaintext";
      const code = typeof obj.code === "string" ? obj.code : "";
      return {
        type: "richCode",
        props: { language, code },
      };
    }
    default:
      return null;
  }
}

@Injectable()
export class CompositionsService {
  private readonly logger = new Logger(CompositionsService.name);
  private clientCache: Anthropic | null = null;

  constructor(
    private readonly repo: CompositionsRepository,
    private readonly projectsRepo: ProjectsRepository,
    private readonly workspacesService: WorkspacesService,
  ) {}

  private client(): Anthropic {
    if (this.clientCache) return this.clientCache;
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Set it in the api env to enable Composer.",
      );
    }
    this.clientCache = new Anthropic({ apiKey });
    return this.clientCache;
  }

  async getOne(compositionId: string, actorUserId: string): Promise<Composition> {
    const row = await this.repo.findById(compositionId);
    if (!row) throw NotFound("Composition not found.");
    const project = await this.projectsRepo.findById(row.projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    return toComposition(row);
  }

  async listForWorkspace(
    workspaceId: string,
    actorUserId: string,
  ): Promise<WorkspaceCompositionSummaryRow[]> {
    await this.workspacesService.requireRole(actorUserId, workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    return this.repo.listForWorkspace(workspaceId);
  }

  async getOrCreateForProject(projectId: string, actorUserId: string): Promise<Composition> {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);

    const existing = await this.repo.findActiveByProject(projectId);
    if (existing) return toComposition(existing);

    const row = await this.repo.insert({
      projectId,
      createdByUserId: actorUserId,
      title: "",
    });
    return toComposition(row);
  }

  async softDelete(compositionId: string, actorUserId: string): Promise<Composition> {
    const existing = await this.repo.findById(compositionId);
    if (!existing) throw NotFound("Composition not found.");
    const project = await this.projectsRepo.findById(existing.projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const updated = await this.repo.softDeleteById(compositionId);
    if (!updated) throw NotFound("Composition not found.");
    return toComposition(updated);
  }

  async listMessages(
    compositionId: string,
    actorUserId: string,
  ): Promise<CompositionMessage[]> {
    const composition = await this.repo.findById(compositionId);
    if (!composition) throw NotFound("Composition not found.");
    const project = await this.projectsRepo.findById(composition.projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const rows = await this.repo.listMessages(compositionId);
    return rows.map(toCompositionMessage);
  }

  /**
   * Stream the assistant's response as block-shaped events.
   *
   * 1. Persist the user message.
   * 2. Load prior history, build Anthropic messages array. Assistant
   *    turns are reconstructed from stored `blocks` so the model sees
   *    the same tool-use payloads it originally emitted.
   * 3. Force tool use (tool_choice: any) so every output is a block.
   * 4. Yield each completed tool call as a block card, buffer for
   *    persistence.
   * 5. On stream end, persist the assistant message with all blocks.
   */
  async *streamAssistantResponse(
    compositionId: string,
    body: ComposerStreamRequest,
    actorUserId: string,
  ): AsyncGenerator<StreamEvent, void, void> {
    const composition = await this.repo.findById(compositionId);
    if (!composition) throw NotFound("Composition not found.");
    const project = await this.projectsRepo.findById(composition.projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);

    // Persist user turn first so a reload during streaming still shows the
    // prompt in the thread.
    await this.repo.insertMessage({
      compositionId,
      role: "user",
      content: { text: body.userMessage },
    });

    const history = await this.repo.listMessages(compositionId);
    const anthropicMessages = this.buildAnthropicMessages(history);

    const emittedBlocks: ComposerBlock[] = [];
    let toolUseBuffer: { name: string; jsonSoFar: string } | null = null;

    try {
      const stream = this.client().messages.stream({
        model: DEFAULT_MODEL,
        max_tokens: MAX_TOKENS,
        temperature: 0.4,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        tool_choice: { type: "any" },
        messages: anthropicMessages,
      });

      for await (const event of stream) {
        if (event.type === "content_block_start" && event.content_block.type === "tool_use") {
          toolUseBuffer = { name: event.content_block.name, jsonSoFar: "" };
        } else if (
          event.type === "content_block_delta" &&
          event.delta.type === "input_json_delta" &&
          toolUseBuffer
        ) {
          toolUseBuffer.jsonSoFar += event.delta.partial_json;
        } else if (event.type === "content_block_stop" && toolUseBuffer) {
          try {
            const input = toolUseBuffer.jsonSoFar
              ? JSON.parse(toolUseBuffer.jsonSoFar)
              : {};
            const block = toolCallToBlock(toolUseBuffer.name, input);
            if (block) {
              emittedBlocks.push(block);
              yield { type: "block", block };
            }
          } catch (err) {
            this.logger.warn(
              `Failed to parse tool_use JSON for ${toolUseBuffer.name}: ${
                err instanceof Error ? err.message : String(err)
              }`,
            );
          }
          toolUseBuffer = null;
        }
      }

      await this.repo.insertMessage({
        compositionId,
        role: "assistant",
        content: { blocks: emittedBlocks },
      });
      await this.repo.touch(compositionId);
      yield { type: "done" };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown Composer error";
      this.logger.error(`Composer stream failed: ${message}`);
      yield { type: "error", message };
    }
  }

  private buildAnthropicMessages(
    history: (typeof import("../db/schemas/compositions").compositionMessages.$inferSelect)[],
  ): Anthropic.Messages.MessageParam[] {
    // Anthropic requires that any assistant `tool_use` turn is
    // immediately followed by a single user turn carrying matching
    // `tool_result` items. We merge those acks into the next user's
    // text turn so we never emit two user turns back-to-back.
    const out: Anthropic.Messages.MessageParam[] = [];
    let pendingAcks: Anthropic.Messages.ToolResultBlockParam[] = [];

    for (const row of history) {
      const content = row.content as { text?: string; blocks?: ComposerBlock[] };
      if (row.role === "user") {
        const parts: Anthropic.Messages.ContentBlockParam[] = [];
        if (pendingAcks.length > 0) {
          parts.push(...pendingAcks);
          pendingAcks = [];
        }
        parts.push({ type: "text", text: content.text ?? "" });
        out.push({ role: "user", content: parts });
      } else if (row.role === "assistant") {
        const blocks = content.blocks ?? [];
        if (blocks.length === 0) continue;
        out.push({
          role: "assistant",
          content: blocks.map((block, i) => ({
            type: "tool_use" as const,
            id: `${row.id}_${i}`,
            name: blockToToolName(block),
            input: blockToToolInput(block),
          })),
        });
        pendingAcks = blocks.map((_, i) => ({
          type: "tool_result" as const,
          tool_use_id: `${row.id}_${i}`,
          content: "ok",
        }));
      }
    }
    return out;
  }
}

function blockToToolName(block: ComposerBlock): string {
  switch (block.type) {
    case "heading":
      return "emit_heading";
    case "paragraph":
      return "emit_paragraph";
    case "bulletListItem":
      return "emit_bullet";
    case "numberedListItem":
      return "emit_numbered";
    case "richCode":
      return "emit_code";
  }
}

function blockToToolInput(block: ComposerBlock): Record<string, unknown> {
  switch (block.type) {
    case "heading":
      return { level: block.props.level, text: block.content[0]?.text ?? "" };
    case "paragraph":
    case "bulletListItem":
    case "numberedListItem":
      return { text: block.content[0]?.text ?? "" };
    case "richCode":
      return { language: block.props.language, code: block.props.code };
  }
}
