"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  Search,
  Plus,
  Trash2,
  X,
  PanelRightClose,
  PanelRightOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Check,
  RotateCcw,
  Layers,
  CheckSquare,
  Square,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { useNotesStore, NoteStoreItem } from "@/stores/notes-store";
import { useTourStore } from "@/stores/tour-store";
import {
  rankNotesSemantically,
  SemanticMatch,
} from "@/lib/semantic-search";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import { AIInspector } from "@/components/editor/AIInspector";
import { SynthesisStudioModal } from "@/components/editor/SynthesisStudioModal";

export default function NotesPage() {
  const {
    notes,
    activeNoteId,
    searchQuery,
    selectedTag,
    syncStatus,
    isDemoMode,
    setActiveNoteId,
    setSearchQuery,
    setSelectedTag,
    createNote,
    updateNote,
    deleteNote,
    resetToSeeds,
  } = useNotesStore();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(true);
  const isTourOpen = useTourStore((s) => s.isOpen);
  const tourStepIndex = useTourStore((s) => s.stepIndex);

  // Ensure desktop panels targeted by the Demo Guided Tour stay open during steps 01–04
  useEffect(() => {
    if (!isTourOpen || typeof window === "undefined" || window.innerWidth < 768) {
      return;
    }
    if (tourStepIndex === 0 || tourStepIndex === 3) {
      setIsSidebarOpen(true);
    }
    if (tourStepIndex === 2) {
      setIsAiPanelOpen(true);
    }
  }, [isTourOpen, tourStepIndex]);

  // Collapse vault sidebar automatically on narrow mobile viewports (mount + resize)
  useEffect(() => {
    const syncViewport = () => {
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    };
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Multi-Select & Synthesis Studio State
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [isSynthesisModalOpen, setIsSynthesisModalOpen] = useState(false);

  // Debounced On-Device Semantic Search State (~350ms)
  const [semanticMap, setSemanticMap] = useState<Record<string, SemanticMatch>>(
    {}
  );

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSemanticMap({});
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      const ranked = await rankNotesSemantically(trimmed, notes, {
        logTelemetry: true,
      });
      if (cancelled) return;
      const nextMap: Record<string, SemanticMatch> = {};
      for (const match of ranked) {
        nextMap[match.noteId] = match;
      }
      setSemanticMap(nextMap);
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, notes]);

  const activeNote = notes.find((n) => n.id === activeNoteId) || notes[0] || null;

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const tagFiltered = notes.filter(
      (n) => selectedTag === null || n.tags.includes(selectedTag)
    );

    if (!q) return tagFiltered;

    const exactList: NoteStoreItem[] = [];
    const exactIds = new Set<string>();

    for (const n of tagFiltered) {
      const isLexical =
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q));
      if (isLexical) {
        exactList.push(n);
        exactIds.add(n.id);
      }
    }

    const semanticExtras = tagFiltered
      .filter(
        (n) =>
          !exactIds.has(n.id) &&
          semanticMap[n.id]?.matchKind === "semantic"
      )
      .sort(
        (a, b) =>
          (semanticMap[b.id]?.score ?? 0) - (semanticMap[a.id]?.score ?? 0)
      );

    return [...exactList, ...semanticExtras];
  }, [notes, searchQuery, selectedTag, semanticMap]);

  const toggleSelectNote = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedNotesList = notes.filter((n) => selectedNoteIds.includes(n.id));

  // Trigger AI Analysis (Hybrid: On-Device Nano -> API Route Cloud/Heuristic)
  const triggerAiAnalysis = useCallback(
    async (noteToAnalyze: NoteStoreItem) => {
      if (!noteToAnalyze.content || noteToAnalyze.content.trim().length < 20) {
        return;
      }

      setIsAnalyzing(true);
      const startMs = performance.now();

      try {
        const winAi = typeof window !== "undefined" ? (window as any).ai : null;

        if (winAi?.languageModel) {
          try {
            const session = await winAi.languageModel.create();
            const prompt = `Analyze this note and provide:
1. A 1-2 sentence executive summary.
2. 3-5 lowercase tags separated by commas.

Content:
${noteToAnalyze.content.slice(0, 1500)}`;

            const response = await session.prompt(prompt);
            session.destroy();

            const latencyMs = Math.round(performance.now() - startMs);
            const lines = response
              .split("\n")
              .filter((l: string) => l.trim().length > 0);
            const summary = lines[0] || "Summary generated locally on-device.";
            const tagMatches = response.match(/#[a-z0-9_-]+|[a-z0-9_-]{3,}/gi) || [];
            const newTags = Array.from(
              new Set([
                ...noteToAnalyze.tags,
                ...tagMatches.slice(0, 4).map((t: string) => t.replace(/^#/, "").toLowerCase()),
              ])
            );

            updateNote(noteToAnalyze.id, {
              summary,
              tags: newTags,
              aiProcessed: true,
              aiMode: "on-device",
              aiLatencyMs: latencyMs,
            });

            toast.success("Summary & tags updated locally (Gemini Nano)");
            setIsAnalyzing(false);
            return;
          } catch {
            // Fall through to hybrid route
          }
        }

        const res = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: noteToAnalyze.title,
            content: noteToAnalyze.content,
            existingTags: noteToAnalyze.tags,
          }),
        });

        if (!res.ok) throw new Error("Failed to analyze note");

        const data = await res.json();

        updateNote(noteToAnalyze.id, {
          summary: data.summary,
          tags: data.tags,
          aiProcessed: true,
          aiMode: data.mode === "cloud" ? "cloud" : "simulated",
          aiLatencyMs: data.latencyMs,
        });

        toast.success(
          data.mode === "cloud"
            ? "Insights updated (Gemini 3.8 Flash)"
            : "Insights updated (Local Heuristic)"
        );
      } catch (err) {
        console.error("AI Analysis error:", err);
        toast.error("Analysis could not be completed.");
      } finally {
        setIsAnalyzing(false);
      }
    },
    [updateNote]
  );

  const handleEditorChange = (newMarkdown: string, plainText: string) => {
    if (!activeNote) return;

    updateNote(activeNote.id, {
      content: newMarkdown,
      plainText,
    });

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const currentNote = useNotesStore
        .getState()
        .notes.find((n) => n.id === activeNote.id);
      if (currentNote && currentNote.content.length > 30) {
        triggerAiAnalysis(currentNote);
      }
    }, 3000);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeNote) return;
    updateNote(activeNote.id, { title: e.target.value });
  };

  const handleNewNote = useCallback(() => {
    const created = createNote({
      title: "Untitled Note",
      content: "",
      plainText: "",
      tags: [],
    });
    setActiveNoteId(created.id);
    toast.success("Created new note");
  }, [createNote, setActiveNoteId]);

  // Shortcut: Cmd/Ctrl+N for New Note (Cmd/Ctrl+K stays cleanly owned by Command Palette)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewNote();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleNewNote]);

  const handleDeleteNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNote(id);
    setSelectedNoteIds((prev) => prev.filter((item) => item !== id));
    toast.info("Note deleted");
  };

  const wordCount = activeNote?.plainText
    ? activeNote.plainText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div
      className={`-mt-4 sm:-mt-8 flex ${
        isDemoMode ? "h-[calc(100vh-6.25rem)]" : "h-[calc(100vh-4rem)]"
      } overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)] relative`}
    >
      {/* Mobile Drawer Backdrop */}
      {isSidebarOpen && (
        <div
          className={`fixed inset-0 ${
            isDemoMode ? "top-[6.25rem]" : "top-16"
          } z-20 bg-[var(--overlay)] md:hidden`}
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* LEFT PANEL: Editorial Vault Index (Overlay drawer on < md, docked column on md+) */}
      {isSidebarOpen && (
        <aside
          className={`fixed md:relative inset-y-0 left-0 ${
            isDemoMode ? "top-[6.25rem]" : "top-16"
          } md:top-0 z-30 w-72 lg:w-80 border-r border-[var(--border)] bg-[var(--bg-primary)] md:bg-[var(--bg-secondary)]/45 flex flex-col shrink-0 shadow-[var(--preview-shadow)] md:shadow-none`}
        >
          {/* Search & Primary Actions */}
          <div className="p-4 border-b border-[var(--border)] space-y-3">
            <div className="relative" data-tour="notes-semantic-search">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search concepts, notes, or #tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-[var(--bg-primary)] border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {selectedTag && (
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-[var(--bg-primary)] border border-[var(--border)] text-xs text-[var(--text-primary)]">
                <span className="font-mono">#{selectedTag}</span>
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Remove tag filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNewNote}
                className="flex-1 h-9 px-3 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>New Note</span>
              </button>

              <button
                type="button"
                data-tour="notes-synthesize-btn"
                onClick={() => {
                  setIsSelectMode((v) => !v);
                  if (isSelectMode) setSelectedNoteIds([]);
                }}
                className={`h-9 px-2.5 border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isSelectMode
                    ? "bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[#12110e]"
                    : "bg-transparent border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
                }`}
                title={
                  isSelectMode
                    ? "Exit multi-select"
                    : "Select multiple notes to synthesize"
                }
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">
                  {isSelectMode ? "Cancel" : "Synthesize"}
                </span>
              </button>
            </div>
          </div>

          {/* Note List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]/60 pb-20">
            {filteredNotes.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-[var(--text-muted)]">
                  No notes match your filter.
                </p>
                <button
                  type="button"
                  onClick={resetToSeeds}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)] underline underline-offset-4 hover:opacity-75 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Restore sample vault</span>
                </button>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = activeNote?.id === note.id;
                const isChecked = selectedNoteIds.includes(note.id);

                return (
                  <div
                    key={note.id}
                    onClick={() => {
                      if (isSelectMode) {
                        toggleSelectNote(note.id);
                      } else {
                        setActiveNoteId(note.id);
                        if (typeof window !== "undefined" && window.innerWidth < 768) {
                          setIsSidebarOpen(false);
                        }
                      }
                    }}
                    className={`px-4 py-3.5 cursor-pointer transition-colors group relative border-l-2 ${
                      isSelectMode && isChecked
                        ? "bg-[var(--bg-tertiary)] border-l-[var(--accent-lime)]"
                        : isSelected && !isSelectMode
                          ? "bg-[var(--bg-primary)] border-l-[var(--text-primary)] dark:border-l-[var(--accent-lime)]"
                          : "border-l-transparent hover:bg-[var(--bg-primary)]/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-start gap-2 flex-1 min-w-0">
                        {isSelectMode && (
                          <button
                            type="button"
                            onClick={(e) => toggleSelectNote(note.id, e)}
                            className="mt-0.5 text-[var(--text-primary)] shrink-0 cursor-pointer"
                            aria-label={isChecked ? "Deselect note" : "Select note"}
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-[var(--text-muted)]" />
                            )}
                          </button>
                        )}
                        <h3 className="font-serif text-[15px] font-medium leading-snug text-[var(--text-primary)] line-clamp-1 flex-1">
                          {note.title || "Untitled Note"}
                        </h3>
                      </div>

                      {!isSelectMode && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteNote(note.id, e)}
                          className="opacity-0 group-hover:opacity-100 hover:text-[var(--accent-rose)] text-[var(--text-muted)] p-0.5 transition-opacity cursor-pointer"
                          title="Delete Note"
                          aria-label="Delete Note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p className="text-[13px] text-[var(--text-secondary)] line-clamp-2 mb-2 leading-relaxed">
                      {note.summary || note.plainText || "Empty note..."}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                      <span className="truncate">
                        {note.tags.length > 0
                          ? note.tags
                              .slice(0, 2)
                              .map((t) => `#${t}`)
                              .join("  ")
                          : note.isClip
                            ? "Web clip"
                            : "Draft"}
                      </span>

                      <div className="flex items-center gap-2 shrink-0">
                        {searchQuery.trim().length >= 2 &&
                          semanticMap[note.id]?.matchKind === "semantic" && (
                            <span className="text-[var(--text-primary)]">
                              {Math.round(semanticMap[note.id].score * 100)}% match
                            </span>
                          )}
                        {note.aiProcessed && (
                          <span>
                            {note.aiMode === "cloud" ? "Flash" : "Nano"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Multi-Select Synthesis Footer Bar */}
          {isSelectMode && (
            <div className="absolute bottom-0 inset-x-0 px-4 py-3 border-t border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-between gap-2 z-20">
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                {selectedNoteIds.length} selected
              </span>

              <button
                type="button"
                onClick={() => setIsSynthesisModalOpen(true)}
                disabled={selectedNoteIds.length < 2}
                className="h-8 px-3.5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Synthesize ({selectedNoteIds.length})</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </aside>
      )}

      {/* CENTER PANEL: Editorial Manuscript Canvas */}
      {activeNote ? (
        <section
          data-tour="notes-editor-canvas"
          className="flex-1 flex flex-col h-full min-w-0 overflow-hidden bg-[var(--bg-primary)]"
        >
          {/* Document Header Bar */}
          <div className="px-5 sm:px-8 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setIsSidebarOpen((v) => !v)}
                className="p-1.5 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors cursor-pointer shrink-0"
                title={isSidebarOpen ? "Hide note list" : "Show note list"}
                aria-label={isSidebarOpen ? "Hide note list" : "Show note list"}
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>

              <input
                type="text"
                value={activeNote.title}
                onChange={handleTitleChange}
                placeholder="Untitled manuscript..."
                className="flex-1 min-w-0 text-xl md:text-2xl font-serif font-medium tracking-tight bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden sm:flex items-center gap-3 text-xs font-mono text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  {syncStatus === "saving" ? (
                    "Saving..."
                  ) : (
                    <>
                      <Check className="w-3 h-3 text-[var(--text-primary)]" aria-hidden="true" />
                      Local
                    </>
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span>{wordCount} words</span>
              </div>

              <button
                type="button"
                onClick={() => setIsAiPanelOpen((v) => !v)}
                className={`h-8 px-2.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isAiPanelOpen
                    ? "border-[var(--text-primary)] text-[var(--text-primary)] bg-[var(--bg-secondary)]"
                    : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
                }`}
                title={isAiPanelOpen ? "Hide Inspector" : "Show Inspector"}
              >
                <span className="hidden md:inline">Inspector</span>
                {isAiPanelOpen ? (
                  <PanelRightClose className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <PanelRightOpen className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <TiptapEditor
            content={activeNote.content}
            onChange={handleEditorChange}
            placeholder="Write in plain prose or markdown. Local AI extracts summaries and tags automatically..."
          />
        </section>
      ) : (
        <section className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl text-[var(--text-primary)]">
            No note selected
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-sm">
            Choose an existing manuscript from your vault or start a fresh page.
          </p>
          <button
            type="button"
            onClick={handleNewNote}
            className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium cursor-pointer transition-colors"
          >
            New Note
          </button>
        </section>
      )}

      {/* RIGHT PANEL: Editorial AI Inspector */}
      {activeNote && isAiPanelOpen && (
        <AIInspector
          note={activeNote}
          onAnalyze={() => triggerAiAnalysis(activeNote)}
          isAnalyzing={isAnalyzing}
        />
      )}

      {/* MULTI-NOTE SYNTHESIS STUDIO MODAL */}
      <SynthesisStudioModal
        isOpen={isSynthesisModalOpen}
        onClose={() => {
          setIsSynthesisModalOpen(false);
          setIsSelectMode(false);
          setSelectedNoteIds([]);
        }}
        selectedNotes={selectedNotesList}
      />
    </div>
  );
}
