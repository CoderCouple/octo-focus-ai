import type { PartialBlock } from "@blocknote/core";

/**
 * Hand-authored sample note used by the BlockNote spike. Covers the
 * default block types so we can eyeball each one on iOS + Android:
 * headings at two levels, paragraphs with inline emphasis, bullets,
 * a numbered list, and a code block.
 */
export const SAMPLE_NOTE: PartialBlock[] = [
  {
    type: "heading",
    props: { level: 1 },
    content: "Architecture · v2",
  },
  {
    type: "paragraph",
    content: [
      { type: "text", text: "Auth verifies the JWT, then hands off to ", styles: {} },
      { type: "text", text: "the gateway", styles: { bold: true } },
      { type: "text", text: " which fans out to read + write shards.", styles: {} },
    ],
  },
  {
    type: "heading",
    props: { level: 2 },
    content: "Data flow",
  },
  {
    type: "bulletListItem",
    content: "Client → API over HTTPS",
  },
  {
    type: "bulletListItem",
    content: "API → Write DB (transactional)",
  },
  {
    type: "bulletListItem",
    content: "API → Read replica (queries)",
  },
  {
    type: "heading",
    props: { level: 2 },
    content: "Deployment steps",
  },
  {
    type: "numberedListItem",
    content: "Cut a release branch, tag rc1.",
  },
  {
    type: "numberedListItem",
    content: "Run the migration in staging, verify no drift.",
  },
  {
    type: "numberedListItem",
    content: "Promote to production during the change window.",
  },
  {
    type: "paragraph",
    content: [
      { type: "text", text: "Rollback plan: ", styles: { italic: true } },
      { type: "text", text: "revert the migration, restore the previous image.", styles: {} },
    ],
  },
];
