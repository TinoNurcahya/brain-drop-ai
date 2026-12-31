"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, ArrowUpRight } from "lucide-react";
import { useLocale } from "@/components/layout/LocaleProvider";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useLocale();
  const isId = locale === "id";

  useEffect(() => {
    console.error("[BrainDrop Runtime Boundary]", error);
  }, [error]);

  return (
    <div className="min-h-[72vh] flex flex-col items-center justify-center text-center px-6 py-16 text-[var(--text-primary)]">
      <div className="max-w-md space-y-6">
        <div className="font-serif text-5xl sm:text-6xl font-normal tracking-tight leading-none">
          500
        </div>

        <div className="space-y-2.5">
          <h1 className="font-serif text-2xl sm:text-3xl font-normal">
            {isId
              ? "Gangguan Tampilan Sementara"
              : "Temporary Workspace Interruption"}
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            {isId
              ? "Catatan lokalmu tetap utuh di dalam IndexedDB peramban. Muat ulang ruangan ini atau kembali ke editor Notes."
              : "Your local vault remains safely intact inside browser IndexedDB. Retry rendering this room or return directly to Notes."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>{isId ? "Coba Lagi" : "Try Again"}</span>
          </button>

          <Link
            href="/notes"
            className="h-10 px-5 border border-[var(--border)] hover:border-[var(--text-primary)] text-sm font-medium text-[var(--text-primary)] transition-colors inline-flex items-center gap-2"
          >
            <span>{isId ? "Buka Notes" : "Open Notes"}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
