import type { NoteStoreItem } from "@/stores/notes-store";
import { useTelemetryStore } from "@/stores/telemetry-store";

export interface SemanticMatch {
  noteId: string;
  score: number; // 0.00 - 0.99
  matchKind: "exact" | "semantic";
  engine: "nano" | "local-index";
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "how",
  "what",
  "why",
  "when",
  "where",
  "do",
  "does",
  "is",
  "are",
  "be",
  "by",
  "from",
  "into",
  "about",
  "can",
  "my",
  "i",
]);

/**
 * Curated conceptual clusters enabling zero-network semantic recall across
 * privacy/security, local AI, spaced memory, graph physics, web architecture, and systems UX.
 */
const CONCEPT_CLUSTERS: string[][] = [
  [
    "privacy",
    "private",
    "secret",
    "secrets",
    "leak",
    "leaking",
    "leakage",
    "zero-leak",
    "credential",
    "credentials",
    "password",
    "token",
    "api",
    "key",
    "pii",
    "redact",
    "redaction",
    "sanitize",
    "sanitization",
    "sanitizer",
    "mask",
    "masking",
    "regex",
    "security",
    "sovereign",
    "nik",
    "ssn",
    "email",
  ],
  [
    "local",
    "on-device",
    "offline",
    "nano",
    "gemini",
    "browser",
    "client",
    "client-side",
    "window.ai",
    "prompt",
    "webgpu",
    "silicon",
    "hardware",
    "wasm",
    "sovereignty",
  ],
  [
    "memory",
    "remember",
    "recall",
    "forget",
    "forgetting",
    "ebbinghaus",
    "spaced",
    "repetition",
    "leitner",
    "flashcard",
    "flashcards",
    "study",
    "retention",
    "interval",
    "box",
    "mastery",
    "learning",
    "cognitive",
  ],
  [
    "graph",
    "constellation",
    "network",
    "node",
    "nodes",
    "edge",
    "edges",
    "link",
    "links",
    "cluster",
    "force",
    "force-directed",
    "physics",
    "coulomb",
    "hooke",
    "spring",
    "repulsion",
    "orbit",
    "radial",
    "visualization",
    "canvas",
  ],
  [
    "speed",
    "fast",
    "latency",
    "millisecond",
    "ms",
    "60fps",
    "fps",
    "performance",
    "instant",
    "zero-latency",
    "benchmark",
    "throughput",
  ],
  [
    "build",
    "cache",
    "caching",
    "monorepo",
    "turborepo",
    "pipeline",
    "hash",
    "hashing",
    "compile",
    "devops",
    "ci",
    "bundle",
  ],
  [
    "react",
    "nextjs",
    "server",
    "rsc",
    "island",
    "islands",
    "hydration",
    "serialization",
    "component",
    "components",
    "ssr",
    "streaming",
  ],
  [
    "extension",
    "mv3",
    "manifest",
    "sidepanel",
    "panel",
    "clip",
    "clipper",
    "capture",
    "bookmark",
    "service-worker",
    "chrome",
    "context-menu",
  ],
  [
    "hybrid",
    "fallback",
    "cloud",
    "flash",
    "firebase",
    "router",
    "routing",
    "orchestration",
    "synthesis",
    "synthesize",
    "telemetry",
  ],
  [
    "storage",
    "database",
    "indexeddb",
    "localstorage",
    "persist",
    "persistence",
    "vault",
    "markdown",
    "export",
    "pwa",
  ],
  [
    "voice",
    "audio",
    "speech",
    "dictation",
    "microphone",
    "transcript",
    "memo",
  ],
  [
    "editorial",
    "typography",
    "serif",
    "design",
    "minimal",
    "hierarchy",
    "reading",
    "manuscript",
    "ux",
    "accessibility",
  ],
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.+-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function stemToken(token: string): string {
  if (token.length > 6 && token.endsWith("ing")) return token.slice(0, -3);
  if (token.length > 6 && token.endsWith("tion")) return token.slice(0, -4);
  if (token.length > 5 && token.endsWith("ed")) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith("es")) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith("s")) return token.slice(0, -1);
  return token;
}

function scoreNotesLocally(
  rawQuery: string,
  notes: NoteStoreItem[]
): SemanticMatch[] {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return [];

  const queryTokens = tokenize(trimmed);
  const queryStems = queryTokens.map(stemToken);

  // Build weighted conceptual expansion vector
  const expandedTerms = new Map<string, number>();
  for (const qt of queryTokens) {
    expandedTerms.set(qt, 1.0);
    expandedTerms.set(stemToken(qt), 0.9);
  }

  for (const cluster of CONCEPT_CLUSTERS) {
    const clusterHit = queryTokens.some((qt) => {
      const qStem = stemToken(qt);
      return cluster.some(
        (term) =>
          term === qt ||
          term.startsWith(qStem) ||
          (qStem.length >= 4 && stemToken(term) === qStem)
      );
    });

    if (clusterHit) {
      for (const related of cluster) {
        if (!expandedTerms.has(related)) {
          expandedTerms.set(related, 0.64);
        }
      }
    }
  }

  const results: SemanticMatch[] = [];

  for (const note of notes) {
    const titleLower = (note.title || "").toLowerCase();
    const contentLower = (note.content || note.plainText || "").toLowerCase();
    const summaryLower = (note.summary || "").toLowerCase();
    const tagsLower = (note.tags || []).map((t) => t.toLowerCase());

    const isExact =
      titleLower.includes(trimmed) ||
      contentLower.includes(trimmed) ||
      tagsLower.some((t) => t.includes(trimmed));

    if (isExact) {
      const titleBoost = titleLower.includes(trimmed) ? 0.98 : 0.93;
      results.push({
        noteId: note.id,
        score: titleBoost,
        matchKind: "exact",
        engine: "local-index",
      });
      continue;
    }

    if (queryTokens.length === 0) continue;

    const noteCorpus = `${titleLower} ${tagsLower.join(" ")} ${summaryLower} ${contentLower}`;
    const noteTokens = new Set(tokenize(noteCorpus));
    const noteStems = new Set(Array.from(noteTokens).map(stemToken));

    let rawAffinity = 0;
    let directStemHits = 0;
    let conceptClusterHits = 0;

    for (const qStem of queryStems) {
      if (qStem.length >= 3 && noteStems.has(qStem)) {
        directStemHits += 1;
      }
    }

    expandedTerms.forEach((weight, term) => {
      const tStem = stemToken(term);
      if (titleLower.includes(term)) {
        rawAffinity += weight * 1.55;
        if (weight < 0.9) conceptClusterHits += 1;
      } else if (tagsLower.some((tag) => tag.includes(term) || stemToken(tag) === tStem)) {
        rawAffinity += weight * 1.45;
        if (weight < 0.9) conceptClusterHits += 1;
      } else if (summaryLower.includes(term)) {
        rawAffinity += weight * 1.15;
        if (weight < 0.9) conceptClusterHits += 1;
      } else if (noteTokens.has(term) || (tStem.length >= 4 && noteStems.has(tStem))) {
        rawAffinity += weight * 0.85;
        if (weight < 0.9) conceptClusterHits += 1;
      }
    });

    const denominator = Math.max(2.2, queryTokens.length * 2.1);
    const normalized = rawAffinity / denominator;

    if (normalized >= 0.28 || directStemHits >= 1 || conceptClusterHits >= 2) {
      const calibrated = Math.min(
        0.95,
        Math.max(0.62, 0.58 + Math.min(0.37, normalized * 0.28))
      );
      results.push({
        noteId: note.id,
        score: Number(calibrated.toFixed(2)),
        matchKind: "semantic",
        engine: "local-index",
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

let lastLoggedSearchQuery = "";

/**
 * Ranks vault notes using Chrome Built-in Gemini Nano when available,
 * seamlessly backed by deterministic local conceptual-cluster scoring.
 */
export async function rankNotesSemantically(
  query: string,
  notes: NoteStoreItem[],
  options?: { logTelemetry?: boolean }
): Promise<SemanticMatch[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2 || notes.length === 0) return [];

  const startMs = performance.now();
  const baseline = scoreNotesLocally(trimmed, notes);
  let usedNano = false;

  const winAi = typeof window !== "undefined" ? (window as any).ai : null;
  const globalLm =
    typeof self !== "undefined" ? (self as any).LanguageModel : null;
  const lmFactory = winAi?.languageModel || globalLm;

  if (lmFactory?.create && notes.length <= 25) {
    try {
      const nanoPromise = (async () => {
        const session = await lmFactory.create();
        const catalog = notes
          .map(
            (n) =>
              `${n.id}: ${n.title} [${n.tags.join(", ")}] - ${(n.summary || n.plainText || "").slice(0, 110)}`
          )
          .join("\n");
        const prompt = `Given the search query "${trimmed}", return a JSON array of matching note IDs with relevance scores (0.60 to 0.96), e.g. [{"id":"note-1","score":0.91}]. Only include conceptually relevant notes. Output JSON only.\n\nNotes:\n${catalog}`;
        const raw = await session.prompt(prompt);
        session.destroy?.();
        const cleanJson = raw.replace(/```json|```/g, "").trim();
        return JSON.parse(cleanJson) as Array<{ id: string; score: number }>;
      })();

      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 850)
      );

      const nanoRanked = await Promise.race([nanoPromise, timeoutPromise]);
      if (Array.isArray(nanoRanked) && nanoRanked.length > 0) {
        usedNano = true;
        const byId = new Map<string, SemanticMatch>(
          baseline.map((m) => [m.noteId, { ...m, engine: "nano" }])
        );

        for (const item of nanoRanked) {
          if (!item?.id || typeof item.score !== "number") continue;
          const noteExists = notes.some((n) => n.id === item.id);
          if (!noteExists) continue;
          const existing = byId.get(item.id);
          if (existing?.matchKind === "exact") continue;

          const clamped = Math.min(0.96, Math.max(0.62, item.score));
          byId.set(item.id, {
            noteId: item.id,
            score: existing ? Math.max(existing.score, clamped) : clamped,
            matchKind: "semantic",
            engine: "nano",
          });
        }

        const merged = Array.from(byId.values()).sort(
          (a, b) => b.score - a.score
        );
        logSearchOnce(trimmed, notes.length, startMs, true, options?.logTelemetry);
        return merged;
      }
    } catch {
      // Fall back cleanly to baseline local conceptual scorer
    }
  }

  logSearchOnce(
    trimmed,
    notes.length,
    startMs,
    usedNano,
    options?.logTelemetry
  );
  return baseline;
}

function logSearchOnce(
  trimmedQuery: string,
  noteCount: number,
  startMs: number,
  usedNano: boolean,
  shouldLog = true
) {
  if (!shouldLog) return;
  if (trimmedQuery.length < 3 || trimmedQuery === lastLoggedSearchQuery) return;
  lastLoggedSearchQuery = trimmedQuery;

  const latencyMs = Math.max(12, Math.round(performance.now() - startMs));
  useTelemetryStore.getState().logOperation({
    operation: "search",
    tier: "on-device",
    model: usedNano ? "gemini-nano" : "local-semantic-index",
    noteTitle: `Semantic Query: "${trimmedQuery.slice(0, 42)}"`,
    latencyMs,
    inputBytes: trimmedQuery.length * 2 + noteCount * 64,
    piiRedacted: false,
  });
}
