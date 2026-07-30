import { z } from "zod";

export * from "./ids";
import { ID_PREFIXES, type IdPrefix } from "./ids";

// =============================================================================
// ID validators — one per resource, plus a generic prefixed-id checker.
// =============================================================================

const UUID_BODY = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.source;

function prefixedId<P extends IdPrefix>(prefix: P) {
  return z.string().regex(new RegExp(`^${prefix}_${UUID_BODY}$`), {
    message: `Expected ${prefix}_<uuid> id`,
  });
}

export const UserIdSchema = prefixedId(ID_PREFIXES.user);
export const WorkspaceIdSchema = prefixedId(ID_PREFIXES.workspace);
export const WorkspaceMemberIdSchema = prefixedId(ID_PREFIXES.workspaceMember);
export const ProjectIdSchema = prefixedId(ID_PREFIXES.project);
export const PageIdSchema = prefixedId(ID_PREFIXES.page);
export const PageBlockIdSchema = prefixedId(ID_PREFIXES.pageBlock);
export const CanvasIdSchema = prefixedId(ID_PREFIXES.canvas);
export const CanvasSnapshotIdSchema = prefixedId(ID_PREFIXES.canvasSnapshot);
export const PageCanvasLinkIdSchema = prefixedId(ID_PREFIXES.pageCanvasLink);
export const AgentIdSchema = prefixedId(ID_PREFIXES.agent);
export const AiRunIdSchema = prefixedId(ID_PREFIXES.aiRun);
export const ChangeEventIdSchema = prefixedId(ID_PREFIXES.changeEvent);
export const ResourceShareIdSchema = prefixedId(ID_PREFIXES.resourceShare);
export const ShareLinkIdSchema = prefixedId(ID_PREFIXES.shareLink);
export const CanvasAssetIdSchema = prefixedId(ID_PREFIXES.canvasAsset);
export const CliTokenIdSchema = prefixedId(ID_PREFIXES.cliToken);

// =============================================================================
// Existing enums + agent config
// =============================================================================

export const WorkspaceRoleSchema = z.enum(["OWNER", "ADMIN", "MEMBER"]);

export const WorkspaceCreateSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "lowercase letters, digits, hyphens")
    .optional(),
});

export const WorkspaceUpdateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  slug: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/)
    .optional(),
});

export const WorkspaceSchema = z.object({
  id: WorkspaceIdSchema,
  name: z.string(),
  slug: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const WorkspaceMemberInviteSchema = z.object({
  email: z.string().email(),
  role: WorkspaceRoleSchema.default("MEMBER"),
});

export const WorkspaceMemberUpdateSchema = z.object({
  role: WorkspaceRoleSchema,
});

export const WorkspaceMemberSchema = z.object({
  id: WorkspaceMemberIdSchema,
  workspaceId: WorkspaceIdSchema,
  userId: UserIdSchema,
  role: WorkspaceRoleSchema,
  createdAt: z.string(),
  user: z
    .object({
      id: UserIdSchema,
      name: z.string(),
      email: z.string(),
      avatarUrl: z.string().nullable(),
    })
    .optional(),
});

export type WorkspaceCreate = z.infer<typeof WorkspaceCreateSchema>;
export type WorkspaceUpdate = z.infer<typeof WorkspaceUpdateSchema>;
export type Workspace = z.infer<typeof WorkspaceSchema>;
export type WorkspaceMemberInvite = z.infer<typeof WorkspaceMemberInviteSchema>;
export type WorkspaceMemberUpdate = z.infer<typeof WorkspaceMemberUpdateSchema>;
export type WorkspaceMember = z.infer<typeof WorkspaceMemberSchema>;

export const AgentActionSchema = z.enum([
  "page.create",
  "page.update",
  "canvas.create",
  "canvas.update",
  "diagram.generate",
  "diagram.layout",
  "diagram.explain",
]);

export const AgentConfigSchema = z.object({
  model: z.string().default("gpt-4.1-mini"),
  instructions: z.string(),
  allowedActions: z.array(AgentActionSchema),
  allowedProjectIds: z.array(ProjectIdSchema).optional(),
  canEditPages: z.boolean().default(true),
  canEditCanvases: z.boolean().default(true),
  requiresApproval: z.boolean().default(true),
});

export const HealthResponseSchema = z.object({
  ok: z.boolean(),
  service: z.string(),
  timestamp: z.string(),
});

// =============================================================================
// Publish / share enums
// =============================================================================

export const VisibilitySchema = z.enum(["private", "unlisted", "workspace", "public"]);
export const ResourceKindSchema = z.enum([
  "project",
  "page",
  "canvas",
  "meeting",
  "component",
  "figure",
]);
export const SharePermissionSchema = z.enum(["viewer", "commenter", "editor", "admin"]);
export const ShareStatusSchema = z.enum(["active", "pending", "revoked", "expired"]);

// =============================================================================
// Per-resource settings (UI prefs in DB)
// =============================================================================

export const ProjectSettingsSchema = z
  .object({
    defaultView: z.enum(["notes", "canvas", "split"]).optional(),
  })
  .passthrough();

export const PageSettingsSchema = z
  .object({
    font: z.enum(["sans", "serif", "mono"]).optional(),
    lineWidth: z.enum(["narrow", "default", "wide"]).optional(),
  })
  .passthrough();

export const CanvasSettingsSchema = z
  .object({
    showGrid: z.boolean().optional(),
    snapToGrid: z.boolean().optional(),
    autoShape: z.boolean().optional(),
  })
  .passthrough();

// =============================================================================
// Project / page / canvas
// =============================================================================

export const ProjectCreateSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  icon: z.string().max(50).optional(),
});

export const ProjectUpdateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).nullable().optional(),
  icon: z.string().max(50).nullable().optional(),
  settings: ProjectSettingsSchema.optional(),
});

export const CreatorSummarySchema = z.object({
  id: UserIdSchema,
  name: z.string(),
  email: z.string(),
});

export const ProjectSchema = z.object({
  id: ProjectIdSchema,
  workspaceId: WorkspaceIdSchema,
  createdByUserId: UserIdSchema,
  name: z.string(),
  description: z.string().nullable(),
  icon: z.string().nullable(),
  publicSlug: z.string().nullable(),
  visibility: VisibilitySchema,
  publishedAt: z.string().nullable(),
  lastPublishedAt: z.string().nullable(),
  settings: ProjectSettingsSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  archivedAt: z.string().nullable(),
  /**
   * Returned by list endpoints so cards can show accurate chips for
   * what the project actually contains. Single-resource fetches omit
   * these — clients treat undefined as "unknown" (fall back to false
   * for chip rendering).
   */
  hasNote: z.boolean().optional(),
  hasCanvas: z.boolean().optional(),
  /** Creator + share-count returned by list endpoints. */
  creator: CreatorSummarySchema.nullable().optional(),
  sharedCount: z.number().optional(),
});

export const PageCreateSchema = z.object({
  title: z.string().min(1).max(120).default("Untitled"),
});

export const PageUpdateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  document: z.unknown().optional(),
  contentMd: z.string().optional(),
  settings: PageSettingsSchema.optional(),
});

export const PageSchema = z.object({
  id: PageIdSchema,
  projectId: ProjectIdSchema,
  title: z.string(),
  document: z.unknown(),
  contentMd: z.string(),
  publicSlug: z.string().nullable(),
  visibility: VisibilitySchema,
  publishedAt: z.string().nullable(),
  lastPublishedAt: z.string().nullable(),
  settings: PageSettingsSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

export const CanvasCreateSchema = z.object({
  title: z.string().min(1).max(120).default("Untitled canvas"),
});

export const CanvasUpdateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  document: z.unknown().optional(),
  diagramSchema: z.unknown().nullable().optional(),
  settings: CanvasSettingsSchema.optional(),
});

export const CanvasSchema = z.object({
  id: CanvasIdSchema,
  projectId: ProjectIdSchema,
  title: z.string(),
  document: z.unknown(),
  diagramSchema: z.unknown().nullable(),
  publicSlug: z.string().nullable(),
  visibility: VisibilitySchema,
  publishedAt: z.string().nullable(),
  lastPublishedAt: z.string().nullable(),
  settings: CanvasSettingsSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

// =============================================================================
// AI runs + audit
// =============================================================================

export const AiRunStatusSchema = z.enum([
  "PENDING",
  "RUNNING",
  "SUCCEEDED",
  "FAILED",
  "CANCELLED",
]);

export const AiRunCreateSchema = z.object({
  workspaceId: WorkspaceIdSchema,
  agentId: AgentIdSchema.optional(),
  projectId: ProjectIdSchema.optional(),
  pageId: PageIdSchema.optional(),
  canvasId: CanvasIdSchema.optional(),
  action: z.string().min(1).max(120),
  input: z.unknown(),
});

export const AiRunUpdateSchema = z.object({
  status: AiRunStatusSchema.optional(),
  output: z.unknown().optional(),
});

export const AiRunSchema = z.object({
  id: AiRunIdSchema,
  userId: UserIdSchema.nullable(),
  agentId: AgentIdSchema.nullable(),
  workspaceId: WorkspaceIdSchema,
  projectId: ProjectIdSchema.nullable(),
  pageId: PageIdSchema.nullable(),
  canvasId: CanvasIdSchema.nullable(),
  action: z.string(),
  status: AiRunStatusSchema,
  input: z.unknown(),
  output: z.unknown().nullable(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});

export const ChangeActorTypeSchema = z.enum(["USER", "AGENT"]);

export const ChangeEventSchema = z.object({
  id: ChangeEventIdSchema,
  workspaceId: WorkspaceIdSchema,
  actorType: ChangeActorTypeSchema,
  userId: UserIdSchema.nullable(),
  agentId: AgentIdSchema.nullable(),
  entityType: z.string(),
  entityId: z.string(),
  action: z.string(),
  before: z.unknown().nullable(),
  after: z.unknown().nullable(),
  patch: z.unknown().nullable(),
  createdAt: z.string(),
});

// =============================================================================
// Sharing
// =============================================================================

export const PublishUpdateSchema = z.object({
  visibility: VisibilitySchema,
  /**
   * Per-page publish toggles (notes only — canvases/etc ignore them).
   * All default true when omitted so existing publish flows keep
   * behaving the way they did before the redesign.
   */
  commentsEnabled: z.boolean().optional(),
  applauseEnabled: z.boolean().optional(),
  highlightsEnabled: z.boolean().optional(),
});

export const PublishedResourceSchema = z.object({
  resourceKind: ResourceKindSchema,
  resourceId: z.string(),
  publicSlug: z.string(),
  visibility: VisibilitySchema,
  publishedAt: z.string().nullable(),
  lastPublishedAt: z.string().nullable(),
  workspaceSlug: z.string(),
  publicUrl: z.string(),
});

export const ResourceShareCreateSchema = z
  .object({
    resourceKind: ResourceKindSchema,
    resourceId: z.string(),
    grantedToUserId: UserIdSchema.optional(),
    grantedToEmail: z.string().email().optional(),
    permission: SharePermissionSchema.default("viewer"),
    expiresAt: z.string().datetime().optional(),
    note: z.string().max(500).optional(),
  })
  .refine((v) => !!v.grantedToUserId !== !!v.grantedToEmail, {
    message: "Provide exactly one of grantedToUserId or grantedToEmail.",
  });

export const ResourceShareUpdateSchema = z.object({
  permission: SharePermissionSchema.optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  note: z.string().max(500).nullable().optional(),
});

export const ResourceShareSchema = z.object({
  id: ResourceShareIdSchema,
  workspaceId: WorkspaceIdSchema,
  resourceKind: ResourceKindSchema,
  resourceId: z.string(),
  grantedToUserId: UserIdSchema.nullable(),
  grantedToEmail: z.string().nullable(),
  permission: SharePermissionSchema,
  status: ShareStatusSchema,
  grantedByUserId: UserIdSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  acceptedAt: z.string().nullable(),
  revokedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  note: z.string().nullable(),
});

export const ShareLinkCreateSchema = z.object({
  resourceKind: ResourceKindSchema,
  resourceId: z.string(),
  permission: SharePermissionSchema.default("viewer"),
  password: z.string().min(4).max(200).optional(),
  expiresAt: z.string().datetime().optional(),
  maxUses: z.number().int().positive().optional(),
  note: z.string().max(500).optional(),
});

export const ShareLinkSchema = z.object({
  id: ShareLinkIdSchema,
  workspaceId: WorkspaceIdSchema,
  resourceKind: ResourceKindSchema,
  resourceId: z.string(),
  token: z.string(),
  permission: SharePermissionSchema,
  hasPassword: z.boolean(),
  expiresAt: z.string().nullable(),
  maxUses: z.number().int().nullable(),
  useCount: z.number().int(),
  revokedAt: z.string().nullable(),
  createdByUserId: UserIdSchema,
  createdAt: z.string(),
  lastUsedAt: z.string().nullable(),
  note: z.string().nullable(),
  url: z.string(),
});

// =============================================================================
// User preferences
// =============================================================================

// =============================================================================
// Canvas exports (image assets)
// =============================================================================

export const CanvasAssetFormatSchema = z.enum(["svg", "png"]);

export const CanvasAssetCreateSchema = z.object({
  format: CanvasAssetFormatSchema.default("svg"),
  content: z.string().min(1).max(5_000_000), // base64-encoded payload, ~5MB cap
  contentType: z.string().min(1).max(120).default("image/svg+xml"),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  title: z.string().max(120).optional(),
  visibility: VisibilitySchema.default("public"),
});

export const CanvasAssetSchema = z.object({
  id: CanvasAssetIdSchema,
  canvasId: CanvasIdSchema,
  publicSlug: z.string(),
  visibility: VisibilitySchema,
  format: CanvasAssetFormatSchema,
  contentType: z.string(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  title: z.string().nullable(),
  createdAt: z.string(),
  revokedAt: z.string().nullable(),
  url: z.string(),
  markdown: z.string(),
});

export type CanvasAssetFormat = z.infer<typeof CanvasAssetFormatSchema>;
export type CanvasAssetCreate = z.infer<typeof CanvasAssetCreateSchema>;
export type CanvasAsset = z.infer<typeof CanvasAssetSchema>;

export const NotesFontFamilySchema = z.enum([
  // Serif
  "fraunces",
  "instrument-serif",
  "georgia",
  "newsreader",
  // Sans
  "inter",
  "geist",
  "system",
  // Mono
  "ia-writer-mono",
]);
export const NotesFontSizeSchema = z.enum(["sm", "md", "lg", "xl"]);
export const NotesLineHeightSchema = z.enum(["compact", "normal", "relaxed"]);

export type NotesFontFamily = z.infer<typeof NotesFontFamilySchema>;
export type NotesFontSize = z.infer<typeof NotesFontSizeSchema>;
export type NotesLineHeight = z.infer<typeof NotesLineHeightSchema>;

export const UserPreferenceSchema = z.object({
  userId: UserIdSchema,
  defaultNotesFont: z.enum(["sans", "serif", "mono"]),
  notesFontFamily: NotesFontFamilySchema,
  notesFontSize: NotesFontSizeSchema,
  notesLineHeight: NotesLineHeightSchema,
  theme: z.enum(["system", "light", "dark"]),
  sendNotificationEmails: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const UserPreferenceUpdateSchema = z.object({
  defaultNotesFont: z.enum(["sans", "serif", "mono"]).optional(),
  notesFontFamily: NotesFontFamilySchema.optional(),
  notesFontSize: NotesFontSizeSchema.optional(),
  notesLineHeight: NotesLineHeightSchema.optional(),
  theme: z.enum(["system", "light", "dark"]).optional(),
  sendNotificationEmails: z.boolean().optional(),
});

// =============================================================================
// CLI / agent tokens
// =============================================================================

export const CliTokenCreateSchema = z.object({
  name: z.string().min(1).max(80),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});

export const CliTokenSchema = z.object({
  id: CliTokenIdSchema,
  userId: UserIdSchema,
  name: z.string(),
  tokenPreview: z.string(),
  lastUsedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  createdAt: z.string(),
  revokedAt: z.string().nullable(),
});

export const CliTokenCreatedSchema = CliTokenSchema.extend({
  plaintext: z.string(),
});

// =============================================================================
// Types
// =============================================================================

export type WorkspaceRole = z.infer<typeof WorkspaceRoleSchema>;
export type AgentAction = z.infer<typeof AgentActionSchema>;
export type AgentConfig = z.infer<typeof AgentConfigSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export type Visibility = z.infer<typeof VisibilitySchema>;
export type ResourceKind = z.infer<typeof ResourceKindSchema>;
export type SharePermission = z.infer<typeof SharePermissionSchema>;
export type ShareStatus = z.infer<typeof ShareStatusSchema>;

export type ProjectSettings = z.infer<typeof ProjectSettingsSchema>;
export type PageSettings = z.infer<typeof PageSettingsSchema>;
export type CanvasSettings = z.infer<typeof CanvasSettingsSchema>;

export type Project = z.infer<typeof ProjectSchema>;
export type CreatorSummary = z.infer<typeof CreatorSummarySchema>;
export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;
export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;

export type Page = z.infer<typeof PageSchema>;
export type PageCreate = z.infer<typeof PageCreateSchema>;
export type PageUpdate = z.infer<typeof PageUpdateSchema>;

export type Canvas = z.infer<typeof CanvasSchema>;
export type CanvasCreate = z.infer<typeof CanvasCreateSchema>;
export type CanvasUpdate = z.infer<typeof CanvasUpdateSchema>;

export type AiRunStatus = z.infer<typeof AiRunStatusSchema>;
export type AiRunCreate = z.infer<typeof AiRunCreateSchema>;
export type AiRunUpdate = z.infer<typeof AiRunUpdateSchema>;
export type AiRun = z.infer<typeof AiRunSchema>;

export type ChangeActorType = z.infer<typeof ChangeActorTypeSchema>;
export type ChangeEvent = z.infer<typeof ChangeEventSchema>;

export type PublishUpdate = z.infer<typeof PublishUpdateSchema>;
export type PublishedResource = z.infer<typeof PublishedResourceSchema>;

export type ResourceShare = z.infer<typeof ResourceShareSchema>;
export type ResourceShareCreate = z.infer<typeof ResourceShareCreateSchema>;
export type ResourceShareUpdate = z.infer<typeof ResourceShareUpdateSchema>;

export type ShareLink = z.infer<typeof ShareLinkSchema>;
export type ShareLinkCreate = z.infer<typeof ShareLinkCreateSchema>;

export type UserPreference = z.infer<typeof UserPreferenceSchema>;
export type UserPreferenceUpdate = z.infer<typeof UserPreferenceUpdateSchema>;

export type CliTokenCreate = z.infer<typeof CliTokenCreateSchema>;
export type CliToken = z.infer<typeof CliTokenSchema>;
export type CliTokenCreated = z.infer<typeof CliTokenCreatedSchema>;

// =============================================================================
// Notes engagement — votes, highlights, comments, follows
// =============================================================================

export const PageHighlightIdSchema = prefixedId(ID_PREFIXES.pageHighlight);
export const PageCommentIdSchema = prefixedId(ID_PREFIXES.pageComment);

/** ±1. Zero would mean "no vote" — use DELETE for that. */
export const VoteValueSchema = z.union([z.literal(1), z.literal(-1)]);

export const PageVoteInputSchema = z.object({
  value: VoteValueSchema,
});

export const PageEngagementSummarySchema = z.object({
  /** Net (upvotes − downvotes). Kept for back-compat with pre-split UIs. */
  applauseCount: z.number().int(),
  /** Total upvotes. Rendered next to the ▲ thumb in the left rail. */
  upvoteCount: z.number().int(),
  /** Total downvotes. Rendered next to the ▼ thumb in the left rail. */
  downvoteCount: z.number().int(),
  highlightCount: z.number().int(),
  commentCount: z.number().int(),
  viewCount: z.number().int(),
  /** null when the reader isn't authenticated. */
  currentUserVote: VoteValueSchema.nullable(),
});

/**
 * Palette entry the reader picks when creating a highlight. Names are
 * stable — the client maps name → CSS colour so the palette can be
 * re-themed without a data migration.
 */
export const HighlightColorSchema = z.enum([
  "default",
  "yellow",
  "green",
  "blue",
  "pink",
]);
export type HighlightColor = z.infer<typeof HighlightColorSchema>;

export const HighlightCreateSchema = z.object({
  blockId: z.string().min(1).max(120),
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(1),
  quote: z.string().min(1).max(2000),
  color: HighlightColorSchema.default("default"),
});

export const HighlightSchema = z.object({
  id: PageHighlightIdSchema,
  pageId: PageIdSchema,
  userId: UserIdSchema,
  blockId: z.string(),
  startOffset: z.number().int(),
  endOffset: z.number().int(),
  quote: z.string(),
  color: HighlightColorSchema,
  createdAt: z.string(),
});

/**
 * Optional anchor — when all four fields are set, the comment is a
 * "remark" attached to a specific text passage inside the article
 * (Google Docs style). When null, it's a top-level response.
 * A single table + endpoint handles both; the reader UI branches on
 * whether the anchor fields are populated.
 */
export const CommentAnchorSchema = z.object({
  blockId: z.string().min(1).max(120),
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(1),
  quote: z.string().min(1).max(2000),
});
export type CommentAnchor = z.infer<typeof CommentAnchorSchema>;

export const CommentCreateSchema = z.object({
  body: z.string().min(1).max(4000),
  parentId: PageCommentIdSchema.optional(),
  anchor: CommentAnchorSchema.optional(),
});

export const CommentUpdateSchema = z.object({
  body: z.string().min(1).max(4000),
});

export const CommentSchema: z.ZodType<{
  id: string;
  pageId: string;
  userId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  parentId: string | null;
  body: string;
  anchor: CommentAnchor | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  replies: Array<z.infer<typeof CommentSchema>>;
}> = z.lazy(() =>
  z.object({
    id: PageCommentIdSchema,
    pageId: PageIdSchema,
    userId: UserIdSchema,
    authorName: z.string(),
    authorAvatarUrl: z.string().nullable(),
    parentId: PageCommentIdSchema.nullable(),
    body: z.string(),
    anchor: CommentAnchorSchema.nullable(),
    createdAt: z.string(),
    editedAt: z.string().nullable(),
    deletedAt: z.string().nullable(),
    replies: z.array(CommentSchema),
  }),
);

export const UserProfileSchema = z.object({
  id: UserIdSchema,
  name: z.string(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
  followerCount: z.number().int(),
  followingCount: z.number().int(),
  /** null when viewer isn't logged in. */
  isFollowedByViewer: z.boolean().nullable(),
});

export type PageVoteInput = z.infer<typeof PageVoteInputSchema>;
export type VoteValue = z.infer<typeof VoteValueSchema>;
export type PageEngagementSummary = z.infer<typeof PageEngagementSummarySchema>;
export type HighlightCreate = z.infer<typeof HighlightCreateSchema>;
export type Highlight = z.infer<typeof HighlightSchema>;
export type CommentCreate = z.infer<typeof CommentCreateSchema>;
export type CommentUpdate = z.infer<typeof CommentUpdateSchema>;
export type Comment = z.infer<typeof CommentSchema>;
export type UserProfile = z.infer<typeof UserProfileSchema>;
