"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Compass, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { useNotesStore } from "@/stores/notes-store";
import { useFlashcardStore } from "@/stores/flashcards-store";
import { useTourStore } from "@/stores/tour-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import { DEMO_TOUR_UI_COPY } from "@/lib/demo-tour-steps";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";

export function DemoModeBanner() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  const isDemoMode = useNotesStore((state) => state.isDemoMode);
  const notesCount = useNotesStore((state) => state.notes.length);
  const resetNotesDemo = useNotesStore((state) => state.resetDemoSandbox);
  const exitNotesDemo = useNotesStore((state) => state.exitDemoSandbox);

  const resetCardsDemo = useFlashcardStore((state) => state.resetDemoSandbox);
  const exitCardsDemo = useFlashcardStore((state) => state.exitDemoSandbox);

  const startTour = useTourStore((state) => state.startTour);
  const closeTour = useTourStore((state) => state.closeTour);
  const resetTourSession = useTourStore((state) => state.resetTourSession);
  const { locale } = useLocale();
  const tourLabel = DEMO_TOUR_UI_COPY[locale === "id" ? "id" : "en"].tourLabel;
  const tb = getWorkspaceCopy(locale).shell.demoBanner;

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isDemoMode || pathname === "/" || pathname === "/demo") {
    return null;
  }

  const handleReset = () => {
    resetNotesDemo();
    resetCardsDemo();
    toast.success(tb.toastResetTitle, {
      description: tb.toastResetDesc,
    });
  };

  const handleExit = () => {
    closeTour(false);
    resetTourSession();
    exitNotesDemo();
    exitCardsDemo();
    toast.info(tb.toastExitTitle, {
      description: tb.toastExitDesc,
    });
  };

  return (
    <div
      role="region"
      aria-label="Demo Sandbox Status"
      className="w-full h-9 border-t border-[var(--border)] bg-[var(--bg-secondary)]/95 text-[var(--text-primary)]"
    >
      <div className="w-full max-w-[1680px] h-full mx-auto px-4 sm:px-8 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-2 h-2 bg-[var(--accent-lime)] outline outline-1 outline-[var(--text-primary)]/35 shrink-0"
            aria-hidden="true"
          />
          <span className="font-medium text-[var(--text-primary)] shrink-0">
            {tb.title}
          </span>
          <span className="hidden sm:inline text-[var(--text-secondary)] truncate">
            {tb.activeDetail(notesCount)}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => startTour(0)}
            className="inline-flex items-center gap-1 text-[var(--text-primary)] hover:opacity-75 underline underline-offset-4 decoration-[var(--accent-lime)] transition-opacity cursor-pointer"
          >
            <Compass className="hidden sm:block w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">{tourLabel}</span>
            <span className="sm:hidden">{tb.tourShort}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-hover)] transition-colors cursor-pointer"
          >
            <RotateCcw className="hidden sm:block w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">{tb.resetFixture}</span>
            <span className="sm:hidden">{tb.resetShort}</span>
          </button>

          <button
            type="button"
            onClick={handleExit}
            className="h-6 px-2 sm:px-2.5 border border-[var(--border)] hover:border-[var(--text-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">{tb.exitDemo}</span>
            <span className="sm:hidden">{tb.exitShort}</span>
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DemoModeSpacer() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const isDemoMode = useNotesStore((state) => state.isDemoMode);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isDemoMode || pathname === "/" || pathname === "/demo") {
    return null;
  }

  return <div className="h-9 shrink-0" aria-hidden="true" />;
}
