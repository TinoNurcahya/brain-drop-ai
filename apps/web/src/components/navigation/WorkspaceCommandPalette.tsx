"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Plus,
  SunMoon,
  Languages,
  X,
  CornerDownLeft,
} from "lucide-react";
import { useNotesStore } from "@/stores/notes-store";
import { useFlashcardStore } from "@/stores/flashcards-store";
import { useTourStore } from "@/stores/tour-store";
import {
  rankNotesSemantically,
  SemanticMatch,
} from "@/lib/semantic-search";
import { useTheme } from "@/components/layout/ThemeProvider";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";

interface ActionItem {
  id: string;
  category: "Rooms" | "Actions" | "Notes";
  title: string;
  subtitle?: string;
  meta?: string;
  onSelect: () => void;
}

export function WorkspaceCommandPalette() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleTheme } = useTheme();
  const { locale, toggleLocale } = useLocale();
  const copy = getWorkspaceCopy(locale).shell;
  const tp = copy.palette;
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [semanticMatches, setSemanticMatches] = useState<SemanticMatch[]>([]);

  const notes = useNotesStore((s) => s.notes);
  const trashedNotesCount = useNotesStore((s) => s.trashedNotes.length);
  const isDemoMode = useNotesStore((s) => s.isDemoMode);
  const setActiveNoteId = useNotesStore((s) => s.setActiveNoteId);
  const createNote = useNotesStore((s) => s.createNote);
  const exitNotesDemo = useNotesStore((s) => s.exitDemoSandbox);
  const trashedCardsCount = useFlashcardStore((s) => s.trashedCards.length);
  const exitCardsDemo = useFlashcardStore((s) => s.exitDemoSandbox);
  const startTour = useTourStore((s) => s.startTour);
  const closeTour = useTourStore((s) => s.closeTour);
  const resetTourSession = useTourStore((s) => s.resetTourSession);

  const inputRef = useRef<HTMLInputElement>(null);

  // Strictly disabled on landing page ("/")
  const isWorkspace = pathname !== "/";

  useEffect(() => {
    if (!isWorkspace) {
      setIsOpen(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleCustomOpen = () => {
      setIsOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("open-command-palette", handleCustomOpen);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("open-command-palette", handleCustomOpen);
    };
  }, [isWorkspace]);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSemanticMatches([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSemanticMatches([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      const ranked = await rankNotesSemantically(trimmed, notes, {
        logTelemetry: true,
      });
      if (!cancelled) {
        setSemanticMatches(ranked);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, query, notes]);

  const items: ActionItem[] = useMemo(() => {
    const list: ActionItem[] = [];

    const routes = [
      { id: "nav-capture", title: "Capture", path: "/capture", meta: "01" },
      { id: "nav-notes", title: "Notes", path: "/notes", meta: "02" },
      { id: "nav-graph", title: "Knowledge Graph", path: "/graph", meta: "03" },
      { id: "nav-flashcards", title: "Flashcards", path: "/flashcards", meta: "04" },
      { id: "nav-dashboard", title: "Dashboard", path: "/dashboard", meta: "05" },
      { id: "nav-privacy", title: tp.privacyTitle, path: "/privacy", meta: "06" },
    ];

    routes.forEach((r) => {
      list.push({
        id: r.id,
        category: "Rooms",
        title: r.title,
        subtitle: r.path,
        meta: r.meta,
        onSelect: () => {
          router.push(r.path);
          setIsOpen(false);
        },
      });
    });

    list.push({
      id: "act-new-note",
      category: "Actions",
      title: tp.newNoteTitle,
      subtitle: tp.newNoteSub,
      meta: "⌘N",
      onSelect: () => {
        const newNote = createNote({
          title: "Untitled Note",
          content: "",
          plainText: "",
          tags: [],
          isClip: false,
        });
        setActiveNoteId(newNote.id);
        router.push("/notes");
        setIsOpen(false);
      },
    });

    list.push({
      id: "act-theme",
      category: "Actions",
      title: tp.themeTitle,
      subtitle: tp.themeSub,
      onSelect: () => {
        toggleTheme();
        setIsOpen(false);
      },
    });

    list.push({
      id: "act-language",
      category: "Actions",
      title: copy.switchLangAction,
      subtitle: copy.switchLangSub,
      meta: locale === "id" ? "ID → EN" : "EN → ID",
      onSelect: () => {
        toggleLocale();
        setIsOpen(false);
      },
    });

    list.push({
      id: "act-notes-trash",
      category: "Actions",
      title: tp.notesTrashTitle(trashedNotesCount),
      subtitle: tp.notesTrashSub,
      meta: "Trash",
      onSelect: () => {
        if (pathname === "/notes") {
          window.dispatchEvent(new CustomEvent("open-notes-trash"));
        } else {
          router.push("/notes?view=trash");
        }
        setIsOpen(false);
      },
    });

    list.push({
      id: "act-cards-trash",
      category: "Actions",
      title: tp.cardsTrashTitle(trashedCardsCount),
      subtitle: tp.cardsTrashSub,
      meta: "Trash",
      onSelect: () => {
        if (pathname === "/flashcards") {
          window.dispatchEvent(new CustomEvent("open-flashcards-trash"));
        } else {
          router.push("/flashcards?view=trash");
        }
        setIsOpen(false);
      },
    });

    if (isDemoMode) {
      list.push({
        id: "act-demo-tour",
        category: "Actions",
        title: tp.startTourTitle,
        subtitle: tp.startTourSub,
        meta: "Tour",
        onSelect: () => {
          setIsOpen(false);
          startTour(0);
        },
      });
    }

    list.push(
      isDemoMode
        ? {
            id: "act-exit-demo",
            category: "Actions",
            title: tp.exitDemoTitle,
            subtitle: tp.exitDemoSub,
            meta: "Demo",
            onSelect: () => {
              closeTour(false);
              resetTourSession();
              exitNotesDemo();
              exitCardsDemo();
              setIsOpen(false);
            },
          }
        : {
            id: "act-enter-demo",
            category: "Actions",
            title: tp.enterDemoTitle,
            subtitle: tp.enterDemoSub,
            meta: "/demo",
            onSelect: () => {
              router.push("/demo");
              setIsOpen(false);
            },
          }
    );

    notes.slice(0, 30).forEach((note) => {
      list.push({
        id: `note-${note.id}`,
        category: "Notes",
        title: note.title || "Untitled Note",
        subtitle: note.tags?.length ? note.tags.map((t) => `#${t}`).join(" ") : tp.localVaultSub,
        meta: note.isClip ? "Clip" : "Note",
        onSelect: () => {
          setActiveNoteId(note.id);
          router.push("/notes");
          setIsOpen(false);
        },
      });
    });

    return list;
  }, [
    notes,
    trashedNotesCount,
    trashedCardsCount,
    isDemoMode,
    locale,
    copy,
    tp,
    pathname,
    router,
    setActiveNoteId,
    createNote,
    toggleTheme,
    toggleLocale,
    exitNotesDemo,
    exitCardsDemo,
    startTour,
    closeTour,
    resetTourSession,
  ]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.trim().toLowerCase();
    const lexical = items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        (item.meta && item.meta.toLowerCase().includes(q))
    );

    const includedIds = new Set(lexical.map((i) => i.id));
    const semanticNoteItems: ActionItem[] = [];

    for (const match of semanticMatches) {
      if (match.matchKind !== "semantic") continue;
      const itemId = `note-${match.noteId}`;
      if (includedIds.has(itemId)) continue;
      const note = notes.find((n) => n.id === match.noteId);
      if (!note) continue;

      includedIds.add(itemId);
      semanticNoteItems.push({
        id: itemId,
        category: "Notes",
        title: note.title || "Untitled Note",
        subtitle: note.tags?.length
          ? note.tags.map((t) => `#${t}`).join(" ")
          : tp.semanticSub,
        meta: tp.matchMeta(Math.round(match.score * 100)),
        onSelect: () => {
          setActiveNoteId(note.id);
          router.push("/notes");
          setIsOpen(false);
        },
      });
    }

    return [...lexical, ...semanticNoteItems];
  }, [items, query, semanticMatches, notes, tp, router, setActiveNoteId]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].onSelect();
      }
    }
  };

  if (!isWorkspace || !isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-28 px-4 bg-[var(--overlay)] backdrop-blur-sm"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="relative w-full max-w-xl bg-[var(--bg-primary)] border border-[var(--border)] shadow-[var(--preview-shadow)] overflow-hidden flex flex-col max-h-[72vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)]">
          <Search size={16} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          <input
            id="wf-command-palette-search"
            name="commandPaletteQuery"
            ref={inputRef}
            type="text"
            aria-label={tp.placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tp.placeholder}
            className="flex-1 bg-transparent text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[11px] font-mono border border-[var(--border)] text-[var(--text-muted)]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close command palette"
            className="sm:hidden p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-[var(--border)]/50">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              {tp.noResults(query)}
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const isSelected = index === selectedIndex;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => item.onSelect()}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full text-left flex items-center justify-between gap-4 px-4 py-3 transition-colors cursor-pointer border-l-2 ${
                    isSelected
                      ? "bg-[var(--bg-secondary)] border-l-[var(--accent-lime)] text-[var(--text-primary)]"
                      : "bg-transparent border-l-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/60"
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    {item.id === "act-new-note" && (
                      <Plus size={14} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                    )}
                    {item.id === "act-theme" && (
                      <SunMoon size={14} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                    )}
                    {item.id === "act-language" && (
                      <Languages size={14} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {item.meta && (
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        {item.meta}
                      </span>
                    )}
                    {isSelected && (
                      <CornerDownLeft size={13} className="text-[var(--text-primary)]" aria-hidden="true" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--bg-secondary)]/60 flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono">
          <span>{tp.footerNav}</span>
          <span>{tp.footerBrand}</span>
        </div>
      </div>
    </div>
  );
}
