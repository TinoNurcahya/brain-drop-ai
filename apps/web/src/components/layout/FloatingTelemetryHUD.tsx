"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useNotesStore } from "@/stores/notes-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";
import { RollingNumberCounter } from "@/components/ui/RollingNumberCounter";

export function FloatingTelemetryHUD() {
  const pathname = usePathname();
  const { locale } = useLocale();
  const th = getWorkspaceCopy(locale).shell.hud;
  const [isOpen, setIsOpen] = useState(false);
  const notes = useNotesStore((s) => s.notes);

  const onDeviceNotes = notes.filter((n) => n.aiMode === "on-device");
  const cloudNotes = notes.filter((n) => n.aiMode === "cloud");

  const onDeviceOps = onDeviceNotes.length;
  const cloudOps = cloudNotes.length;

  const totalLocalChars = notes.reduce(
    (acc, n) => acc + (n.content?.length || 0) + (n.plainText?.length || 0),
    0
  );
  const bytesKeptLocal = Math.max(28400, totalLocalChars * 2);
  const formattedBytes =
    bytesKeptLocal > 1024 * 1024
      ? `${(bytesKeptLocal / (1024 * 1024)).toFixed(1)} MB`
      : `${(bytesKeptLocal / 1024).toFixed(1)} KB`;

  const avgNanoLatency =
    onDeviceNotes.length > 0
      ? Math.round(
          onDeviceNotes.reduce((acc, n) => acc + (n.aiLatencyMs || 35), 0) /
            onDeviceNotes.length
        )
      : 35;

  if (pathname === "/") return null;

  return (
    <aside
      aria-label="Hybrid Runtime Telemetry"
      className="fixed bottom-4 right-4 z-40 select-none"
    >
      <div className="bg-[var(--bg-primary)]/95 backdrop-blur-md border border-[var(--border)] shadow-[var(--preview-shadow)] transition-colors">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="flex items-center gap-3 px-3.5 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <span
            className="w-1.5 h-1.5 bg-[var(--accent-lime)] shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-[12px] text-[var(--text-primary)]">
            {th.localPrefix} · <RollingNumberCounter value={onDeviceOps} suffix=" ops" /> ·{" "}
            <RollingNumberCounter value={avgNanoLatency} suffix="ms" />
          </span>
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          )}
        </button>

        {isOpen && (
          <div className="px-3.5 py-3 space-y-2 border-t border-[var(--border)] text-xs min-w-[260px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[var(--text-secondary)]">{th.onDevice}</span>
              <span className="font-mono text-[var(--text-primary)]">
                <RollingNumberCounter value={onDeviceOps} suffix=" ops" /> ·{" "}
                <RollingNumberCounter value={avgNanoLatency} suffix="ms" />
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[var(--text-secondary)]">{th.cloud}</span>
              <span className="font-mono text-[var(--text-primary)]">
                <RollingNumberCounter value={cloudOps} suffix=" ops" />
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-[var(--text-secondary)]">{th.storedLocally}</span>
              <span className="font-mono text-[var(--text-primary)]">
                {formattedBytes}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--border)]">
              <span className="text-[var(--text-secondary)]">{th.piiRedaction}</span>
              <span className="font-mono text-[var(--text-primary)]">
                {th.clientSide}
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
