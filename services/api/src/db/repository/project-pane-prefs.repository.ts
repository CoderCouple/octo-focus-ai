import { Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { Database, DRIZZLE } from "../database.module";
import { projectPanePrefs } from "../schemas/project-pane-prefs";

@Injectable()
export class ProjectPanePrefsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async find(userId: string, projectId: string) {
    const rows = await this.db
      .select()
      .from(projectPanePrefs)
      .where(
        and(eq(projectPanePrefs.userId, userId), eq(projectPanePrefs.projectId, projectId)),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async upsert(userId: string, projectId: string, pane: string) {
    const rows = await this.db
      .insert(projectPanePrefs)
      .values({ userId, projectId, pane })
      .onConflictDoUpdate({
        target: [projectPanePrefs.userId, projectPanePrefs.projectId],
        set: { pane, updatedAt: new Date() },
      })
      .returning();
    if (!rows[0]) throw new Error("Upsert failed on project_pane_prefs");
    return rows[0];
  }
}
