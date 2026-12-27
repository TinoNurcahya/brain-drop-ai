"use client";

import { useState } from "react";
import { X, Copy, Check, ArrowRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { NoteStoreItem, useNotesStore } from "@/stores/notes-store";
import { useTelemetryStore } from "@/stores/telemetry-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";
import { NaturalTypewriter } from "@/components/ui/NaturalTypewriter";

interface SynthesisStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedNotes: NoteStoreItem[];
}

const MODES = [
  {
    id: "comprehensive" as const,
    label: "Comprehensive Brief",
    desc: "Executive synthesis connecting core arguments across selected notes.",
  },
  {
    id: "comparative" as const,
    label: "Comparative Analysis",
    desc: "Contrasts perspectives, trade-offs, and tensions between sources.",
  },
  {
    id: "actionable" as const,
    label: "Actionable Roadmap",
    desc: "Distills concrete next steps and a prioritized execution checklist.",
  },
];

export function SynthesisStudioModal({
  isOpen,
  onClose,
  selectedNotes,
}: SynthesisStudioModalProps) {
  const { locale } = useLocale();
  const ts = getWorkspaceCopy(locale).notes.synthesis;
  const localizedModes = [
    { id: "comprehensive" as const, ...ts.modes.comprehensive },
    { id: "comparative" as const, ...ts.modes.comparative },
    { id: "actionable" as const, ...ts.modes.actionable },
  ];
  const [synthesisMode, setSynthesisMode] = useState<
    "comprehensive" | "comparative" | "actionable"
  >("comprehensive");
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisResult, setSynthesisResult] = useState<{
    title: string;
    markdown: string;
    abstract: string;
    keyInsights: string[];
    source: string;
    latencyMs: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const createNote = useNotesStore((state) => state.createNote);
  const setActiveNoteId = useNotesStore((state) => state.setActiveNoteId);
  const logOperation = useTelemetryStore((state) => state.logOperation);

  if (!isOpen) return null;

  const handleGenerateSynthesis = async () => {
    setIsSynthesizing(true);
    setSynthesisResult(null);

    try {
      const res = await fetch("/api/ai/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes: selectedNotes.map((n) => ({
            id: n.id,
            title: n.title,
            content: n.content || n.plainText,
            sourceUrl: n.sourceUrl,
            tags: n.tags,
          })),
          synthesisMode,
        }),
      });

      if (!res.ok) {
        throw new Error("Could not compile multi-note synthesis.");
      }

      const data = await res.json();
      setSynthesisResult({
        title: data.title,
        markdown: data.markdown,
        abstract: data.abstract,
        keyInsights: data.keyInsights || [],
        source: data.source,
        latencyMs: data.latencyMs,
      });

      const totalBytes = selectedNotes.reduce(
        (acc, n) => acc + ((n.content?.length || n.plainText?.length || 64) * 2),
        0
      );
      logOperation({
        operation: "synthesize",
        tier: "cloud",
        model: "gemini-3.8-flash",
        noteTitle: data.title || `Multi-Note Synthesis (${selectedNotes.length})`,
        latencyMs: data.latencyMs || 420,
        inputBytes: totalBytes,
        piiRedacted: true,
      });

      toast.success("Research brief generated", {
        description: `Synthesized ${selectedNotes.length} notes via ${data.source} (${data.latencyMs}ms).`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Synthesis failed.";
      toast.error(msg);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleSaveToVault = () => {
    if (!synthesisResult) return;

    const sourceTags = Array.from(
      new Set(selectedNotes.flatMap((n) => n.tags))
    ).slice(0, 4);

    const newNote = createNote({
      title: synthesisResult.title,
      content: synthesisResult.markdown,
      plainText: synthesisResult.abstract,
      tags: ["synthesis", "research-brief", ...sourceTags],
      isClip: false,
      linkedNoteIds: selectedNotes.map((n) => n.id),
      summary: synthesisResult.abstract,
      aiProcessed: true,
      aiMode: "cloud",
      aiLatencyMs: synthesisResult.latencyMs,
    });

    setActiveNoteId(newNote.id);
    toast.success("Brief saved to vault", {
      description: `Linked to ${selectedNotes.length} source notes in Knowledge Graph.`,
    });
    onClose();
  };

  const handleCopyMarkdown = async () => {
    if (!synthesisResult) return;
    await navigator.clipboard.writeText(synthesisResult.markdown);
    setCopied(true);
    toast.info("Markdown copied");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Multi-Note Synthesis Studio"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[var(--overlay)] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[88vh] flex flex-col bg-[var(--bg-primary)] border border-[var(--border)] shadow-[var(--preview-shadow)] overflow-hidden text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">
              {ts.heading}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              {ts.sub(selectedNotes.length)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close synthesis modal"
            className="p-1.5 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Selected Source Notes */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              {ts.selectedSources(selectedNotes.length)}
            </h3>
            <div className="flex flex-wrap gap-2">
              {selectedNotes.map((note, idx) => (
                <span
                  key={note.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-secondary)] border border-[var(--border)] text-xs text-[var(--text-primary)] max-w-[280px]"
                >
                  <span className="font-mono text-[var(--text-muted)]">
                    0{idx + 1}
                  </span>
                  <span className="truncate">{note.title || "Untitled Note"}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Synthesis Perspective */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              {ts.perspective}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
              {localizedModes.map((m) => {
                const active = synthesisMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSynthesisMode(m.id)}
                    className={`p-4 text-left transition-colors cursor-pointer relative ${
                      active
                        ? "bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                        : "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/50"
                    }`}
                  >
                    {active && (
                      <span
                        className="absolute inset-x-0 top-0 h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="font-serif text-base font-medium text-[var(--text-primary)] mb-1">
                      {m.label}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {m.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generate Action */}
          {!synthesisResult && (
            <div className="pt-2 flex justify-start">
              <button
                type="button"
                onClick={handleGenerateSynthesis}
                disabled={isSynthesizing}
                className="h-10 px-6 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
              >
                <span>
                  {isSynthesizing
                    ? ts.running
                    : ts.runCta(selectedNotes.length)}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Output Preview */}
          {synthesisResult && (
            <div className="space-y-4 pt-5 border-t border-[var(--border)]">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-mono text-[var(--text-secondary)]">
                  {synthesisResult.source} · {synthesisResult.latencyMs}ms
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="h-8 px-3 border border-[var(--border)] hover:border-[var(--border-hover)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copied ? ts.copied : ts.copyMd}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateSynthesis}
                    disabled={isSynthesizing}
                    className="h-8 px-3 border border-[var(--border)] hover:border-[var(--border-hover)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isSynthesizing ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    <span>{ts.regenerate}</span>
                  </button>
                </div>
              </div>

              {synthesisResult.keyInsights.length > 0 && (
                <div className="p-4 bg-[var(--bg-secondary)] border-l-2 border-l-[var(--accent-lime)] space-y-2">
                  <h4 className="text-sm font-medium text-[var(--text-primary)]">
                    {ts.keyTakeaways}
                  </h4>
                  <ul className="text-sm space-y-1.5 text-[var(--text-secondary)] pl-4 list-disc">
                    {synthesisResult.keyInsights.map((insight, i) => (
                      <li key={i} className="leading-relaxed">
                        {insight}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-5 bg-[var(--bg-secondary)]/60 border border-[var(--border)] max-h-[340px] overflow-y-auto font-mono text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                <NaturalTypewriter
                  text={synthesisResult.markdown}
                  speedMultiplier={2.2}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border)] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 border border-[var(--border)] hover:border-[var(--border-hover)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {ts.cancel}
          </button>

          {synthesisResult && (
            <button
              type="button"
              onClick={handleSaveToVault}
              className="h-9 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>{ts.saveNew}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
