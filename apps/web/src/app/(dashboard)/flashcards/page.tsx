"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  RotateCw,
  RotateCcw,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useFlashcardStore } from "@/stores/flashcards-store";
import { useNotesStore } from "@/stores/notes-store";
import { useTelemetryStore } from "@/stores/telemetry-store";
import {
  formatTrashCountdown,
  TRASH_RETENTION_DAYS,
} from "@/lib/trash-utils";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";

interface DraftFlashcard {
  draftId: string;
  question: string;
  answer: string;
  difficulty: "easy" | "medium" | "hard";
}

export default function FlashcardsPage() {
  const reducedMotion = useReducedMotion();
  const { locale } = useLocale();
  const tf = getWorkspaceCopy(locale).flashcards;
  const {
    cards,
    trashedCards,
    selectedTopic,
    selectedBoxFilter,
    setSelectedTopic,
    setSelectedBoxFilter,
    addGeneratedCards,
    addSingleCard,
    deleteCard,
    restoreCard,
    permanentlyDeleteCard,
    emptyCardsTrash,
    purgeExpiredCardsTrash,
    recordReview,
    resetDeckToSeeds,
  } = useFlashcardStore();

  const { notes } = useNotesStore();
  const logOperation = useTelemetryStore((state) => state.logOperation);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [deckIndexView, setDeckIndexView] = useState<"deck" | "trash">("deck");
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);

  // Auto-purge cards older than 30 days on mount & honor ?view=trash or Cmd+K event
  useEffect(() => {
    purgeExpiredCardsTrash();
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "trash") {
      setDeckIndexView("trash");
    }

    const onOpenTrash = () => setDeckIndexView("trash");
    window.addEventListener("open-flashcards-trash", onOpenTrash);
    return () =>
      window.removeEventListener("open-flashcards-trash", onOpenTrash);
  }, [purgeExpiredCardsTrash]);

  useEffect(() => {
    if (!confirmEmptyTrash) return;
    const timer = setTimeout(() => setConfirmEmptyTrash(false), 4500);
    return () => clearTimeout(timer);
  }, [confirmEmptyTrash]);

  // Modals & 2-Step AI Draft Review State
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedNoteForAi, setSelectedNoteForAi] = useState<string>("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [generatedDrafts, setGeneratedDrafts] = useState<DraftFlashcard[]>([]);
  const [draftTelemetry, setDraftTelemetry] = useState<{
    mode: string;
    latencyMs: number;
  } | null>(null);

  // Manual Card form
  const [manualQuestion, setManualQuestion] = useState("");
  const [manualAnswer, setManualAnswer] = useState("");
  const [manualTopic, setManualTopic] = useState("");
  const [manualDifficulty, setManualDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");

  const filteredCards = useMemo(() => {
    return cards.filter((c) => {
      const matchTopic = selectedTopic === null || c.topic === selectedTopic;
      const matchBox =
        selectedBoxFilter === null || c.box === selectedBoxFilter;
      return matchTopic && matchBox;
    });
  }, [cards, selectedTopic, selectedBoxFilter]);

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    for (const c of cards) {
      if (c.topic) set.add(c.topic);
    }
    return Array.from(set).sort();
  }, [cards]);

  // Safe clamped index so filtering never shows "Card 5 of 2"
  const safeIndex =
    filteredCards.length > 0
      ? Math.min(currentIndex, filteredCards.length - 1)
      : 0;
  const activeCard = filteredCards[safeIndex] || null;

  const box1Count = cards.filter((c) => c.box === 1).length;
  const box2Count = cards.filter((c) => c.box === 2).length;
  const box3Count = cards.filter((c) => c.box === 3).length;
  const totalCards = cards.length;
  const masteryRate =
    totalCards > 0 ? Math.round((box3Count / totalCards) * 100) : 0;

  const handleSelectTopic = (topic: string | null) => {
    setSelectedTopic(topic);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleSelectBox = (box: 1 | 2 | 3) => {
    setSelectedBoxFilter(selectedBoxFilter === box ? null : box);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const goPrev = useCallback(() => {
    if (filteredCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => {
      const clamped = Math.min(prev, filteredCards.length - 1);
      return clamped > 0 ? clamped - 1 : filteredCards.length - 1;
    });
  }, [filteredCards.length]);

  const goNext = useCallback(() => {
    if (filteredCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => {
      const clamped = Math.min(prev, filteredCards.length - 1);
      return (clamped + 1) % filteredCards.length;
    });
  }, [filteredCards.length]);

  const handleReview = useCallback(
    (rating: "again" | "good" | "easy") => {
      if (!activeCard) return;
      recordReview(activeCard.id, rating);

      if (rating === "again") toast.info("Scheduled in Box 1 · 1-day review");
      if (rating === "good") toast.success("Moved to Box 2 · 3-day review");
      if (rating === "easy") toast.success("Mastered in Box 3 · 7-day review");

      setIsFlipped(false);
      if (filteredCards.length > 0) {
        setCurrentIndex((safeIndex + 1) % filteredCards.length);
      }
    },
    [activeCard, filteredCards.length, recordReview, safeIndex]
  );

  // Keyboard shortcuts: Space (flip), ArrowLeft/Right (navigate), 1/2/3 (rate when flipped)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGenerateModalOpen || isAddModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (isFlipped) {
        if (e.key === "1") handleReview("again");
        if (e.key === "2") handleReview("good");
        if (e.key === "3") handleReview("easy");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isFlipped,
    isGenerateModalOpen,
    isAddModalOpen,
    handleReview,
    goPrev,
    goNext,
  ]);

  const closeGenerateModal = () => {
    setIsGenerateModalOpen(false);
    setGeneratedDrafts([]);
    setDraftTelemetry(null);
    setSelectedNoteForAi("");
  };

  const handleGenerateAiCards = async () => {
    const targetNote = notes.find((n) => n.id === selectedNoteForAi);
    if (!targetNote) {
      toast.error("Choose a note from your vault first.");
      return;
    }

    setIsGeneratingAi(true);
    const startMs = performance.now();
    try {
      const res = await fetch("/api/ai/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId: targetNote.id,
          title: targetNote.title,
          content: targetNote.content || targetNote.plainText,
        }),
      });

      if (!res.ok) throw new Error("Failed to generate flashcards");

      const data = await res.json();
      const generated: Array<{
        question: string;
        answer: string;
        difficulty?: "easy" | "medium" | "hard";
      }> = data.cards || [];

      if (generated.length === 0) {
        toast.warning("No recall questions could be extracted from this note.");
        return;
      }

      const latencyMs =
        data.latencyMs || Math.max(45, Math.round(performance.now() - startMs));
      const isCloud = data.mode === "cloud";

      setGeneratedDrafts(
        generated.map((item, idx) => ({
          draftId: `draft-${Date.now()}-${idx}`,
          question: item.question || "",
          answer: item.answer || "",
          difficulty: item.difficulty || "medium",
        }))
      );
      setDraftTelemetry({
        mode: isCloud ? "Gemini 3.8 Flash · Sanitized" : "Local Study Engine",
        latencyMs,
      });

      logOperation({
        operation: "flashcard",
        tier: isCloud ? "cloud" : "on-device",
        model: isCloud ? "gemini-3.8-flash" : "local-flashcard-engine",
        noteTitle: targetNote.title || "Untitled Note",
        noteId: targetNote.id,
        latencyMs,
        inputBytes: ((targetNote.content || targetNote.plainText || "").length) * 2,
        piiRedacted: isCloud,
      });

      toast.success(
        `Drafted ${generated.length} cards — review or edit before saving`
      );
    } catch {
      toast.error("Could not generate flashcards.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleUpdateDraft = (
    draftId: string,
    updates: Partial<Omit<DraftFlashcard, "draftId">>
  ) => {
    setGeneratedDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, ...updates } : d))
    );
  };

  const handleRemoveDraft = (draftId: string) => {
    setGeneratedDrafts((prev) => prev.filter((d) => d.draftId !== draftId));
  };

  const handleAddBlankDraft = () => {
    setGeneratedDrafts((prev) => [
      ...prev,
      {
        draftId: `draft-${Date.now()}`,
        question: "",
        answer: "",
        difficulty: "medium",
      },
    ]);
  };

  const validDraftCards = useMemo(
    () =>
      generatedDrafts.filter(
        (d) => d.question.trim().length > 0 && d.answer.trim().length > 0
      ),
    [generatedDrafts]
  );

  const handleCommitDraftCards = () => {
    const targetNote = notes.find((n) => n.id === selectedNoteForAi);
    if (!targetNote || validDraftCards.length === 0) {
      toast.error("Keep at least one complete Q&A card to save.");
      return;
    }

    addGeneratedCards(
      targetNote.id,
      targetNote.tags?.[0] || targetNote.title,
      validDraftCards.map((d) => ({
        question: d.question.trim(),
        answer: d.answer.trim(),
        difficulty: d.difficulty,
      }))
    );

    setSelectedTopic(null);
    setSelectedBoxFilter(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    toast.success(
      `Saved ${validDraftCards.length} reviewed ${
        validDraftCards.length === 1 ? "card" : "cards"
      } to your Leitner deck`
    );
    closeGenerateModal();
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuestion.trim() || !manualAnswer.trim()) return;

    addSingleCard({
      noteId: "manual",
      topic: manualTopic.trim() || "General",
      question: manualQuestion.trim(),
      answer: manualAnswer.trim(),
      difficulty: manualDifficulty,
    });

    toast.success("Card added to deck");
    setManualQuestion("");
    setManualAnswer("");
    setManualTopic("");
    setIsAddModalOpen(false);
  };

  const jumpToCard = (cardId: string) => {
    const idxInFiltered = filteredCards.findIndex((c) => c.id === cardId);
    if (idxInFiltered >= 0) {
      setCurrentIndex(idxInFiltered);
      setIsFlipped(false);
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    setSelectedTopic(null);
    setSelectedBoxFilter(null);
    const fullIdx = cards.findIndex((c) => c.id === cardId);
    setCurrentIndex(fullIdx >= 0 ? fullIdx : 0);
    setIsFlipped(false);
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const handleDeleteCard = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteCard(id);
    toast.info("Card moved to Trash", {
      description: `Auto-deletes permanently after ${TRASH_RETENTION_DAYS} days.`,
      action: {
        label: "Undo",
        onClick: () => {
          restoreCard(id);
          setDeckIndexView("deck");
          toast.success("Card restored to deck");
        },
      },
    });
  };

  const handleEmptyCardsTrash = () => {
    if (!confirmEmptyTrash) {
      setConfirmEmptyTrash(true);
      return;
    }
    const count = trashedCards.length;
    emptyCardsTrash();
    setConfirmEmptyTrash(false);
    toast.info(
      `Permanently removed ${count} trashed ${count === 1 ? "card" : "cards"}`
    );
  };

  const leitnerBoxes: {
    box: 1 | 2 | 3;
    label: string;
    cadence: string;
    count: number;
  }[] = [
    { box: 1, label: tf.boxes[0].label, cadence: tf.boxes[0].cadence, count: box1Count },
    { box: 2, label: tf.boxes[1].label, cadence: tf.boxes[1].cadence, count: box2Count },
    { box: 3, label: tf.boxes[2].label, cadence: tf.boxes[2].cadence, count: box3Count },
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-12 pb-24 text-[var(--text-primary)] space-y-10">
      {/* Header Band */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight leading-[1.08] text-[var(--text-primary)]">
            {tf.heading}
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            {tf.sub}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            data-tour="flashcards-generate-btn"
            onClick={() => setIsGenerateModalOpen(true)}
            className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors cursor-pointer"
          >
            {tf.generateBtn}
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-4 border border-[var(--border)] hover:border-[var(--text-primary)] text-sm font-medium text-[var(--text-primary)] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{tf.addCardBtn}</span>
          </button>
        </div>
      </header>

      {/* 4-Column Hairline Leitner Summary Strip */}
      <section
        aria-label="Leitner box distribution"
        className="grid grid-cols-2 lg:grid-cols-4 border-b border-[var(--border)] -mt-10"
      >
        {leitnerBoxes.map((b, idx) => {
          const isSelected = selectedBoxFilter === b.box;
          return (
            <button
              key={b.box}
              type="button"
              onClick={() => handleSelectBox(b.box)}
              aria-pressed={isSelected}
              className={`relative text-left p-6 transition-colors cursor-pointer ${
                idx < 3 ? "border-r border-[var(--border)]" : ""
              } ${idx < 2 ? "border-b lg:border-b-0 border-[var(--border)]" : ""} ${
                isSelected
                  ? "bg-[var(--bg-secondary)]"
                  : "hover:bg-[var(--bg-secondary)]/55"
              }`}
            >
              {isSelected && (
                <span
                  className="absolute inset-x-0 top-0 h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]"
                  aria-hidden="true"
                />
              )}
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                  {b.label}
                </span>
                <span className="text-[11px] sm:text-xs text-[var(--text-secondary)] whitespace-nowrap">
                  {b.cadence}
                </span>
              </div>
              <div className="font-serif text-4xl font-normal text-[var(--text-primary)] mt-3">
                {b.count}
              </div>
            </button>
          );
        })}

        {/* Column 4: Mastery Ratio */}
        <div className="p-6 flex flex-col justify-between gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {tf.mastery}
            </span>
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              {box3Count}/{totalCards}
            </span>
          </div>
          <div className="font-serif text-4xl font-normal text-[var(--text-primary)]">
            {masteryRate}%
          </div>
          <div className="w-full h-1.5 bg-[var(--bg-tertiary)] overflow-hidden">
            <motion.div
              className="h-full bg-[var(--text-primary)] dark:bg-[var(--accent-lime)] origin-left"
              initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              style={{ width: `${masteryRate}%` }}
            />
          </div>
        </div>
      </section>

      {/* Topic Filter Underline Rail */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)]">
        <div
          className="flex items-center gap-6 overflow-x-auto"
          role="tablist"
          aria-label="Filter cards by topic"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedTopic === null}
            onClick={() => handleSelectTopic(null)}
            className={`relative pb-3 text-sm whitespace-nowrap cursor-pointer transition-colors ${
              selectedTopic === null
                ? "text-[var(--text-primary)] font-medium"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <span>{tf.allTab(cards.length)}</span>
            {selectedTopic === null && (
              <motion.span
                layoutId="wf-deck-topic-line"
                className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
          </button>

          {allTopics.map((topic) => {
            const active = selectedTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTopic(topic)}
                className={`relative pb-3 text-sm whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "text-[var(--text-primary)] font-medium"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{topic}</span>
                {active && (
                  <motion.span
                    layoutId="wf-deck-topic-line"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {selectedBoxFilter && (
          <button
            type="button"
            onClick={() => {
              setSelectedBoxFilter(null);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className="pb-3 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Box 0{selectedBoxFilter} filter</span>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Main 3D Archival Index Card Study Desk */}
      <section aria-label="Active study card" className="py-2">
        {activeCard ? (
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Stepper Header */}
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer py-1"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>{tf.previous}</span>
              </button>

              <span className="font-mono">
                {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(filteredCards.length).padStart(2, "0")} · Box 0
                {activeCard.box}
              </span>

              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer py-1"
              >
                <span>{tf.next}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* 3D Flip Index Card (Sharp 0px Archival Stock) */}
            <div
              className="w-full min-h-[340px] perspective-1000 cursor-pointer"
              onClick={() => setIsFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              aria-pressed={isFlipped}
              aria-label={
                isFlipped
                  ? "Flashcard answer visible. Click to show question."
                  : "Flashcard question visible. Click to reveal answer."
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setIsFlipped((f) => !f);
                }
              }}
            >
              <div
                className={`relative w-full min-h-[340px] transition-transform duration-500 transform-style-3d ${
                  isFlipped ? "rotate-y-180" : ""
                }`}
              >
                {/* Front Face */}
                <div className="absolute inset-0 w-full h-full backface-hidden p-8 sm:p-10 bg-[var(--bg-secondary)]/55 border border-[var(--border)] hover:border-[var(--border-hover)] transition-colors flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pb-4 border-b border-[var(--border)]">
                    <span>{activeCard.topic}</span>
                    <span>{activeCard.difficulty}</span>
                  </div>

                  <div className="my-auto py-8">
                    <p className="font-serif text-2xl sm:text-[1.75rem] font-normal leading-snug text-[var(--text-primary)]">
                      {activeCard.question}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-4 border-t border-[var(--border)]">
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tf.flipHint}</span>
                    </span>
                    <span className="font-mono">
                      {tf.reviews(activeCard.reviewsCount)}
                    </span>
                  </div>
                </div>

                {/* Back Face */}
                <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 p-8 sm:p-10 bg-[var(--bg-primary)] border border-[var(--text-primary)] dark:border-[var(--accent-lime)] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pb-4 border-b border-[var(--border)]">
                    <span className="text-[var(--text-primary)]">{tf.answerLabel}</span>
                    <span>{activeCard.topic}</span>
                  </div>

                  <div className="my-auto py-8">
                    <p className="text-base sm:text-lg text-[var(--text-primary)] leading-relaxed">
                      {activeCard.answer}
                    </p>
                  </div>

                  <div className="text-xs text-[var(--text-muted)] pt-4 border-t border-[var(--border)] flex items-center justify-between">
                    <span>{tf.rateHint}</span>
                    <span className="font-mono">Box 0{activeCard.box}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rating Strip (Active when flipped) */}
            <div className="min-h-[68px] flex items-center justify-center">
              {isFlipped ? (
                <div className="grid grid-cols-3 w-full border border-[var(--border)] divide-x divide-[var(--border)]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReview("again");
                    }}
                    className="py-3.5 px-4 text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-baseline justify-between text-sm font-medium text-[var(--text-primary)]">
                      <span>{tf.again}</span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        1
                      </span>
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                      {tf.againSub}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReview("good");
                    }}
                    className="py-3.5 px-4 text-left hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between text-sm font-medium text-[var(--text-primary)]">
                      <span>{tf.good}</span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        2
                      </span>
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                      {tf.goodSub}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReview("easy");
                    }}
                    className="py-3.5 px-4 text-left bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between text-sm font-medium">
                      <span>{tf.easy}</span>
                      <span className="font-mono text-[11px] opacity-75">3</span>
                    </div>
                    <span className="text-xs opacity-80">{tf.easySub}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs font-mono text-[var(--text-muted)]">
                  {tf.kbdHint}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="py-14 px-6 border border-[var(--border)] text-center space-y-4">
            <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">
              No cards match this filter
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              Clear your active filter, generate new cards from a vault note, or restore the sample study deck.
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedTopic(null);
                  setSelectedBoxFilter(null);
                  setCurrentIndex(0);
                }}
                className="h-9 px-4 border border-[var(--border)] hover:border-[var(--text-primary)] text-sm text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={resetDeckToSeeds}
                className="h-9 px-4 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium cursor-pointer transition-colors"
              >
                Reset Sample Deck
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Deck Index & 30-Day Trash Ledger */}
      <section aria-label="Full flashcard deck index" className="pt-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-6" role="tablist" aria-label="Deck index view">
            <button
              type="button"
              role="tab"
              aria-selected={deckIndexView === "deck"}
              onClick={() => {
                setDeckIndexView("deck");
                setConfirmEmptyTrash(false);
              }}
              className={`relative pb-3 font-serif text-2xl font-normal transition-colors cursor-pointer ${
                deckIndexView === "deck"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{tf.deckIndexTab(cards.length)}</span>
              {deckIndexView === "deck" && (
                <span className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={deckIndexView === "trash"}
              onClick={() => setDeckIndexView("trash")}
              className={`relative pb-3 font-serif text-2xl font-normal transition-colors cursor-pointer ${
                deckIndexView === "trash"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{tf.trashTab(trashedCards.length)}</span>
              {deckIndexView === "trash" && (
                <span className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]" />
              )}
            </button>
          </div>

          <div className="pb-3 flex items-center gap-3">
            {deckIndexView === "deck" ? (
              <button
                type="button"
                onClick={resetDeckToSeeds}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 underline underline-offset-4 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                <span>{tf.resetSampleCards}</span>
              </button>
            ) : (
              <>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  {tf.autoPurge(TRASH_RETENTION_DAYS)}
                </span>
                {trashedCards.length > 0 && (
                  <button
                    type="button"
                    onClick={handleEmptyCardsTrash}
                    className={`h-8 px-3 border text-xs font-medium transition-colors cursor-pointer ${
                      confirmEmptyTrash
                        ? "border-[var(--accent-rose)] bg-[var(--accent-rose)] text-white"
                        : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent-rose)] hover:text-[var(--accent-rose)]"
                    }`}
                  >
                    {confirmEmptyTrash
                      ? tf.confirmEmpty(trashedCards.length)
                      : tf.emptyTrash}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {deckIndexView === "deck" ? (
          <div className="border-b border-[var(--border)] divide-y divide-[var(--border)]/70">
            {cards.map((c, idx) => {
              const isCurrent = activeCard?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => jumpToCard(c.id)}
                  className={`py-3.5 px-2 -mx-2 flex items-start justify-between gap-4 cursor-pointer transition-colors group border-l-2 ${
                    isCurrent
                      ? "border-l-[var(--text-primary)] dark:border-l-[var(--accent-lime)] bg-[var(--bg-secondary)]/55"
                      : "border-l-transparent hover:bg-[var(--bg-secondary)]/40"
                  }`}
                >
                  <div className="flex items-baseline gap-3 min-w-0 flex-1">
                    <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-serif text-base text-[var(--text-primary)] line-clamp-1">
                        {c.question}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                        {c.answer}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pt-0.5">
                    <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)]">
                      {c.topic}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      Box 0{c.box}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCard(c.id, e)}
                      aria-label="Move card to Trash"
                      className="opacity-0 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-[var(--accent-rose)] transition-opacity cursor-pointer"
                      title="Move to Trash (30 days)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="border-b border-[var(--border)] divide-y divide-[var(--border)]/70">
            {trashedCards.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                No cards in Trash. Deleted flashcards remain recoverable here for {TRASH_RETENTION_DAYS} days.
              </div>
            ) : (
              trashedCards.map((c, idx) => (
                <div
                  key={c.id}
                  className="py-3.5 px-2 -mx-2 flex items-start justify-between gap-4 hover:bg-[var(--bg-secondary)]/35 transition-colors"
                >
                  <div className="flex items-baseline gap-3 min-w-0 flex-1">
                    <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-serif text-base text-[var(--text-primary)] line-clamp-1">
                        {c.question}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                        {c.answer}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pt-0.5">
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {formatTrashCountdown(c.deletedAt)}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        restoreCard(c.id);
                        toast.success("Card restored to deck");
                      }}
                      className="h-7 px-2.5 border border-[var(--border)] hover:border-[var(--text-primary)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Restore</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        permanentlyDeleteCard(c.id);
                        toast.info("Card permanently deleted");
                      }}
                      aria-label="Delete card permanently"
                      title="Delete permanently"
                      className="h-7 w-7 border border-[var(--border)] hover:border-[var(--accent-rose)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* MODAL 1: 2-Step Generate & Review Flashcards from Note */}
      {isGenerateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Generate Flashcards from Note"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--overlay)] backdrop-blur-sm"
          onClick={closeGenerateModal}
        >
          <div
            className={`w-full ${
              generatedDrafts.length > 0 ? "max-w-2xl" : "max-w-md"
            } max-h-[86vh] flex flex-col bg-[var(--bg-primary)] border border-[var(--border)] shadow-[var(--preview-shadow)] overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--border)] flex items-start justify-between gap-4 shrink-0">
              <div>
                <h3 className="font-serif text-xl font-normal text-[var(--text-primary)]">
                  {generatedDrafts.length > 0
                    ? tf.modalReviewTitle(validDraftCards.length)
                    : tf.modalGenTitle}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {generatedDrafts.length > 0
                    ? tf.modalReviewSub
                    : tf.modalGenSub}
                </p>
              </div>
              <button
                type="button"
                onClick={closeGenerateModal}
                aria-label="Close modal"
                className="p-1 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {generatedDrafts.length === 0 ? (
              <div className="p-6 space-y-5">
                <div className="space-y-2">
                  <label
                    htmlFor="wf-flashcard-note-select"
                    className="block text-xs text-[var(--text-secondary)]"
                  >
                    Source note ({notes.length} available)
                  </label>
                  <select
                    id="wf-flashcard-note-select"
                    name="sourceNoteId"
                    value={selectedNoteForAi}
                    onChange={(e) => setSelectedNoteForAi(e.target.value)}
                    className="w-full h-10 px-3 bg-[var(--bg-secondary)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-highlight)]"
                  >
                    <option value="">Choose a note...</option>
                    {notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={closeGenerateModal}
                    className="h-9 px-4 border border-[var(--border)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateAiCards}
                    disabled={isGeneratingAi || !selectedNoteForAi}
                    className="h-9 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    {isGeneratingAi && (
                      <RefreshCw
                        className="w-3.5 h-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isGeneratingAi ? tf.drafting : tf.generateDrafts}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {draftTelemetry && (
                  <div className="px-6 py-2.5 bg-[var(--bg-secondary)]/60 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)] shrink-0">
                    <span className="truncate text-[var(--text-secondary)]">
                      Source:{" "}
                      {notes.find((n) => n.id === selectedNoteForAi)?.title ||
                        "Vault Note"}
                    </span>
                    <span>
                      {draftTelemetry.mode} · {draftTelemetry.latencyMs}ms
                    </span>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)] p-6 space-y-5">
                  {generatedDrafts.map((draft, idx) => (
                    <div
                      key={draft.draftId}
                      className={idx === 0 ? "space-y-3" : "pt-5 space-y-3"}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          Draft {String(idx + 1).padStart(2, "0")}
                        </span>

                        <div className="flex items-center gap-2">
                          <select
                            id={`wf-draft-difficulty-${draft.draftId}`}
                            name={`draftDifficulty-${idx}`}
                            aria-label={`Draft ${idx + 1} difficulty`}
                            value={draft.difficulty}
                            onChange={(e) =>
                              handleUpdateDraft(draft.draftId, {
                                difficulty: e.target.value as
                                  | "easy"
                                  | "medium"
                                  | "hard",
                              })
                            }
                            className="h-7 px-2 bg-[var(--bg-secondary)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] focus:outline-none"
                          >
                            <option value="easy">easy</option>
                            <option value="medium">medium</option>
                            <option value="hard">hard</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleRemoveDraft(draft.draftId)}
                            aria-label={`Remove draft ${idx + 1}`}
                            title="Remove draft"
                            className="h-7 w-7 border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] hover:border-[var(--accent-rose)] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <textarea
                          id={`wf-draft-question-${draft.draftId}`}
                          name={`draftQuestion-${idx}`}
                          rows={2}
                          value={draft.question}
                          onChange={(e) =>
                            handleUpdateDraft(draft.draftId, {
                              question: e.target.value,
                            })
                          }
                          placeholder="Question prompt..."
                          aria-label={`Draft ${idx + 1} question`}
                          className="w-full px-3 py-2 bg-[var(--bg-secondary)]/55 border border-[var(--border)] text-sm font-serif text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] resize-none"
                        />

                        <textarea
                          id={`wf-draft-answer-${draft.draftId}`}
                          name={`draftAnswer-${idx}`}
                          rows={2}
                          value={draft.answer}
                          onChange={(e) =>
                            handleUpdateDraft(draft.draftId, {
                              answer: e.target.value,
                            })
                          }
                          placeholder="Recall answer..."
                          aria-label={`Draft ${idx + 1} answer`}
                          className="w-full px-3 py-2 bg-[var(--bg-primary)] border border-[var(--border)] text-sm text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] resize-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="px-6 py-4 border-t border-[var(--border)] bg-[var(--bg-primary)] flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGeneratedDrafts([]);
                        setDraftTelemetry(null);
                      }}
                      className="h-9 px-3 border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Change Note
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBlankDraft}
                      className="h-9 px-3 border border-[var(--border)] hover:border-[var(--text-primary)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Blank</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={closeGenerateModal}
                      className="h-9 px-4 border border-[var(--border)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCommitDraftCards}
                      disabled={validDraftCards.length === 0}
                      className="h-9 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium cursor-pointer disabled:opacity-40"
                    >
                      {tf.saveToDeck(validDraftCards.length)}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Add Custom Card */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Custom Flashcard"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--overlay)] backdrop-blur-sm"
          onClick={() => setIsAddModalOpen(false)}
        >
          <form
            onSubmit={handleManualAdd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--bg-primary)] border border-[var(--border)] shadow-[var(--preview-shadow)] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--border)]">
              <h3 className="font-serif text-xl font-normal text-[var(--text-primary)]">
                New Flashcard
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close modal"
                className="p-1 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <input
                id="wf-manual-card-topic"
                name="cardTopic"
                type="text"
                aria-label="Flashcard topic"
                placeholder="Topic (e.g. Hybrid AI, Architecture)"
                value={manualTopic}
                onChange={(e) => setManualTopic(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-secondary)]/60 border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)]"
              />

              <textarea
                id="wf-manual-card-question"
                name="cardQuestion"
                rows={3}
                aria-label="Flashcard question"
                placeholder="Front: Question or recall prompt..."
                value={manualQuestion}
                onChange={(e) => setManualQuestion(e.target.value)}
                required
                className="w-full px-3 py-2 bg-[var(--bg-secondary)]/60 border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] resize-none"
              />

              <textarea
                id="wf-manual-card-answer"
                name="cardAnswer"
                rows={3}
                aria-label="Flashcard answer"
                placeholder="Back: Answer or key insight..."
                value={manualAnswer}
                onChange={(e) => setManualAnswer(e.target.value)}
                required
                className="w-full px-3 py-2 bg-[var(--bg-secondary)]/60 border border-[var(--border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] resize-none"
              />

              <div className="flex items-center justify-between text-xs pt-1">
                <label
                  htmlFor="wf-card-difficulty"
                  className="text-[var(--text-secondary)]"
                >
                  Difficulty
                </label>
                <select
                  id="wf-card-difficulty"
                  name="cardDifficulty"
                  value={manualDifficulty}
                  onChange={(e) =>
                    setManualDifficulty(
                      e.target.value as "easy" | "medium" | "hard"
                    )
                  }
                  className="h-8 px-2.5 bg-[var(--bg-secondary)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)]"
                >
                  <option value="easy">easy</option>
                  <option value="medium">medium</option>
                  <option value="hard">hard</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="h-9 px-4 border border-[var(--border)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!manualQuestion.trim() || !manualAnswer.trim()}
                className="h-9 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium cursor-pointer disabled:opacity-40"
              >
                Save Card
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
