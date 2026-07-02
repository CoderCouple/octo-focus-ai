import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, isNull } from "drizzle-orm";
import { Database, DRIZZLE } from "../database.module";
import { compositionMessages, compositions } from "../schemas/compositions";
import { BaseRepository } from "./base.repository";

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
}
