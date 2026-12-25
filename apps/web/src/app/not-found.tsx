import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[72vh] flex flex-col items-center justify-center text-center px-6 py-16">
      <div className="max-w-md space-y-6">
        <div className="font-serif text-7xl sm:text-8xl font-normal tracking-tight leading-none text-[var(--text-primary)]">
          404
        </div>

        <div className="space-y-2.5">
          <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[var(--text-primary)]">
            This page is not in your vault.
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            The route you requested does not exist or has been moved. Return to your local workspace or the home monograph.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/notes"
            className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2"
          >
            <span>Open Notes</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>

          <Link
            href="/"
            className="h-10 px-5 border border-[var(--border)] hover:border-[var(--text-primary)] text-sm font-medium text-[var(--text-primary)] transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
