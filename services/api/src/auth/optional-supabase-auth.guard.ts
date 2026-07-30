import { CanActivate, ExecutionContext, Inject, Injectable } from "@nestjs/common";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createHash } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { buildIdFromUuid } from "@octofocus/shared";
import { Database, DRIZZLE } from "../db/database.module";
import { cliTokens, users } from "../db/schema";
import { SUPABASE_CLIENT } from "./supabase.tokens";

/**
 * Interface for a request that MAY carry an authenticated user. Handlers
 * behind {@link OptionalSupabaseAuthGuard} must handle `user === undefined`.
 */
export interface OptionalAuthRequest {
  user?: (User & { id: string }) | undefined;
  headers: Record<string, string | undefined>;
}

/**
 * Softer variant of `SupabaseAuthGuard` — never throws, always allows the
 * request through, but attaches `req.user` when a valid bearer token is
 * present. Use on public reads that want to personalise the response for
 * logged-in visitors (e.g. "have I already upvoted this post?").
 */
@Injectable()
export class OptionalSupabaseAuthGuard implements CanActivate {
  constructor(
    @Inject(SUPABASE_CLIENT) private readonly supabase: SupabaseClient,
    @Inject(DRIZZLE) private readonly db: Database,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<OptionalAuthRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
    if (!token) return true;

    try {
      if (token.startsWith("oft_")) {
        const tokenHash = createHash("sha256").update(token).digest("hex");
        const rows = await this.db
          .select()
          .from(cliTokens)
          .where(and(eq(cliTokens.tokenHash, tokenHash), isNull(cliTokens.revokedAt)))
          .limit(1);
        const row = rows[0];
        if (!row) return true;
        if (row.expiresAt && row.expiresAt.getTime() <= Date.now()) return true;
        const userRows = await this.db
          .select()
          .from(users)
          .where(eq(users.id, row.userId))
          .limit(1);
        const userRow = userRows[0];
        if (!userRow) return true;
        request.user = {
          id: userRow.id,
          email: userRow.email,
          app_metadata: {},
          user_metadata: { name: userRow.name, cliTokenId: row.id },
          aud: "authenticated",
          created_at: userRow.createdAt.toISOString(),
        } as User & { id: string };
        return true;
      }
      const { data, error } = await this.supabase.auth.getUser(token);
      if (error || !data.user) return true;
      request.user = { ...data.user, id: buildIdFromUuid("usr", data.user.id) };
    } catch {
      // Any failure just leaves user undefined — anon flow.
    }
    return true;
  }
}
