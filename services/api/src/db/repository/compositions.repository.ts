import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { Database, DRIZZLE } from "../database.module";
import { compositionMessages, compositions } from "../schemas/compositions";
import { projects } from "../schemas/projects";
import { BaseRepository } from "./base.repository";

export interface WorkspaceCompositionSummaryRow {
  id: string;
  projectId: string;
  projectName: string;
  updatedAt: Date;
  createdAt: Date;
  messageCount: number;
}

@Injectable()
export class CompositionsRepository extends BaseRepository<typeof compositions> {
  constructor(@Inject(DRIZZLE) db: Database) {
    super(db, compositions);
  }

  async findActiveByProject(projectId: string) {
    const rows = await this.db
      .select()
      .from(compositions)
      .where(and(eq(compositions.projectId, projectId), isNull(compositions.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async listMessages(compositionId: string) {
    return this.db
      .select()
      .from(compositionMessages)
      .where(eq(compositionMessages.compositionId, compositionId))
      .orderBy(asc(compositionMessages.createdAt));
  }

  async insertMessage(input: {
    compositionId: string;
    role: string;
    content: unknown;
  }) {
    const rows = await this.db
      .insert(compositionMessages)
      .values({
        compositionId: input.compositionId,
        role: input.role,
        content: input.content as never,
      })
      .returning();
    if (!rows[0]) throw new Error("Insert failed on composition_messages");
    return rows[0];
  }

  async touch(id: string) {
    await this.db
      .update(compositions)
      .set({ updatedAt: new Date() })
      .where(eq(compositions.id, id));
  }

  async softDeleteById(id: string) {
    const rows = await this.db
      .update(compositions)
      .set({ deletedAt: new Date() })
      .where(eq(compositions.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async listForWorkspace(workspaceId: string): Promise<WorkspaceCompositionSummaryRow[]> {
    const rows = await this.db
      .select({
        id: compositions.id,
        projectId: compositions.projectId,
        projectName: projects.name,
        updatedAt: compositions.updatedAt,
        createdAt: compositions.createdAt,
      })
      .from(compositions)
      .innerJoin(projects, eq(compositions.projectId, projects.id))
      .where(and(eq(projects.workspaceId, workspaceId), isNull(compositions.deletedAt)))
      .orderBy(desc(compositions.updatedAt));

    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);
    const counts = await this.db
      .select({
        compositionId: compositionMessages.compositionId,
        count: sql<number>`count(*)::int`,
      })
      .from(compositionMessages)
      .where(inArray(compositionMessages.compositionId, ids))
      .groupBy(compositionMessages.compositionId);

    const countById = new Map(counts.map((c) => [c.compositionId, Number(c.count)]));
    return rows.map((r) => ({ ...r, messageCount: countById.get(r.id) ?? 0 }));
  }
}
