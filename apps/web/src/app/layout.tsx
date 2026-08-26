import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalyticsProvider } from "@/components/analytics-provider";
import { DeadPlaceholderShim } from "@/components/dead-placeholder-shim";
import { Toaster } from "@/components/ui/sonner";
import { EmbedModeBoot } from "@/features/embed/embed-mode-boot";
import { READER_FONT_VARIABLES } from "@/features/notes/typography/fonts";
import { QueryProvider } from "@/providers/query-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import "./globals.css";
// Hoist tldraw's CSS to the root so dynamic-imported canvas chunks don't have
// to ship their own (and risk loading the chunk before the CSS arrives).
import "tldraw/tldraw.css";

export const metadata: Metadata = {
  title: "OctoFocusAI",
  description: "The AI workspace for Humans and Agents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={READER_FONT_VARIABLES}>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <DeadPlaceholderShim />
            <EmbedModeBoot />
            <Suspense fallback={null}>
              <AnalyticsProvider />
            </Suspense>
            {children}
            <Toaster position="top-center" richColors closeButton />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
