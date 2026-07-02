/**
 * Ingest a source (URL, text, file, note, canvas ref) into a
 * uniform `sourceText` string that the LLM consumes.
 *
 * Each source kind returns:
 *   { text, meta } — text is truncated to MAX_CHARS, meta is stored
 *   on the run as jsonb for later inspection.
 */
import { Injectable, Logger } from "@nestjs/common";
import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { BadRequest, NotFound } from "../common/error/error-factory";
import { CanvasesRepository } from "../db/repository/canvases.repository";
import { PagesRepository } from "../db/repository/pages.repository";

const MAX_CHARS = 30_000;

export interface IngestedSource {
  text: string;
  meta: Record<string, unknown>;
}

@Injectable()
export class SourceIngestionService {
  private readonly logger = new Logger(SourceIngestionService.name);

  constructor(
    private readonly pagesRepo: PagesRepository,
    private readonly canvasesRepo: CanvasesRepository,
  ) {}

  ingestText(text: string): IngestedSource {
    return { text: this.cap(text), meta: {} };
  }

  async ingestUrl(url: string): Promise<IngestedSource> {
    let res: Response;
    try {
      res = await fetch(url, {
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; OctoFocusAI/1.0; +https://octofocus.ai)",
          accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        redirect: "follow",
      });
    } catch (err) {
      throw BadRequest(
        `Fetch failed for ${url}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    if (!res.ok) throw BadRequest(`Fetch returned ${res.status} for ${url}`);
    const html = await res.text();
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();
    if (!article || !article.textContent) {
      throw BadRequest(`Readability could not extract text from ${url}`);
    }
    return {
      text: this.cap(article.textContent.trim()),
      meta: {
        urlKind: "article",
        title: article.title ?? null,
        byline: article.byline ?? null,
        siteName: article.siteName ?? null,
        length: article.length ?? null,
      },
    };
  }

  async ingestNote(pageId: string): Promise<IngestedSource> {
    const page = await this.pagesRepo.findById(pageId);
    if (!page) throw NotFound(`Note ${pageId} not found.`);
    return {
      text: this.cap(page.contentMd || ""),
      meta: { pageId, title: page.title },
    };
  }

  async ingestCanvas(canvasId: string): Promise<IngestedSource> {
    const canvas = await this.canvasesRepo.findById(canvasId);
    if (!canvas) throw NotFound(`Canvas ${canvasId} not found.`);
    // The DSL is the canonical text form of a canvas — matches what
    // the code-to-diagram flow round-trips.
    const dsl = extractDslFromDiagramSchema(canvas.diagramSchema);
    return {
      text: this.cap(dsl),
      meta: { canvasId, title: canvas.title },
    };
  }

  /**
   * Extract text from an uploaded file buffer. MIME-based dispatch.
   * The file itself is not persisted — we hold the extracted text on
   * the transformation row.
   */
  async ingestFile(
    fileName: string,
    contentType: string,
    buffer: Buffer,
  ): Promise<IngestedSource> {
    if (contentType === "application/pdf" || fileName.toLowerCase().endsWith(".pdf")) {
      let parser: PDFParse | null = null;
      try {
        parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        return {
          text: this.cap(result.text),
          meta: { fileName, contentType, pageCount: result.total ?? null },
        };
      } catch (err) {
        this.logger.error(`PDF parse failed: ${err instanceof Error ? err.message : err}`);
        throw BadRequest("Could not read that PDF.");
      } finally {
        if (parser) await parser.destroy().catch(() => undefined);
      }
    }
    if (
      contentType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.toLowerCase().endsWith(".docx")
    ) {
      try {
        const parsed = await mammoth.extractRawText({ buffer });
        return {
          text: this.cap(parsed.value),
          meta: { fileName, contentType },
        };
      } catch (err) {
        this.logger.error(`DOCX parse failed: ${err instanceof Error ? err.message : err}`);
        throw BadRequest("Could not read that DOCX file.");
      }
    }
    if (contentType.startsWith("text/") || fileName.toLowerCase().endsWith(".md")) {
      return {
        text: this.cap(buffer.toString("utf-8")),
        meta: { fileName, contentType },
      };
    }
    throw BadRequest(
      `Unsupported file type: ${contentType || fileName}. Supported: PDF, DOCX, plain text, markdown.`,
    );
  }

  private cap(s: string): string {
    if (s.length <= MAX_CHARS) return s;
    return `${s.slice(0, MAX_CHARS)}\n\n[…truncated to ${MAX_CHARS} chars]`;
  }
}

function extractDslFromDiagramSchema(schema: unknown): string {
  if (!schema || typeof schema !== "object") return "";
  const obj = schema as { dsl?: string; code?: string };
  return obj.dsl || obj.code || "";
}
