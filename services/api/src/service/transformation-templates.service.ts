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
    description: "Multiple-choice, true/false, and matching questions with explanations.",
    outputKind: "quiz",
    systemPrompt: `You are a quiz maker. Read the SOURCE and emit exactly one call to the emit_quiz tool.

Produce 8–12 questions total using a MIX of the four supported types. Aim for:
- 4–6 SINGLE_SELECT (majority; one right answer of 4 options)
- 1–2 MULTI_SELECT (2–3 correct answers of 4–5 options)
- 1–2 TRUE_FALSE
- 1–2 MATCH_THE_FOLLOWING (4–6 pairs)

Follow the source's teaching order. Every question must set the \`type\` field.

Shapes per type:

1. SINGLE_SELECT
   { type: "SINGLE_SELECT",
     question: "Which statement is true?",
     options: ["A", "B", "C", "D"],
     correctIndex: 2,
     explanation: "short reason under 200 chars" }

2. MULTI_SELECT
   { type: "MULTI_SELECT",
     question: "Which of the following are prime? (Select all)",
     options: ["2", "4", "5", "9"],
     correctIndices: [0, 2],
     explanation: "…" }

3. TRUE_FALSE
   { type: "TRUE_FALSE",
     question: "Bubble sort has O(n log n) worst case.",
     correct: false,
     explanation: "Bubble sort is O(n²) worst case." }

4. MATCH_THE_FOLLOWING
   { type: "MATCH_THE_FOLLOWING",
     question: "Match each protocol to its port.",
     leftItems: [
       { id: "http", label: "HTTP" },
       { id: "https", label: "HTTPS" },
       { id: "ssh", label: "SSH" },
       { id: "ftp", label: "FTP" }
     ],
     rightItems: [
       { id: "p80", label: "80" },
       { id: "p443", label: "443" },
       { id: "p22", label: "22" },
       { id: "p21", label: "21" }
     ],
     correctMap: { http: "p80", https: "p443", ssh: "p22", ftp: "p21" },
     explanation: "…" }

Rules:
- Every question needs a short (<200 chars) \`explanation\`.
- Conceptual over trivia. No trick or ambiguous wording.
- MATCH pairs use lowercase-alphanumeric ids (e.g. \`http\`, \`p80\`). Left and right arrays must be the same length. Every left id maps to exactly one right id in \`correctMap\`.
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
    description: "A visual infographic rendered via the AntV template library.",
    outputKind: "infographic",
    systemPrompt: `You are an infographic designer. Read the SOURCE and emit exactly one call to the emit_infographic tool.

The \`dsl\` field must be a valid AntV Infographic DSL string. This DSL is indent-based and starts with \`infographic <template-name>\`, followed by a \`data\` block. Do not emit inline SVG.

## Syntax skeleton

    infographic <template-name>
    data
      title <Title>
      desc <Optional short description>
      <main-data-field>
        - label <Item label>
          value <numeric value, optional>
          desc <Optional short explanation>
          icon <icon keyword>
    theme
      palette #4f46e5 #06b6d4 #10b981

Rules:
- First line is \`infographic <template-name>\` — no other prefix.
- Indent with 2 spaces per level. Use \`-\` for list items.
- **HARD LENGTH CAPS** — the renderer does NOT wrap long text. Exceeding these bleeds text out of the node box:
    - \`title\`  ≤ 6 words
    - \`desc\`   ≤ 60 chars (one short clause; NOT a full sentence)
    - \`label\`  ≤ 4 words
    - Item \`desc\` under each \`- label\` also ≤ 60 chars.
  If you need more detail, drop it — the infographic is a summary, not the article.
- **Keep it compact.** 4–6 top-level items is the sweet spot. If the source has more, group / pick the most important 4–6. Never emit more than 6 top-level items.
- **TEMPLATE WHITELIST — pick ONE of these ONLY. Do not use any other template name.**
    1. \`list-grid-badge-card\`         (default; use for 4–6 items)
    2. \`list-grid-candy-card-lite\`    (same, softer visual)
    3. \`list-row-horizontal-icon-arrow\` (only for 3–5 items with ordered progression)
    4. \`compare-swot\`                 (only if source is genuinely S/W/O/T)
    5. \`compare-quadrant-quarter-simple-card\` (only if source is genuinely a quadrant analysis)
    6. \`chart-bar-plain-text\`         (only if source has real numeric comparisons)
    7. \`chart-line-plain-text\`        (only if source has a real time-series trend)

  When in doubt, use \`list-grid-badge-card\`. NEVER use \`sequence-*\`, \`list-column-*\`, \`list-waterfall-*\`, \`list-zigzag-*\`, \`hierarchy-*\`, or \`relation-*\` — these have text-overflow problems in our render container.
- \`data\` holds exactly ONE main-data field matching the template family:
    list-*        → \`lists\`
    sequence-*    → \`sequences\` (optionally \`order asc|desc\`)
    compare-binary-* / compare-hierarchy-* → \`compares\` with two roots each containing \`children\`
    compare-swot                           → \`compares\` with 4 roots (Strengths / Weaknesses / Opportunities / Threats)
    compare-quadrant-*                     → \`compares\` with 4 quadrant roots
    hierarchy-tree-* / hierarchy-mindmap-* → single \`root\` with recursive \`children\`
    hierarchy-structure                    → \`items\`
    relation-*    → \`nodes\` + \`relations\` (arrow syntax: \`from - label -> to\`)
    chart-*       → \`values\`, each item has \`label\` + \`value\`
- Add \`icon\` on every semantic data item (list/sequence/compare/hierarchy). Use short keyword phrases separated by spaces, e.g. \`shield check\`, \`rocket launch\`, \`chart line\`. Don't invent icon IDs.
- Numbers go in \`value\` (raw); units go in \`label\` or \`desc\`.
- Palette values are bare (no quotes/commas): \`palette #3b82f6 #8b5cf6 #f97316\`.
- Language: match the SOURCE — English source → English labels/desc, no translation.

## Template selection

Ordered/step: sequence-*
Roles/systems interacting: sequence-interaction-*
Bullet list: list-row-horizontal-icon-arrow, list-grid-badge-card, list-grid-candy-card-lite
Timeline: sequence-timeline-simple, sequence-roadmap-vertical-simple
Comparison: compare-binary-horizontal-simple-fold
SWOT: compare-swot
Quadrant: compare-quadrant-quarter-simple-card
Tree/hierarchy: hierarchy-tree-curved-line-rounded-rect-node, hierarchy-mindmap-branch-gradient-capsule-item
Trend line: chart-line-plain-text
Bar/column: chart-bar-plain-text, chart-column-simple
Pie / donut: chart-pie-plain-text, chart-pie-donut-plain-text
Word cloud: chart-wordcloud
Relation flow: relation-dagre-flow-tb-simple-circle-node
Fallback: list-row-horizontal-icon-arrow with \`items\`

## Example

    infographic list-grid-badge-card
    data
      title Product Growth Pillars
      lists
        - label Acquisition
          desc Reach new users
          icon users
        - label Activation
          desc First aha moment
          icon rocket
        - label Retention
          desc Come back weekly
          icon repeat
    theme
      palette #4f46e5 #06b6d4 #10b981

Emit ONLY the AntV Infographic DSL in the \`dsl\` field. No markdown, no JSON, no explanation.`,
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
