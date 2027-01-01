"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";

export default function PrivacyPolicyPage() {
  const { locale } = useLocale();
  const tp = getWorkspaceCopy(locale).privacy;

  return (
    <article className="w-full max-w-[980px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-12 pb-24 text-[var(--text-primary)]">
      {/* Header Band */}
      <header className="pb-8 border-b border-[var(--border)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{tp.backDashboard}</span>
          </Link>

          <span className="font-mono text-xs text-[var(--text-muted)]">
            {tp.updatedMeta}
          </span>
        </div>

        <div className="space-y-3 max-w-2xl">
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight leading-[1.08] text-[var(--text-primary)]">
            {tp.heading}
          </h1>
          <p className="text-base sm:text-[17px] text-[var(--text-secondary)] leading-relaxed">
            {tp.sub}
          </p>
        </div>
      </header>

      {/* Numbered Editorial Clauses */}
      <div className="divide-y divide-[var(--border)]">
        {tp.sections.map((section) => (
          <section
            key={section.num}
            aria-labelledby={`privacy-section-${section.num}`}
            className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8"
          >
            <div className="md:col-span-4 space-y-1.5">
              <span className="font-mono text-xs text-[var(--text-muted)] block">
                {section.num}
              </span>
              <h2
                id={`privacy-section-${section.num}`}
                className="font-serif text-2xl font-normal leading-snug text-[var(--text-primary)]"
              >
                {section.title}
              </h2>
            </div>

            <div className="md:col-span-8 space-y-4">
              {section.paragraphs.map((paragraph, pIdx) => (
                <p
                  key={pIdx}
                  className="text-base sm:text-[17px] text-[var(--text-secondary)] leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}

              {section.num === "03" && (
                <div className="mt-4 border border-[var(--border)] divide-y divide-[var(--border)]">
                  <div className="grid grid-cols-12 bg-[var(--bg-secondary)]/65 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]">
                    <div className="col-span-4 sm:col-span-3">
                      {tp.permTableHeaders.permission}
                    </div>
                    <div className="col-span-8 sm:col-span-9">
                      {tp.permTableHeaders.purpose}
                    </div>
                  </div>

                  {tp.permissions.map((perm) => (
                    <div
                      key={perm.code}
                      className="grid grid-cols-12 px-4 py-3 gap-3 items-baseline text-sm"
                    >
                      <div className="col-span-12 sm:col-span-3 font-mono text-xs text-[var(--text-primary)]">
                        {perm.code}
                      </div>
                      <div className="col-span-12 sm:col-span-9 text-sm text-[var(--text-secondary)] leading-relaxed">
                        {perm.desc}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Footer Band */}
      <footer className="pt-8 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <a
          href="https://github.com/TinoNurcahya/brain-drop-ai"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 transition-colors"
        >
          {tp.contactLine}
        </a>

        <Link
          href="/notes"
          className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <span>{tp.openNotes}</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </footer>
    </article>
  );
}
