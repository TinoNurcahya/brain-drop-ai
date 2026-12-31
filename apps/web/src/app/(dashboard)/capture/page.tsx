"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Mic,
  MicOff,
  ArrowUpRight,
  RefreshCw,
  Download,
  Check,
  Shield,
} from "lucide-react";
import { sanitize } from "@braindrop/core";
import { runChromeLocalPrompt } from "@braindrop/ai-logic";
import { toast } from "sonner";
import { useNotesStore } from "@/stores/notes-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import { getWorkspaceCopy } from "@/lib/workspace-i18n";

type CaptureTab = "quick" | "url" | "voice";

const TABS: { id: CaptureTab; index: string; label: string }[] = [
  { id: "quick", index: "01", label: "Quick Note" },
  { id: "url", index: "02", label: "Web Clipper" },
  { id: "voice", index: "03", label: "Voice Memo" },
];

const WAVE_BARS = [
  28, 62, 44, 86, 52, 74, 38, 90, 60, 46, 78, 34, 58, 82, 42, 54, 68, 36,
];

interface AnalysisOutcome {
  tags: string[];
  summary: string;
  aiMode: "on-device" | "cloud";
  latencyMs: number;
}

export default function CapturePage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { locale } = useLocale();
  const tc = getWorkspaceCopy(locale).capture;
  const { notes, addClipNote, importClipsFromApi, setActiveNoteId } =
    useNotesStore();

  const [activeTab, setActiveTab] = useState<CaptureTab>("quick");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSyncingExtension, setIsSyncingExtension] = useState(false);

  // Quick Note State
  const [quickTitle, setQuickTitle] = useState("");
  const [quickContent, setQuickContent] = useState("");
  const [quickTags, setQuickTags] = useState("");

  // URL Scraper State
  const [urlInput, setUrlInput] = useState("");
  const [scrapedData, setScrapedData] = useState<{
    url: string;
    title: string;
    description: string;
    excerpt: string;
    hostname: string;
  } | null>(null);

  // Voice Memo State
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const recognitionRef = useRef<any>(null);

  // Live client-side PII check on active text draft
  const activeDraftText =
    activeTab === "quick"
      ? quickContent
      : activeTab === "voice"
        ? voiceTranscript
        : "";
  const piiScan = useMemo(
    () => (activeDraftText.trim() ? sanitize(activeDraftText) : null),
    [activeDraftText]
  );
  const detectedPiiCount = piiScan?.redactions.length ?? 0;

  // Web Speech API setup for Voice Memo
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
          let current = "";
          for (let i = 0; i < event.results.length; i++) {
            current += event.results[i][0].transcript;
          }
          setVoiceTranscript(current);
        };

        recognition.onerror = (event: any) => {
          console.warn("Speech recognition error:", event.error);
          setIsRecording(false);
        };

        recognition.onend = () => {
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
      }
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  // Auto-sync any pending Chrome Extension clips when Capture room mounts or regains focus
  useEffect(() => {
    let active = true;
    const autoPull = async () => {
      const imported = await importClipsFromApi();
      if (active && imported > 0) {
        toast.success(`Imported ${imported} clip(s) from Chrome Extension`);
      }
    };
    autoPull();

    const onFocus = () => {
      autoPull();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [importClipsFromApi]);

  // Hybrid Analysis: Chrome 138+ Built-in Gemini Nano first -> /api/ai/analyze fallback
  const runHybridAnalysis = useCallback(
    async (
      title: string,
      content: string,
      existingTags: string[],
      fallbackTag: string
    ): Promise<AnalysisOutcome> => {
      const startMs = performance.now();
      const localResponse = await runChromeLocalPrompt(
        `Summarize this note in 1-2 concise sentences and suggest 3 lowercase tags.\n\nTitle: ${title}\nContent:\n${content.slice(0, 1500)}`,
        { outputLanguage: "en" }
      );

      if (localResponse) {
        const latencyMs = Math.max(12, Math.round(performance.now() - startMs));
        const lines = localResponse
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        const tagMatches =
          localResponse
            .match(/#[a-z0-9_-]+/gi)
            ?.map((t) => t.slice(1).toLowerCase()) || [];
        const mergedTags = Array.from(
          new Set([...existingTags, ...tagMatches, fallbackTag].filter(Boolean))
        ).slice(0, 5);

        return {
          summary: lines[0] || content.slice(0, 140),
          tags: mergedTags,
          aiMode: "on-device",
          latencyMs,
        };
      }

      try {
        const res = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            content,
            existingTags,
          }),
        });
        const latencyMs = Math.max(18, Math.round(performance.now() - startMs));
        if (res.ok) {
          const data = await res.json();
          return {
            summary: data.summary || content.slice(0, 140),
            tags:
              Array.isArray(data.tags) && data.tags.length > 0
                ? data.tags
                : Array.from(new Set([...existingTags, fallbackTag].filter(Boolean))),
            aiMode: data.mode === "cloud" ? "cloud" : "on-device",
            latencyMs: data.latencyMs || latencyMs,
          };
        }
      } catch {
        // Offline local fallback
      }

      return {
        summary: content.slice(0, 140),
        tags: Array.from(new Set([...existingTags, fallbackTag].filter(Boolean))),
        aiMode: "on-device",
        latencyMs: Math.max(12, Math.round(performance.now() - startMs)),
      };
    },
    []
  );

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      if (!isRecording) {
        setIsRecording(true);
        toast.info("Simulated dictation active...");
        setTimeout(() => {
          setVoiceTranscript(
            "Research note on Firebase AI Logic hybrid inference: On-device Gemini Nano keeps raw drafts completely private while sanitized cloud calls handle multi-note synthesis."
          );
          setIsRecording(false);
          toast.success("Dictation transcribed");
        }, 2800);
      } else {
        setIsRecording(false);
      }
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      toast.info("Recording stopped");
    } else {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
        toast.info("Listening for dictation...");
      } catch (e) {
        console.error(e);
      }
    }
  };

  // 1. Quick Note Capture (precedence bug fixed)
  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickContent.trim()) {
      toast.error("Enter a note or quote before capturing.");
      return;
    }

    setIsProcessing(true);
    try {
      const parsedTags = quickTags
        ? quickTags
            .split(",")
            .map((t) => t.trim().replace(/^#/, "").toLowerCase())
            .filter(Boolean)
        : [];

      const outcome = await runHybridAnalysis(
        quickTitle.trim() || "Quick Thought",
        quickContent,
        parsedTags,
        "quick-note"
      );

      const resolvedTitle =
        quickTitle.trim() ||
        (outcome.tags[0] ? `Note: ${outcome.tags[0]}` : "Quick Thought");

      const created = addClipNote({
        title: resolvedTitle,
        content: quickContent,
        tags: outcome.tags,
        summary: outcome.summary,
        aiMode: outcome.aiMode,
        aiLatencyMs: outcome.latencyMs,
      });

      setQuickTitle("");
      setQuickContent("");
      setQuickTags("");
      setActiveNoteId(created.id);
      toast.success("Saved to local vault", {
        description: `Tagged via ${outcome.aiMode === "cloud" ? "Gemini 3.8 Flash" : "Gemini Nano"} (${outcome.latencyMs}ms).`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // 2A. Scrape URL
  const handleScrapeUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setIsProcessing(true);
    try {
      const res = await fetch("/api/clips/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to scrape URL");
      }

      setScrapedData(data);
      toast.success("Page context extracted");
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Could not fetch URL. Paste the passage in Quick Note instead.";
      toast.error(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  // 2B. Save Scraped URL
  const handleSaveScrapedNote = async () => {
    if (!scrapedData) return;

    setIsProcessing(true);
    try {
      const markdownContent = `# [${scrapedData.title}](${scrapedData.url})

> Source: ${scrapedData.url}  
> Domain: ${scrapedData.hostname}

### Summary
${scrapedData.description}

### Captured Excerpt
${scrapedData.excerpt}
`;

      const outcome = await runHybridAnalysis(
        scrapedData.title,
        markdownContent,
        ["web-clip", scrapedData.hostname.replace(/\./g, "-")],
        "web-clip"
      );

      const created = addClipNote({
        title: scrapedData.title,
        content: markdownContent,
        sourceUrl: scrapedData.url,
        sourceTitle: scrapedData.title,
        tags: outcome.tags,
        summary: outcome.summary || scrapedData.description,
        aiMode: outcome.aiMode,
        aiLatencyMs: outcome.latencyMs,
      });

      setActiveNoteId(created.id);
      setScrapedData(null);
      setUrlInput("");
      toast.success("Web clip saved to vault");
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. Save Voice Memo
  const handleSaveVoiceMemo = async () => {
    if (!voiceTranscript.trim()) return;

    setIsProcessing(true);
    try {
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const title = `Voice Memo — ${timeLabel}`;

      const outcome = await runHybridAnalysis(
        title,
        voiceTranscript,
        ["voice-memo"],
        "voice-memo"
      );

      const created = addClipNote({
        title,
        content: voiceTranscript,
        tags: outcome.tags,
        summary: outcome.summary,
        aiMode: outcome.aiMode,
        aiLatencyMs: outcome.latencyMs,
      });

      setActiveNoteId(created.id);
      setVoiceTranscript("");
      toast.success("Voice memo saved to vault");
    } finally {
      setIsProcessing(false);
    }
  };

  // Sync Extension Buffer
  const handleSyncExtension = async () => {
    setIsSyncingExtension(true);
    try {
      const count = await importClipsFromApi();
      if (count > 0) {
        toast.success(`Imported ${count} clip(s) from Chrome Extension`);
      } else {
        toast.info("Extension buffer is already synced");
      }
    } finally {
      setIsSyncingExtension(false);
    }
  };

  const recentCaptures = notes.filter((n) => n.isClip).slice(0, 6);
  const quickWordCount = quickContent.trim()
    ? quickContent.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="w-full max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-12 pb-24 text-[var(--text-primary)]">
      {/* Header Band */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight leading-[1.08] text-[var(--text-primary)]">
            {tc.heading}
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            {tc.sub}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncExtension}
          disabled={isSyncingExtension}
          className="h-10 px-4 border border-[var(--border)] hover:border-[var(--text-primary)] text-sm font-medium text-[var(--text-primary)] transition-colors inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-45"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isSyncingExtension ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>
            {isSyncingExtension ? tc.syncing : tc.syncBtn}
          </span>
        </button>
      </header>

      {/* Main 2-Column Editorial Split (7 : 5 divided by 1px hairline) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT 7 COLUMNS: Ingestion Workspace */}
        <section
          aria-label="Capture input desk"
          data-tour="capture-desk-tabs"
          className="lg:col-span-7 py-8 sm:py-10 lg:pr-10 lg:border-r border-[var(--border)] space-y-7"
        >
          {/* Editorial Underline Mode Tabs */}
          <div
            className="flex items-center gap-4 sm:gap-8 border-b border-[var(--border)] overflow-x-auto"
            role="tablist"
            aria-label="Capture input modes"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative pb-3 inline-flex items-baseline gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="font-mono text-[11px] sm:text-xs">{tab.index}</span>
                  <span className="font-serif text-base sm:text-xl font-normal">
                    {tc.tabs[tab.id]}
                  </span>
                  {active && (
                    <motion.span
                      layoutId="wf-capture-tab-line"
                      className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quiet Live PII Redaction Notice (only shown when sensitive fields are detected) */}
          {detectedPiiCount > 0 && (
            <div className="px-4 py-2.5 bg-[var(--bg-secondary)] border-l-2 border-l-[var(--accent-lime)] flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tc.piiNotice(detectedPiiCount)}</span>
              </span>
              <span className="font-mono text-[var(--text-muted)] shrink-0">
                @braindrop/core
              </span>
            </div>
          )}

          {/* Tab Panels */}
          <AnimatePresence mode="wait" initial={false}>
            {/* TAB 01: Quick Note */}
            {activeTab === "quick" && (
              <motion.form
                key="quick"
                onSubmit={handleQuickCapture}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="border-b border-[var(--border)] pb-3">
                  <input
                    id="wf-capture-quick-title"
                    name="quickTitle"
                    type="text"
                    aria-label={tc.quickTitlePlaceholder}
                    placeholder={tc.quickTitlePlaceholder}
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    className="w-full bg-transparent font-serif text-2xl sm:text-3xl font-normal text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>

                <div>
                  <textarea
                    id="wf-capture-quick-content"
                    name="quickContent"
                    rows={8}
                    aria-label={tc.quickBodyPlaceholder}
                    placeholder={tc.quickBodyPlaceholder}
                    value={quickContent}
                    onChange={(e) => setQuickContent(e.target.value)}
                    className="w-full bg-transparent text-base sm:text-[17px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-none"
                  />
                </div>

                <div className="border-t border-[var(--border)] pt-4 space-y-5">
                  <input
                    id="wf-capture-quick-tags"
                    name="quickTags"
                    type="text"
                    aria-label={tc.quickTagsPlaceholder}
                    placeholder={tc.quickTagsPlaceholder}
                    value={quickTags}
                    onChange={(e) => setQuickTags(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[var(--bg-secondary)]/55 border border-[var(--border)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] transition-colors"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {quickWordCount} words · {quickContent.length} chars ·
                      IndexedDB local
                    </span>

                    <button
                      type="submit"
                      disabled={isProcessing || !quickContent.trim()}
                      className="h-10 px-6 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
                    >
                      {isProcessing && (
                        <RefreshCw
                          className="w-3.5 h-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {isProcessing ? tc.processing : tc.saveToVault}
                      </span>
                    </button>
                  </div>
                </div>
              </motion.form>
            )}

            {/* TAB 02: Web Clipper / URL Scraper */}
            {activeTab === "url" && (
              <motion.div
                key="url"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Paste any article or documentation URL to extract its title, summary, and source provenance into your local vault.
                </p>

                <form
                  onSubmit={handleScrapeUrl}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    id="wf-capture-scrape-url"
                    name="scrapeUrl"
                    type="url"
                    aria-label={tc.urlPlaceholder}
                    placeholder="https://developer.chrome.com/docs/ai/built-in"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    required
                    className="flex-1 h-11 px-4 bg-[var(--bg-secondary)]/55 border border-[var(--border)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-highlight)] transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isProcessing || !urlInput.trim()}
                    className="h-11 px-6 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    {isProcessing ? (
                      <RefreshCw
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <span>{tc.extractBtn}</span>
                    )}
                  </button>
                </form>

                {scrapedData && (
                  <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/40 p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--border)]">
                      <h2 className="font-serif text-xl font-normal text-[var(--text-primary)]">
                        {scrapedData.title}
                      </h2>
                      <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                        {scrapedData.hostname}
                      </span>
                    </div>

                    {scrapedData.description && (
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {scrapedData.description}
                      </p>
                    )}

                    {scrapedData.excerpt && (
                      <blockquote className="pl-4 border-l-2 border-l-[var(--accent-lime)] text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-5">
                        {scrapedData.excerpt}
                      </blockquote>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border)]">
                      <a
                        href={scrapedData.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 underline underline-offset-4"
                      >
                        <span>Open source page</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>

                      <button
                        type="button"
                        onClick={handleSaveScrapedNote}
                        disabled={isProcessing}
                        className="h-10 px-5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>{tc.saveClipBtn}</span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 03: Voice Memo */}
            {activeTab === "voice" && (
              <motion.div
                key="voice"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 border border-[var(--border)] bg-[var(--bg-secondary)]/35">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={toggleRecording}
                      aria-label={isRecording ? "Stop dictation" : "Start dictation"}
                      className={`w-14 h-14 flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                        isRecording
                          ? "bg-[var(--accent-rose)] border-[var(--accent-rose)] text-white"
                          : "bg-[var(--button-bg)] border-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)]"
                      }`}
                    >
                      {isRecording ? (
                        <MicOff className="w-5 h-5" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                    </button>

                    <div>
                      <div className="font-serif text-lg text-[var(--text-primary)]">
                        {isRecording ? "Listening..." : "Spoken Dictation"}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {isRecording
                          ? "Speak clearly — click the microphone again to stop."
                          : "Transcribes locally via Web Speech API into an editable note."}
                      </p>
                    </div>
                  </div>

                  {/* Calm Editorial Waveform */}
                  <div
                    className="h-9 flex items-center gap-1 sm:w-44"
                    aria-hidden="true"
                  >
                    {WAVE_BARS.map((h, i) => (
                      <motion.span
                        key={i}
                        className={`flex-1 block origin-center ${
                          isRecording
                            ? "bg-[var(--text-primary)] dark:bg-[var(--accent-lime)]"
                            : "bg-[var(--border-hover)]"
                        }`}
                        style={{ height: `${h}%` }}
                        animate={
                          isRecording && !reducedMotion
                            ? { scaleY: [0.45, 1.15, 0.55] }
                            : { scaleY: 0.45 }
                        }
                        transition={
                          isRecording && !reducedMotion
                            ? {
                                duration: 0.9 + (i % 4) * 0.18,
                                repeat: Infinity,
                                ease: "easeInOut",
                                delay: i * 0.04,
                              }
                            : { duration: 0.2 }
                        }
                      />
                    ))}
                  </div>
                </div>

                {/* Editable Transcript Field */}
                <div className="border border-[var(--border)] bg-[var(--bg-primary)] p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>Transcript (editable before saving)</span>
                    {voiceTranscript && (
                      <span className="font-mono text-[var(--text-primary)]">
                        {voiceTranscript.trim().split(/\s+/).filter(Boolean).length}{" "}
                        words
                      </span>
                    )}
                  </div>
                  <textarea
                    id="wf-capture-voice-transcript"
                    name="voiceTranscript"
                    rows={6}
                    aria-label={tc.voicePlaceholder}
                    value={voiceTranscript}
                    onChange={(e) => setVoiceTranscript(e.target.value)}
                    placeholder={tc.voicePlaceholder}
                    className="w-full bg-transparent text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveVoiceMemo}
                    disabled={isProcessing || !voiceTranscript.trim()}
                    className="h-10 px-6 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    {isProcessing && (
                      <RefreshCw
                        className="w-3.5 h-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isProcessing ? tc.processing : tc.saveVoiceBtn}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* RIGHT 5 COLUMNS: Recent Captures & Chrome MV3 Extension Companion */}
        <aside className="lg:col-span-5 py-8 sm:py-10 lg:pl-10 space-y-10 border-t lg:border-t-0 border-[var(--border)]">
          {/* Recent Captured Clips */}
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-xl font-normal text-[var(--text-primary)]">
                {tc.recentHeading}
              </h2>
              <button
                type="button"
                onClick={() => router.push("/notes")}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 underline underline-offset-4 cursor-pointer"
              >
                <span>{tc.openInNotes}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {recentCaptures.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 border-y border-[var(--border)]">
                {tc.noCaptures}
              </p>
            ) : (
              <div className="border-t border-b border-[var(--border)] divide-y divide-[var(--border)]/70">
                {recentCaptures.map((clip) => (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => {
                      setActiveNoteId(clip.id);
                      router.push("/notes");
                    }}
                    className="w-full text-left py-4 px-2 -mx-2 hover:bg-[var(--bg-secondary)]/55 transition-colors cursor-pointer group space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-serif text-base text-[var(--text-primary)] line-clamp-1 group-hover:underline underline-offset-4">
                        {clip.title}
                      </h3>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                        {clip.aiLatencyMs ? `${clip.aiLatencyMs} ms` : "local"}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {clip.summary || clip.plainText}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] font-mono text-[var(--text-muted)]">
                      <span className="truncate">
                        {clip.tags
                          .slice(0, 3)
                          .map((t) => `#${t}`)
                          .join("  ")}
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:opacity-100 group-hover:text-[var(--text-primary)] transition-all"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chrome MV3 Extension Companion */}
          <div className="pt-8 border-t border-[var(--border)] space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-xl font-normal text-[var(--text-primary)]">
                Chrome MV3 Extension
              </h2>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                apps/extension
              </span>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Clip highlighted passages and exact source URLs from any tab with one click — stored directly in your local browser vault.
            </p>

            <ol className="space-y-2 text-xs text-[var(--text-secondary)] pl-4 list-decimal">
              <li>
                Open{" "}
                <code className="font-mono text-[var(--text-primary)]">
                  chrome://extensions
                </code>{" "}
                and enable Developer mode.
              </li>
              <li>
                Extract the package and click{" "}
                <span className="text-[var(--text-primary)]">Load unpacked</span>.
              </li>
              <li>
                Select the{" "}
                <code className="font-mono text-[var(--text-primary)]">
                  apps/extension
                </code>{" "}
                folder and click Sync Extension Clips above.
              </li>
            </ol>

            <div className="pt-2">
              <a
                href="/braindrop-extension.zip"
                download
                className="h-10 px-4 border border-[var(--border)] hover:border-[var(--text-primary)] text-sm font-medium text-[var(--text-primary)] transition-colors inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Extension (.zip)</span>
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
