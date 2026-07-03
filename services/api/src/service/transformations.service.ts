/**
 * Runs a transformation template against a source. The public entry
 * point (`createAndRun`) synchronously persists the row with
 * status='running' and kicks off the LLM in the background — the
 * client polls `getOne` until status is terminal.
 *
 * Structured outputs (quiz, flashcards, infographic, mindmap) use
 * Anthropic tool-use with `tool_choice = specific tool` so the
 * response is always valid JSON. The markdown kind runs a plain
 * text completion.
 */
import { Injectable, Logger } from "@nestjs/common";
import Anthropic from "@anthropic-ai/sdk";
import { BadRequest, NotFound } from "../common/error/error-factory";
import { randomSuffix, slugifyTitle } from "../common/slug";
import { ProjectsRepository } from "../db/repository/projects.repository";
import { TransformationsRepository } from "../db/repository/transformations.repository";
import {
  toTransformation,
  type OutputKind,
  type SourceKind,
  type Transformation,
  type TransformationOutput,
} from "../model/transformation.model";
import { SourceIngestionService } from "./source-ingestion.service";
import { TransformationTemplatesService } from "./transformation-templates.service";
import { WorkspacesService } from "./workspaces.service";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-7";
const MAX_TOKENS = 4096;

export interface SourceInput {
  kind: SourceKind;
  text?: string;
  url?: string;
  refId?: string;
  /** For file uploads — set by the upload endpoint. */
  fileText?: string;
  fileMeta?: Record<string, unknown>;
}

export interface CreateTransformationInput {
  workspaceId: string;
  projectId?: string | null;
  templateId: string;
  title?: string;
  source: SourceInput;
}

const TOOLS: Anthropic.Messages.Tool[] = [
  {
    name: "emit_quiz",
    description:
      "Emit a mixed-type quiz. Each question has a `type` discriminator: SINGLE_SELECT, MULTI_SELECT, TRUE_FALSE, or MATCH_THE_FOLLOWING. See the system prompt for the exact shape per type.",
    input_schema: {
      type: "object",
      properties: {
        questions: {
          type: "array",
          minItems: 4,
          items: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: [
                  "SINGLE_SELECT",
                  "MULTI_SELECT",
                  "TRUE_FALSE",
                  "MATCH_THE_FOLLOWING",
                ],
              },
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "integer", minimum: 0 },
              correctIndices: { type: "array", items: { type: "integer", minimum: 0 } },
              correct: { type: "boolean" },
              leftItems: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    label: { type: "string" },
                  },
                  required: ["id", "label"],
                },
              },
              rightItems: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    label: { type: "string" },
                  },
                  required: ["id", "label"],
                },
              },
              correctMap: {
                type: "object",
                additionalProperties: { type: "string" },
              },
              explanation: { type: "string" },
            },
            required: ["type", "question"],
          },
        },
      },
      required: ["questions"],
    },
  },
  {
    name: "emit_flashcards",
    description: "Emit a set of front/back flashcards.",
    input_schema: {
      type: "object",
      properties: {
        cards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              front: { type: "string" },
              back: { type: "string" },
            },
            required: ["front", "back"],
          },
        },
      },
      required: ["cards"],
    },
  },
  {
    name: "emit_infographic",
    description:
      "Emit an infographic as an AntV Infographic DSL string. The DSL starts with `infographic <template-name>` and includes a `data` block. See the system prompt for the syntax + template list.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        dsl: {
          type: "string",
          description:
            "Full AntV Infographic DSL. First line is `infographic <template>`. Then a `data` block with template-appropriate fields (lists / sequences / compares / values / root / nodes / items).",
        },
        caption: { type: "string" },
      },
      required: ["title", "dsl"],
    },
  },
  {
    name: "emit_mindmap",
    description: "Emit a mermaid mindmap.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        mermaid: { type: "string" },
      },
      required: ["title", "mermaid"],
    },
  },
];

function toolNameForKind(kind: OutputKind): string | null {
  switch (kind) {
    case "quiz":
      return "emit_quiz";
    case "flashcards":
      return "emit_flashcards";
    case "infographic":
      return "emit_infographic";
    case "mindmap":
      return "emit_mindmap";
    case "markdown":
      return null;
  }
}

@Injectable()
export class TransformationsService {
  private readonly logger = new Logger(TransformationsService.name);
  private clientCache: Anthropic | null = null;

  constructor(
    private readonly repo: TransformationsRepository,
    private readonly projectsRepo: ProjectsRepository,
    private readonly templates: TransformationTemplatesService,
    private readonly ingestion: SourceIngestionService,
    private readonly workspacesService: WorkspacesService,
  ) {}

  private client(): Anthropic {
    if (this.clientCache) return this.clientCache;
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set.");
    this.clientCache = new Anthropic({ apiKey });
    return this.clientCache;
  }

  async listForWorkspace(workspaceId: string, actorUserId: string): Promise<Transformation[]> {
    await this.workspacesService.requireRole(actorUserId, workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const rows = await this.repo.listForWorkspace(workspaceId);
    return rows.map(toTransformation);
  }

  async listByProject(projectId: string, actorUserId: string): Promise<Transformation[]> {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) throw NotFound("Project not found.");
    await this.workspacesService.requireRole(actorUserId, project.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const rows = await this.repo.listByProject(projectId);
    return rows.map(toTransformation);
  }

  async getOne(id: string, actorUserId: string): Promise<Transformation> {
    const row = await this.repo.findActiveById(id);
    if (!row) throw NotFound("Transformation not found.");
    await this.workspacesService.requireRole(actorUserId, row.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    return toTransformation(row);
  }

  /**
   * Publish — assigns a public slug and flips visibility to
   * `unlisted`. Slugs are globally unique via the DB constraint;
   * we generate title-based candidates with random suffixes on
   * collision. Idempotent — re-publishing keeps the existing slug.
   */
  async publish(id: string, actorUserId: string): Promise<Transformation> {
    const row = await this.repo.findActiveById(id);
    if (!row) throw NotFound("Transformation not found.");
    await this.workspacesService.requireRole(actorUserId, row.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const now = new Date();
    if (row.publicSlug) {
      const same = await this.repo.updateById(id, {
        visibility: "unlisted",
        lastPublishedAt: now,
        updatedAt: now,
      });
      return toTransformation(same!);
    }
    const slug = await this.allocateSlug(row.title);
    const updated = await this.repo.updateById(id, {
      publicSlug: slug,
      visibility: "unlisted",
      publishedAt: now,
      lastPublishedAt: now,
      updatedAt: now,
    });
    return toTransformation(updated!);
  }

  async unpublish(id: string, actorUserId: string): Promise<Transformation> {
    const row = await this.repo.findActiveById(id);
    if (!row) throw NotFound("Transformation not found.");
    await this.workspacesService.requireRole(actorUserId, row.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const updated = await this.repo.updateById(id, {
      visibility: "private",
      publicSlug: null,
      updatedAt: new Date(),
    });
    return toTransformation(updated!);
  }

  /** No-auth public read for /t/[slug]. Returns null if slug unknown or private. */
  async getPublicBySlug(slug: string): Promise<Transformation | null> {
    const row = await this.repo.findBySlug(slug);
    if (!row) return null;
    if (row.visibility === "private") return null;
    return toTransformation(row);
  }

  private async allocateSlug(title: string): Promise<string> {
    const base = slugifyTitle(title || "transformation");
    for (let i = 0; i < 5; i++) {
      const candidate = i === 0 ? base : `${base}-${randomSuffix()}`;
      const existing = await this.repo.findBySlug(candidate);
      if (!existing) return candidate;
    }
    return `${base}-${randomSuffix()}${randomSuffix()}`;
  }

  async softDelete(id: string, actorUserId: string): Promise<Transformation> {
    const row = await this.repo.findActiveById(id);
    if (!row) throw NotFound("Transformation not found.");
    await this.workspacesService.requireRole(actorUserId, row.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    const updated = await this.repo.softDeleteById(id);
    if (!updated) throw NotFound("Transformation not found.");
    return toTransformation(updated);
  }

  /**
   * Create a run and kick off the LLM in the background. Returns the
   * row with status='running' so the client can start polling
   * immediately.
   */
  async createAndRun(
    input: CreateTransformationInput,
    actorUserId: string,
  ): Promise<Transformation> {
    await this.workspacesService.requireRole(actorUserId, input.workspaceId, [
      "OWNER",
      "ADMIN",
      "MEMBER",
    ]);
    if (input.projectId) {
      const project = await this.projectsRepo.findById(input.projectId);
      if (!project) throw NotFound("Project not found.");
      if (project.workspaceId !== input.workspaceId) {
        throw BadRequest("Project belongs to a different workspace.");
      }
    }
    const template = await this.templates.findById(input.templateId);
    if (!template) throw NotFound("Template not found.");

    // Ingest source synchronously — cheap for text/note/canvas,
    // fetch-blocking for url, and already-done for file uploads.
    const ingested = await this.ingestOne(input.source);

    const title =
      input.title?.trim() ||
      inferTitle(template.name, ingested.meta) ||
      `${template.name} — untitled`;

    const created = await this.repo.insert({
      workspaceId: input.workspaceId,
      projectId: input.projectId ?? null,
      templateId: template.id,
      createdByUserId: actorUserId,
      title,
      outputKind: template.outputKind,
      sourceKind: input.source.kind,
      sourceUrl: input.source.url ?? null,
      sourceText: ingested.text,
      sourceRefId: input.source.refId ?? null,
      sourceMeta: ingested.meta as never,
      output: {} as never,
      status: "running",
    });

    // Fire-and-forget LLM run; the client polls getOne until terminal.
    void this.runLlm(created.id, template.outputKind, template.systemPrompt, ingested.text);

    return toTransformation(created);
  }

  private async ingestOne(source: SourceInput) {
    switch (source.kind) {
      case "text":
        return this.ingestion.ingestText(source.text ?? "");
      case "url":
        if (!source.url) throw BadRequest("url is required for kind='url'.");
        return this.ingestion.ingestUrl(source.url);
      case "note":
        if (!source.refId) throw BadRequest("refId is required for kind='note'.");
        return this.ingestion.ingestNote(source.refId);
      case "canvas":
        if (!source.refId) throw BadRequest("refId is required for kind='canvas'.");
        return this.ingestion.ingestCanvas(source.refId);
      case "file":
        if (source.fileText === undefined) {
          throw BadRequest("file uploads must call /upload first to obtain fileText.");
        }
        return { text: source.fileText, meta: source.fileMeta ?? {} };
    }
  }

  private async runLlm(
    transformationId: string,
    outputKind: OutputKind,
    systemPrompt: string,
    sourceText: string,
  ): Promise<void> {
    try {
      const output = await this.callLlm(outputKind, systemPrompt, sourceText);
      await this.repo.updateById(transformationId, {
        output: output as never,
        status: "succeeded",
        updatedAt: new Date(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown LLM error";
      this.logger.error(`Transformation ${transformationId} failed: ${message}`);
      await this.repo.updateById(transformationId, {
        status: "failed",
        errorMessage: message,
        updatedAt: new Date(),
      });
    }
  }

  private async callLlm(
    outputKind: OutputKind,
    systemPrompt: string,
    sourceText: string,
  ): Promise<TransformationOutput> {
    const toolName = toolNameForKind(outputKind);
    const userText = `# SOURCE\n\n${sourceText}`;

    if (toolName === null) {
      // Markdown: plain text completion, no tools.
      // `temperature` is intentionally omitted — Anthropic returns 400
      // "temperature is deprecated for this model" on Opus 4.7+.
      const res = await this.client().messages.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: systemPrompt,
        messages: [{ role: "user", content: userText }],
      });
      const md = res.content
        .filter((c): c is Anthropic.Messages.TextBlock => c.type === "text")
        .map((c) => c.text)
        .join("");
      return { markdown: md.trim() };
    }

    const res = await this.client().messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPrompt,
      tools: TOOLS,
      tool_choice: { type: "tool", name: toolName },
      messages: [{ role: "user", content: userText }],
    });

    const toolUse = res.content.find(
      (c): c is Anthropic.Messages.ToolUseBlock => c.type === "tool_use",
    );
    if (!toolUse) throw new Error("LLM did not call the required tool.");
    const input = toolUse.input as Record<string, unknown>;

    // Legacy SVG path — kept only for pre-@antv/infographic rows.
    // New outputs use the DSL field; nothing to sanitize.
    if (outputKind === "infographic" && typeof input.svg === "string") {
      input.svg = sanitizeSvg(input.svg);
    }
    return input as TransformationOutput;
  }
}

function inferTitle(templateName: string, meta: Record<string, unknown>): string | null {
  const m = meta as { title?: string };
  return m.title ? `${templateName}: ${m.title}` : null;
}

/**
 * Strip event handlers, scripts, and remote references from an
 * SVG string. Simple regex-based approach — the LLM already targets
 * a limited SVG subset via the system prompt.
 */
function sanitizeSvg(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "")
    .replace(/\sxlink:href\s*=\s*"[^"]*"/gi, "")
    .replace(/\shref\s*=\s*"https?:[^"]*"/gi, "")
    .replace(/javascript:/gi, "");
}
