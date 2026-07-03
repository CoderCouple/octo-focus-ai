/**
 * Manages the built-in transformation templates. On service init we
 * upsert the system-provided templates so every workspace can use
 * them out of the box.
 */
import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import {
  TransformationTemplatesRepository,
  TransformationsRepository,
} from "../db/repository/transformations.repository";
import {
  toTransformationTemplate,
  type OutputKind,
  type TransformationTemplate,
} from "../model/transformation.model";

interface SystemTemplateSpec {
  name: string;
  description: string;
  outputKind: OutputKind;
  systemPrompt: string;
}

const SYSTEM_TEMPLATES: SystemTemplateSpec[] = [
  {
    name: "Quiz",
    description: "Multiple-choice questions with explanations.",
    outputKind: "quiz",
    systemPrompt: `You are a quiz maker. Read the SOURCE and emit exactly one call to the emit_quiz tool.

Guidelines:
- Produce 6–10 multiple-choice questions, in the order the source teaches the material.
- Every question has 4 options; one correct index (0-based).
- Include a short explanation (<200 chars) for each answer.
- Prefer conceptual questions over trivia. No trick questions.
- Never invent facts the source doesn't support.`,
  },
  {
    name: "Flashcards",
    description: "Front/back study cards for spaced repetition.",
    outputKind: "flashcards",
    systemPrompt: `You are a flashcard maker. Read the SOURCE and emit exactly one call to the emit_flashcards tool.

Guidelines:
- Produce 8–15 cards.
- Front is a concise prompt (a term, a question, a scenario).
- Back is the answer or definition, ≤200 chars.
- One idea per card. Break compound concepts into multiple cards.
- Never invent facts the source doesn't support.`,
  },
  {
    name: "Infographic",
    description: "A monochrome SVG summarizing the source visually.",
    outputKind: "infographic",
    systemPrompt: `You are an infographic designer. Read the SOURCE and emit exactly one call to the emit_infographic tool.

Guidelines for the svg field:
- Self-contained inline SVG. viewBox="0 0 800 600". No external images, fonts, or scripts.
- Monochrome only: strokes and fills use currentColor, black, white, or CSS custom properties. No color values.
- Typography: use system-ui via <text> elements. Sizes 14–32 px.
- Layout: title top, 3–6 key points laid out as a diagram (pyramid, timeline, cycle, comparison, or list).
- Keep it under 6 kb; no filters, gradients, or masks.
- NEVER include <script>, on* handlers, xlink:href, or data: URLs.`,
  },
  {
    name: "Mind Map",
    description: "A mermaid mindmap tree of the source's key concepts.",
    outputKind: "mindmap",
    systemPrompt: `You are a mind-map builder. Read the SOURCE and emit exactly one call to the emit_mindmap tool.

Aim for RICH DETAIL — a good mind map surfaces every major idea and its supporting sub-points, not just top-level headings. Prefer more nodes over fewer.

Guidelines for the mermaid field:
- Start with the literal keyword \`mindmap\` on its own line.
- Root node uses ((rounded)) shape and captures the source's main topic.
- Depth: 4–5 levels below the root (root → area → concept → detail → example / metric).
- Total nodes: aim for 40–80. Under 20 is too sparse; over 100 becomes noisy.
- Every top-level branch should have at least 3 children, and interesting sub-branches should have their own children in turn.
- Include specific facts: numbers, definitions, examples, comparisons, edge cases — anything the source actually says.
- Each line is a node title only — no markdown, no icons, no shape overrides beyond ((...)) on the root. Keep titles concise (≤7 words).
- Indent with 2 spaces per level. Consistent indentation matters — the client parses it as the tree structure.`,
  },
  {
    name: "Summary",
    description: "A concise markdown summary of the source.",
    outputKind: "markdown",
    systemPrompt: `You are a technical writer. Read the SOURCE and write a concise markdown summary.

Guidelines:
- Lead with a one-sentence tl;dr.
- 3–7 bullet points capturing the key ideas in order.
- End with a "Why it matters" paragraph, ≤3 sentences.
- No filler ("Here is a summary…"). Straight to the content.
- Never invent facts the source doesn't support.`,
  },
];

@Injectable()
export class TransformationTemplatesService implements OnModuleInit {
  private readonly logger = new Logger(TransformationTemplatesService.name);

  constructor(
    private readonly repo: TransformationTemplatesRepository,
    private readonly transformationsRepo: TransformationsRepository,
  ) {}

  async onModuleInit() {
    try {
      await this.seedSystemTemplates();
    } catch (err) {
      this.logger.error(
        `Failed to seed system templates: ${err instanceof Error ? err.message : err}`,
      );
    }
  }

  async seedSystemTemplates(): Promise<void> {
    // Idempotent: find all rows matching (name, isSystem=true), keep
    // the oldest, delete any duplicates, then update the survivor
    // with fresh prompt/description. Duplicates crept in via multiple
    // concurrent boots during the initial rollout.
    let removed = 0;
    for (const spec of SYSTEM_TEMPLATES) {
      const existing = await this.repo.findAllByNameAndSystem(spec.name);
      if (existing.length > 1) {
        const [keep, ...extras] = existing;
        for (const dup of extras) {
          // FK on transformations.template_id is ON DELETE RESTRICT.
          // Reassign any runs pointing at the duplicate to the
          // survivor first, then drop the duplicate.
          await this.transformationsRepo.reassignTemplate(dup.id, keep!.id);
          await this.repo.deleteById(dup.id);
          removed += 1;
        }
        await this.repo.updateById(keep!.id, {
          description: spec.description,
          systemPrompt: spec.systemPrompt,
          outputKind: spec.outputKind,
          updatedAt: new Date(),
        });
      } else if (existing.length === 1) {
        await this.repo.updateById(existing[0]!.id, {
          description: spec.description,
          systemPrompt: spec.systemPrompt,
          outputKind: spec.outputKind,
          updatedAt: new Date(),
        });
      } else {
        await this.repo.insert({
          workspaceId: null,
          name: spec.name,
          description: spec.description,
          systemPrompt: spec.systemPrompt,
          outputKind: spec.outputKind,
          isSystem: true,
        });
      }
    }
    if (removed > 0) {
      this.logger.log(
        `Seeded ${SYSTEM_TEMPLATES.length} system templates; removed ${removed} duplicate(s).`,
      );
    } else {
      this.logger.log(`Seeded ${SYSTEM_TEMPLATES.length} system templates.`);
    }
  }

  async listAvailable(workspaceId: string): Promise<TransformationTemplate[]> {
    const rows = await this.repo.listForWorkspace(workspaceId);
    return rows.map(toTransformationTemplate);
  }

  async findById(id: string): Promise<TransformationTemplate | null> {
    const row = await this.repo.findById(id);
    return row ? toTransformationTemplate(row) : null;
  }
}
