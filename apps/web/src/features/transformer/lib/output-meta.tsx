import {
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Network,
  type LucideIcon,
} from "lucide-react";
import type { OutputKind } from "../types";

export const OUTPUT_META: Record<OutputKind, { label: string; icon: LucideIcon }> = {
  quiz: { label: "Quiz", icon: HelpCircle },
  flashcards: { label: "Flashcards", icon: Layers },
  infographic: { label: "Infographic", icon: ImageIcon },
  mindmap: { label: "Mind Map", icon: Network },
  markdown: { label: "Summary", icon: FileText },
};
