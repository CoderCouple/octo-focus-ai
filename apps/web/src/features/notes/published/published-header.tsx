/**
 * Article header for published notes: uppercase kicker (kind · date ·
 * read time), serif H1, optional deck, and the inline author card.
 * Every downstream element inherits the reader font family from the
 * <article> style set by useNoteTypography, so the H1 renders in the
 * same face the reader picks.
 */
import { AuthorCard } from "./author-card";

interface PublishedHeaderProps {
  kicker: string;
  title: string;
  deck?: string | null;
  authorId: string;
  isAuthenticated: boolean;
  currentUserId: string | null;
  publicUrl: string;
}

export function PublishedHeader({
  kicker,
  title,
  deck,
  authorId,
  isAuthenticated,
  currentUserId,
  publicUrl,
}: PublishedHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      <div className="text-muted-foreground text-[11px] font-medium uppercase tracking-[0.14em]">
        {kicker}
      </div>
      <h1
        className="text-foreground text-4xl font-bold leading-[1.05] tracking-tight md:text-[54px]"
        // Serif typography inherits from the ancestor <article> style so
        // this heading automatically picks up Fraunces/Instrument/etc.
      >
        {title}
      </h1>
      {deck ? (
        <p className="text-muted-foreground text-lg leading-snug md:text-xl">{deck}</p>
      ) : null}
      <AuthorCard
        authorId={authorId}
        isAuthenticated={isAuthenticated}
        currentUserId={currentUserId}
        publicUrl={publicUrl}
        variant="inline"
      />
    </header>
  );
}
