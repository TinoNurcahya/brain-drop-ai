"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowUpRight, ArrowRight } from "lucide-react";
import { useNotesStore, NoteStoreItem } from "@/stores/notes-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";
import { KnowledgeGraphCanvas } from "@/components/graph/KnowledgeGraphCanvas";

export default function GraphPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const tg = getWorkspaceCopy(locale).graph;
  const { notes, isDemoMode, setActiveNoteId, resetToSeeds } = useNotesStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showAiLinks, setShowAiLinks] = useState(true);
  const [selectedNote, setSelectedNote] = useState<NoteStoreItem | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      for (const tag of note.tags || []) {
        set.add(tag);
      }
    }
    return Array.from(set).sort();
  }, [notes]);

  const edgeCount = useMemo(() => {
    let count = 0;
    for (let i = 0; i < notes.length; i++) {
      for (let j = i + 1; j < notes.length; j++) {
        const shared = (notes[i].tags || []).some((t) =>
          (notes[j].tags || []).includes(t)
        );
        const linked =
          notes[i].linkedNoteIds?.includes(notes[j].id) ||
          notes[j].linkedNoteIds?.includes(notes[i].id);
        if (shared || linked) count++;
      }
    }
    return count;
  }, [notes]);

  const selectedNeighbors = useMemo(() => {
    if (!selectedNote) return [];
    return notes.filter((n) => {
      if (n.id === selectedNote.id) return false;
      const sharedTag = (n.tags || []).some((t) =>
        (selectedNote.tags || []).includes(t)
      );
      const isLinked =
        selectedNote.linkedNoteIds?.includes(n.id) ||
        n.linkedNoteIds?.includes(selectedNote.id);
      return sharedTag || isLinked;
    });
  }, [selectedNote, notes]);

  const handleOpenInEditor = (noteId: string) => {
    setActiveNoteId(noteId);
    router.push("/notes");
  };

  return (
    <div
      className={`-mt-4 sm:-mt-8 ${
        isDemoMode ? "h-[calc(100vh-6.25rem)]" : "h-[calc(100vh-4rem)]"
      } flex flex-col overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]`}
    >
      {/* Hairline Top Toolbar */}
      <header className="px-5 sm:px-8 py-3 border-b border-[var(--border)] bg-[var(--bg-primary)] flex flex-wrap items-center justify-between gap-4 shrink-0 z-10">
        <div className="flex items-baseline gap-4 flex-wrap">
          <h1 className="font-serif text-xl sm:text-2xl font-normal tracking-tight text-[var(--text-primary)]">
            {tg.heading}
          </h1>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {tg.stats(notes.length, edgeCount, allTags.length)}
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          {/* Node Filter Input */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="wf-graph-node-filter"
              name="graphNodeFilter"
              type="text"
              aria-label={tg.filterPlaceholder}
              placeholder={tg.filterPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-8 pr-7 bg-[var(--bg-secondary)]/55 border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] w-44 sm:w-52 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Topic Filter Select */}
          {allTags.length > 0 && (
            <select
              id="wf-graph-topic-filter"
              name="graphTopicFilter"
              aria-label="Filter graph by topic"
              value={selectedTag || ""}
              onChange={(e) => setSelectedTag(e.target.value || null)}
              className="h-9 px-3 bg-[var(--bg-secondary)]/55 border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-highlight)] cursor-pointer"
            >
              <option value="">{tg.allTopics(allTags.length)}</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}

          {/* AI Links Toggle */}
          <button
            type="button"
            onClick={() => setShowAiLinks((v) => !v)}
            aria-pressed={showAiLinks}
            className={`h-9 px-3 border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              showAiLinks
                ? "border-[var(--text-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                : "border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)]"
            }`}
            title="Toggle AI conceptual cross-links"
          >
            <span
              className={`w-1.5 h-1.5 ${
                showAiLinks ? "bg-[var(--accent-lime)]" : "bg-[var(--border-hover)]"
              }`}
              aria-hidden="true"
            />
            <span>{tg.aiLinks}</span>
          </button>
        </div>
      </header>

      {/* Main Constellation Canvas + Sharp Right Inspector Drawer */}
      <div
        data-tour="graph-constellation-stage"
        className="flex-1 relative overflow-hidden"
      >
        {notes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
            <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">
              {tg.emptyTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm">
              {tg.emptySub}
            </p>
            <button
              type="button"
              onClick={resetToSeeds}
              className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors cursor-pointer"
            >
              {tg.restoreSample}
            </button>
          </div>
        ) : (
          <KnowledgeGraphCanvas
            notes={notes}
            selectedTag={selectedTag}
            searchQuery={searchQuery}
            selectedNodeId={selectedNote?.id ?? null}
            onSelectNode={(note) => setSelectedNote(note)}
            showAiLinks={showAiLinks}
          />
        )}

        {/* Sharp 0px Editorial Node Inspector Drawer */}
        {selectedNote && (
          <aside
            aria-label="Selected node details"
            className="absolute top-0 right-0 bottom-0 w-full sm:w-96 border-l border-[var(--border)] bg-[var(--bg-primary)]/96 backdrop-blur-md flex flex-col z-20"
          >
            <div className="px-6 py-4 border-b border-[var(--border)] flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {selectedNote.isClip ? "Web Clip" : "Manuscript Note"} ·{" "}
                  {selectedNote.aiMode === "cloud" ? "Flash" : "Nano Local"}
                </span>
                <h2 className="font-serif text-xl font-normal leading-snug text-[var(--text-primary)]">
                  {selectedNote.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                aria-label="Close node inspector"
                className="p-1.5 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 pb-20">
              {/* Summary */}
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-[var(--text-primary)]">
                  Summary
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {selectedNote.summary ||
                    selectedNote.plainText ||
                    "No summary recorded yet."}
                </p>
              </div>

              {/* Clickable Cluster Tags */}
              {selectedNote.tags && selectedNote.tags.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    Topics
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedNote.tags.map((t) => {
                      const active = selectedTag === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTag(active ? null : t)}
                          className={`px-2.5 py-1 border text-xs font-mono transition-colors cursor-pointer ${
                            active
                              ? "border-[var(--text-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                              : "border-[var(--border)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
                          }`}
                          title={active ? "Clear topic filter" : `Filter graph by #${t}`}
                        >
                          #{t}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Connected 1-Hop Neighbors */}
              <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    Connected Notes
                  </h3>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {selectedNeighbors.length}
                  </span>
                </div>

                {selectedNeighbors.length > 0 ? (
                  <div className="border-t border-b border-[var(--border)] divide-y divide-[var(--border)]/60">
                    {selectedNeighbors.map((neighbor) => (
                      <button
                        key={neighbor.id}
                        type="button"
                        onClick={() => setSelectedNote(neighbor)}
                        className="w-full text-left py-2.5 px-1 hover:bg-[var(--bg-secondary)]/60 transition-colors flex items-center justify-between gap-2 cursor-pointer group"
                      >
                        <span className="font-serif text-sm text-[var(--text-primary)] line-clamp-1 group-hover:underline underline-offset-4">
                          {neighbor.title}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    No other vault notes share tags or explicit links with this node yet.
                  </p>
                )}
              </div>
            </div>

            {/* Footer CTA */}
            <div className="p-4 border-t border-[var(--border)] bg-[var(--bg-primary)]">
              <button
                type="button"
                onClick={() => handleOpenInEditor(selectedNote.id)}
                className="w-full h-10 px-4 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open in Notes</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
