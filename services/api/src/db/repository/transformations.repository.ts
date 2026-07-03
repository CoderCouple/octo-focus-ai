import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { Database, DRIZZLE } from "../database.module";
import {
  transformations,
  transformationTemplates,
} from "../schemas/transformations";
import { BaseRepository } from "./base.repository";

@Injectable()
export class TransformationTemplatesRepository extends BaseRepository<
  typeof transformationTemplates
> {
  constructor(@Inject(DRIZZLE) db: Database) {
    super(db, transformationTemplates);
  }

  async listSystem() {
    return this.db
      .select()
      .from(transformationTemplates)
      .where(eq(transformationTemplates.isSystem, true))
      .orderBy(transformationTemplates.name);
  }

  async listForWorkspace(workspaceId: string) {
    return this.db
      .select()
      .from(transformationTemplates)
      .where(
        sql`(${transformationTemplates.workspaceId} = ${workspaceId} OR ${transformationTemplates.isSystem} = true)`,
      )
      .orderBy(transformationTemplates.name);
  }

  async findByNameAndSystem(name: string) {
    const rows = await this.db
      .select()
      .from(transformationTemplates)
      .where(
        and(
          eq(transformationTemplates.name, name),
          eq(transformationTemplates.isSystem, true),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async findAllByNameAndSystem(name: string) {
    return this.db
      .select()
      .from(transformationTemplates)
      .where(
        and(
          eq(transformationTemplates.name, name),
          eq(transformationTemplates.isSystem, true),
        ),
      )
      .orderBy(transformationTemplates.createdAt);
  }
}

@Injectable()
export class TransformationsRepository extends BaseRepository<typeof transformations> {
  constructor(@Inject(DRIZZLE) db: Database) {
    super(db, transformations);
  }

  async findActiveById(id: string) {
    const rows = await this.db
      .select()
      .from(transformations)
      .where(and(eq(transformations.id, id), isNull(transformations.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async listByProject(projectId: string) {
    return this.db
      .select()
      .from(transformations)
      .where(and(eq(transformations.projectId, projectId), isNull(transformations.deletedAt)))
      .orderBy(desc(transformations.updatedAt));
  }

  async listForWorkspace(workspaceId: string) {
    return this.db
      .select()
      .from(transformations)
      .where(
        and(
          eq(transformations.workspaceId, workspaceId),
          isNull(transformations.deletedAt),
        ),
      )
      .orderBy(desc(transformations.updatedAt));
  }

  async softDeleteById(id: string) {
    const rows = await this.db
      .update(transformations)
      .set({ deletedAt: new Date() })
      .where(eq(transformations.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async findBySlug(slug: string) {
    const rows = await this.db
      .select()
      .from(transformations)
      .where(and(eq(transformations.publicSlug, slug), isNull(transformations.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  /**
   * Reassign every run pointing at `fromTemplateId` to `toTemplateId`.
   * Used by the seeder when deduping duplicated system templates —
   * we can't drop a template while runs still reference it (FK
   * constraint ON DELETE RESTRICT).
   */
  async reassignTemplate(fromTemplateId: string, toTemplateId: string) {
    await this.db
      .update(transformations)
      .set({ templateId: toTemplateId })
      .where(eq(transformations.templateId, fromTemplateId));
  }
}
