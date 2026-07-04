/**
 * Central registry of every semantic PostHog event name used in the app.
 * Grouped by surface. Keeping them in one place makes it easy to grep
 * for callers, spot naming drift, and audit coverage against the
 * dashboards in PostHog.
 *
 * These are *string constants* rather than a TypeScript enum so the
 * emitted values in PostHog are exactly what appears in code — no
 * numeric coercion surprises.
 */
export const EVENTS = {
  // --- Semantic pageview (fires alongside $pageview from AnalyticsProvider)
  PAGE_VIEW: "page.view",

  // --- Marketing / acquisition
  LANDING_CTA_CLICK: "landing.cta_click",
  LANDING_USE_CASE_VIEW: "landing.use_case_view",
  LANDING_FAQ_EXPAND: "landing.faq_expand",
  LANDING_WAITLIST_SUBMIT: "landing.waitlist_submit",
  MARKETING_FOOTER_LINK_CLICK: "marketing.footer_link_click",

  // --- Auth
  AUTH_LOGIN_SUBMIT: "auth.login_submit",
  AUTH_LOGIN_SUCCESS: "auth.login_success",
  AUTH_LOGIN_FAIL: "auth.login_fail",
  AUTH_SIGNUP_SUBMIT: "auth.signup_submit",
  AUTH_SIGNUP_SUCCESS: "auth.signup_success",
  AUTH_CLI_CONNECT_VIEW: "auth.cli.connect_view",
  AUTH_CLI_CALLBACK: "auth.cli.callback",
  AUTH_LOGOUT: "auth.logout",
  INVITE_VIEW: "invite.view",
  INVITE_ACCEPT: "invite.accept",

  // --- Workspace shell
  WORKSPACE_SWITCH: "workspace.switch",
  WORKSPACE_SIDEBAR_CLICK: "workspace.sidebar_click",
  WORKSPACE_NEW_MENU_OPEN: "workspace.new_menu_open",
  WORKSPACE_NEW_MENU_SELECT: "workspace.new_menu_select",
  WORKSPACE_SEARCH_OPEN: "workspace.search_open",
  WORKSPACE_SEARCH_QUERY: "workspace.search_query",
  WORKSPACE_THEME_CHANGE: "workspace.theme_change",

  // --- Notes
  NOTES_CREATE: "notes.create",
  NOTES_OPEN: "notes.open",
  NOTES_RENAME: "notes.rename",
  NOTES_DELETE: "notes.delete",
  NOTES_PUBLISH: "notes.publish",
  NOTES_UNPUBLISH: "notes.unpublish",
  NOTES_SHARE_LINK_COPY: "notes.share_link_copy",
  NOTES_EXPORT: "notes.export",
  NOTES_SLASH_MENU_OPEN: "notes.slash_menu_open",
  NOTES_SLASH_MENU_SELECT: "notes.slash_menu_select",
  NOTES_CUSTOM_BLOCK_INSERT: "notes.custom_block_insert",
  NOTES_AI_GENERATE: "notes.ai_generate",
  NOTES_TOC_CLICK: "notes.table_of_contents_click",

  // --- Canvas
  CANVAS_CREATE: "canvas.create",
  CANVAS_OPEN: "canvas.open",
  CANVAS_SAVE: "canvas.save",
  CANVAS_DSL_TOGGLE: "canvas.dsl_toggle",
  CANVAS_DSL_EDIT: "canvas.dsl_edit",
  CANVAS_PUBLISH: "canvas.publish",
  CANVAS_UNPUBLISH: "canvas.unpublish",
  CANVAS_SHARE_LINK_COPY: "canvas.share_link_copy",
  CANVAS_TOOL_SELECT: "canvas.tool_select",
  CANVAS_DELETE: "canvas.delete",

  // --- Composer
  COMPOSER_CREATE: "composer.create",
  COMPOSER_OPEN: "composer.open",
  COMPOSER_SEND: "composer.send",
  COMPOSER_STOP: "composer.stop",
  COMPOSER_REGENERATE: "composer.regenerate",
  COMPOSER_INSERT_BLOCK_TO_NOTE: "composer.insert_block_to_note",
  COMPOSER_MODEL_SWITCH: "composer.model_switch",
  COMPOSER_DELETE: "composer.delete",

  // --- Transformer
  TRANSFORMER_CREATE: "transformer.create",
  TRANSFORMER_OPEN: "transformer.open",
  TRANSFORMER_RERUN: "transformer.rerun",
  TRANSFORMER_SHARE: "transformer.share",
  TRANSFORMER_INSERT_TO_NOTE: "transformer.insert_to_note",
  TRANSFORMER_DELETE: "transformer.delete",
  TRANSFORMER_ANALYTICS_OPEN: "transformer.analytics_open",
  TRANSFORMER_VIEW_TOGGLE: "transformer.view_toggle",

  // --- Meetings
  MEETINGS_CREATE: "meetings.create",
  MEETINGS_OPEN: "meetings.open",
  MEETINGS_RECORD_START: "meetings.record_start",
  MEETINGS_RECORD_STOP: "meetings.record_stop",
  MEETINGS_AUDIO_UPLOAD: "meetings.audio_upload",
  MEETINGS_TRANSCRIPTION_STATUS: "meetings.transcription_status",
  MEETINGS_SUMMARIZE_CLICK: "meetings.summarize_click",
  MEETINGS_SUMMARIZE_COMPLETE: "meetings.summarize_complete",
  MEETINGS_DELETE: "meetings.delete",

  // --- Components
  COMPONENTS_CREATE: "components.create",
  COMPONENTS_OPEN: "components.open",
  COMPONENTS_PUBLISH: "components.publish",
  COMPONENTS_UNPUBLISH: "components.unpublish",
  COMPONENTS_EMBED_IN_NOTE: "components.embed_in_note",
  COMPONENTS_DELETE: "components.delete",

  // --- Projects
  PROJECTS_CREATE: "projects.create",
  PROJECTS_OPEN: "projects.open",
  PROJECTS_PANE_CHANGE: "projects.pane_change",
  PROJECTS_MEMBER_INVITE: "projects.member_invite",
  PROJECTS_SHARE_ROLE_CHANGE: "projects.share_role_change",
  PROJECTS_DELETE: "projects.delete",

  // --- Settings
  SETTINGS_TOKEN_CREATE: "settings.token_create",
  SETTINGS_TOKEN_REVOKE: "settings.token_revoke",
  SETTINGS_WORKSPACE_RENAME: "settings.workspace_rename",
  SETTINGS_WORKSPACE_DELETE: "settings.workspace_delete",
  SETTINGS_PROFILE_UPDATE: "settings.profile_update",

  // --- Focus mode dwell
  FOCUS_ENTER: "focus.enter",
  FOCUS_EXIT: "focus.exit",

  // --- Public / published pages
  PUBLIC_VIEW: "public.view",
  PUBLIC_DWELL: "public.dwell",
  PUBLIC_CTA_CLICK: "public.cta_click",
  PUBLIC_COPY_LINK: "public.copy_link",
  PUBLIC_EXPAND_SOURCE: "public.expand_source",
  PUBLIC_TRANSFORMER_START: "public.transformer.start",
  PUBLIC_TRANSFORMER_QUIZ_ANSWER: "public.transformer.quiz_answer",
  PUBLIC_TRANSFORMER_QUIZ_SUBMIT: "public.transformer.quiz_submit",
  PUBLIC_TRANSFORMER_FLASHCARD_FLIP: "public.transformer.flashcard_flip",
  PUBLIC_TRANSFORMER_FLASHCARD_COMPLETE: "public.transformer.flashcard_complete",
  PUBLIC_TRANSFORMER_MINDMAP_EXPAND: "public.transformer.mindmap_expand",
  PUBLIC_TRANSFORMER_INFOGRAPHIC_SCROLL: "public.transformer.infographic_scroll_depth",
  PUBLIC_NOTE_SCROLL: "public.note.scroll_depth",
  PUBLIC_NOTE_EMBED_VIEW: "public.note.embed_view",
  PUBLIC_NOTE_EMBED_INTERACT: "public.note.embed_interact",
  PUBLIC_CANVAS_ZOOM: "public.canvas.zoom",
  PUBLIC_FIGURE_VIEW: "public.figure.view",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];
