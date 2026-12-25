"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { useNotesStore } from "@/stores/notes-store";
import { useFlashcardStore } from "@/stores/flashcards-store";

export function DemoModeBanner() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  const isDemoMode = useNotesStore((state) => state.isDemoMode);
  const notesCount = useNotesStore((state) => state.notes.length);
  const resetNotesDemo = useNotesStore((state) => state.resetDemoSandbox);
  const exitNotesDemo = useNotesStore((state) => state.exitDemoSandbox);

  const resetCardsDemo = useFlashcardStore((state) => state.resetDemoSandbox);
  const exitCardsDemo = useFlashcardStore((state) => state.exitDemoSandbox);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isDemoMode || pathname === "/" || pathname === "/demo") {
    return null;
  }

  const handleReset = () => {
    resetNotesDemo();
    resetCardsDemo();
    toast.success("Evaluation fixture restored", {
      description: "15 research notes and 12 Leitner study cards reset cleanly.",
    });
  };

  const handleExit = () => {
    exitNotesDemo();
    exitCardsDemo();
    toast.info("Exited Demo Sandbox", {
      description: "Your personal local vault has been restored.",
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
            Demo Sandbox
          </span>
          <span className="hidden sm:inline text-[var(--text-secondary)] truncate">
            — {notesCount}-note evaluation vault active (personal vault backed up in session)
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-hover)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset Fixture</span>
          </button>

          <button
            type="button"
            onClick={handleExit}
            className="h-6 px-2.5 border border-[var(--border)] hover:border-[var(--text-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Exit Demo</span>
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
