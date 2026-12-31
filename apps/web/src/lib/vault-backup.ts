import { buildStoreZipArchive, type ZipFileEntry } from "@braindrop/core";
import type { NoteStoreItem, TrashedNoteItem } from "@/stores/notes-store";
import type {
  FlashcardItem,
  TrashedFlashcardItem,
} from "@/stores/flashcards-store";
import type { TelemetryAuditEntry } from "@/stores/telemetry-store";
import { buildTelemetryAuditCsv } from "@/stores/telemetry-store";

export interface VaultBackupSnapshot {
  app: "BrainDrop AI";
  schemaVersion: 1;
  exportedAt: string;
  notes: NoteStoreItem[];
  trashedNotes: TrashedNoteItem[];
  cards: FlashcardItem[];
  trashedCards: TrashedFlashcardItem[];
  telemetry: TelemetryAuditEntry[];
}

export function buildVaultBackupSnapshot(params: {
  notes: NoteStoreItem[];
  trashedNotes: TrashedNoteItem[];
  cards: FlashcardItem[];
  trashedCards: TrashedFlashcardItem[];
  telemetry: TelemetryAuditEntry[];
}): VaultBackupSnapshot {
  return {
    app: "BrainDrop AI",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    notes: params.notes,
    trashedNotes: params.trashedNotes,
    cards: params.cards,
    trashedCards: params.trashedCards,
    telemetry: params.telemetry,
  };
}

function slugifyFileName(raw: string, fallback: string): string {
  const clean = (raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return clean || fallback;
}

/**
 * Builds a complete multi-file Markdown + JSON + CSV portable vault archive (.zip).
 */
export function buildVaultZipArchive(snapshot: VaultBackupSnapshot): Uint8Array {
  const files: ZipFileEntry[] = [];

  // 1. Individual Obsidian-compatible Markdown files per note
  snapshot.notes.forEach((note, idx) => {
    const slug = slugifyFileName(note.title, `note-${idx + 1}`);
    const fileName = `notes/${String(idx + 1).padStart(2, "0")}-${slug}.md`;
    const frontmatter = [
      "---",
      `id: "${note.id}"`,
      `title: "${(note.title || "Untitled Note").replace(/"/g, '\\"')}"`,
      `type: "${note.isClip ? "web_clip" : "note"}"`,
      `tags: [${(note.tags || []).map((t) => `"${t}"`).join(", ")}]`,
      `created_at: "${note.createdAt}"`,
      `updated_at: "${note.updatedAt}"`,
      ...(note.sourceUrl ? [`source_url: "${note.sourceUrl}"`] : []),
      `ai_tier: "${note.aiMode || "on-device"}"`,
      "---",
      "",
    ].join("\n");

    files.push({
      path: fileName,
      content: `${frontmatter}${note.content || note.plainText || ""}\n`,
    });
  });

  // 2. Leitner Flashcard Deck Markdown
  if (snapshot.cards.length > 0) {
    const deckLines = [
      "# BrainDrop AI — Leitner Spaced Repetition Deck",
      "",
      `Exported: ${snapshot.exportedAt}`,
      `Total Cards: ${snapshot.cards.length}`,
      "",
      "---",
      "",
    ];
    snapshot.cards.forEach((card, idx) => {
      deckLines.push(
        `## ${idx + 1}. [${card.topic}] (Box ${card.box} · ${card.difficulty})`,
        "",
        `**Q:** ${card.question}`,
        "",
        `**A:** ${card.answer}`,
        "",
        "---",
        ""
      );
    });
    files.push({
      path: "flashcards/leitner-deck.md",
      content: deckLines.join("\n"),
    });
  }

  // 3. Hybrid Telemetry CSV
  files.push({
    path: "telemetry/hybrid-audit.csv",
    content: buildTelemetryAuditCsv(snapshot.telemetry, snapshot.notes),
  });

  // 4. Lossless JSON Snapshot for 1-click Restore
  files.push({
    path: "braindrop-vault-backup.json",
    content: JSON.stringify(snapshot, null, 2),
  });

  // 5. Root Index README
  files.push({
    path: "README.md",
    content: `# BrainDrop AI — Portable Sovereign Vault Archive\n\n- Exported: ${snapshot.exportedAt}\n- Notes: ${snapshot.notes.length}\n- Leitner Flashcards: ${snapshot.cards.length}\n- Telemetry Audit Rows: ${snapshot.telemetry.length + snapshot.notes.length}\n\nTo restore this vault in BrainDrop AI on any device, import \`braindrop-vault-backup.json\` from **Dashboard → Import Backup**.\n`,
  });

  return buildStoreZipArchive(files);
}

export type ParsedImportPayload =
  | {
      kind: "full-backup";
      notes: NoteStoreItem[];
      trashedNotes: TrashedNoteItem[];
      cards: FlashcardItem[];
      trashedCards: TrashedFlashcardItem[];
      telemetry: TelemetryAuditEntry[];
    }
  | {
      kind: "single-markdown";
      title: string;
      content: string;
    };

function normalizeImportedNote(raw: any, index: number): NoteStoreItem | null {
  if (!raw || typeof raw !== "object") return null;
  const content =
    typeof raw.content === "string"
      ? raw.content
      : typeof raw.plainText === "string"
        ? raw.plainText
        : "";
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : `Imported Note ${index + 1}`;
  if (!content && !title) return null;

  const nowIso = new Date().toISOString();
  return {
    id:
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : `imported-note-${Date.now()}-${index}`,
    title,
    content,
    plainText:
      typeof raw.plainText === "string"
        ? raw.plainText
        : content.replace(/#+\s/g, "").replace(/[`*_[\]]/g, "").trim(),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t: unknown) => String(t).toLowerCase()).slice(0, 12)
      : ["imported"],
    isClip: Boolean(raw.isClip),
    sourceUrl: typeof raw.sourceUrl === "string" ? raw.sourceUrl : undefined,
    sourceTitle:
      typeof raw.sourceTitle === "string" ? raw.sourceTitle : undefined,
    linkedNoteIds: Array.isArray(raw.linkedNoteIds)
      ? raw.linkedNoteIds.map((id: unknown) => String(id))
      : [],
    summary: typeof raw.summary === "string" ? raw.summary : "",
    aiProcessed: Boolean(raw.aiProcessed),
    aiMode:
      raw.aiMode === "cloud" || raw.aiMode === "simulated"
        ? raw.aiMode
        : "on-device",
    aiLatencyMs:
      typeof raw.aiLatencyMs === "number" ? raw.aiLatencyMs : 35,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : nowIso,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : nowIso,
    userId: "local-user",
  };
}

function normalizeImportedCard(raw: any, index: number): FlashcardItem | null {
  if (!raw || typeof raw !== "object") return null;
  if (typeof raw.question !== "string" || typeof raw.answer !== "string") {
    return null;
  }
  const boxVal = raw.box === 2 || raw.box === 3 ? raw.box : 1;
  const diffVal =
    raw.difficulty === "medium" || raw.difficulty === "hard"
      ? raw.difficulty
      : "easy";

  return {
    id:
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : `imported-card-${Date.now()}-${index}`,
    noteId: typeof raw.noteId === "string" ? raw.noteId : "imported",
    topic:
      typeof raw.topic === "string" && raw.topic.trim()
        ? raw.topic.trim()
        : "General",
    question: raw.question.trim(),
    answer: raw.answer.trim(),
    difficulty: diffVal,
    box: boxVal,
    reviewsCount:
      typeof raw.reviewsCount === "number" ? raw.reviewsCount : 0,
    lastReviewedAt:
      typeof raw.lastReviewedAt === "string" ? raw.lastReviewedAt : undefined,
    nextReviewAt:
      typeof raw.nextReviewAt === "string" ? raw.nextReviewAt : undefined,
    createdAt:
      typeof raw.createdAt === "string"
        ? raw.createdAt
        : new Date().toISOString(),
  };
}

/**
 * Parses and validates an uploaded .json vault snapshot or .md Markdown manuscript.
 */
export function parseVaultImportText(
  fileName: string,
  rawText: string
): ParsedImportPayload {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Selected backup file is empty.");
  }

  const lowerName = fileName.toLowerCase();
  const looksLikeJson =
    lowerName.endsWith(".json") ||
    (trimmed.startsWith("{") && trimmed.endsWith("}"));

  if (looksLikeJson) {
    let parsed: any;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("Invalid JSON backup format.");
    }

    const rawNotes = Array.isArray(parsed?.notes)
      ? parsed.notes
      : Array.isArray(parsed?.state?.notes)
        ? parsed.state.notes
        : null;

    if (!rawNotes) {
      throw new Error("JSON file does not contain a valid BrainDrop notes array.");
    }

    const notes = rawNotes
      .map((item: any, idx: number) => normalizeImportedNote(item, idx))
      .filter((n: NoteStoreItem | null): n is NoteStoreItem => n !== null);

    const trashedNotes = (Array.isArray(parsed?.trashedNotes)
      ? parsed.trashedNotes
      : []
    )
      .map((item: any, idx: number) => {
        const base = normalizeImportedNote(item, idx);
        if (!base) return null;
        return {
          ...base,
          deletedAt:
            typeof item.deletedAt === "string"
              ? item.deletedAt
              : new Date().toISOString(),
        };
      })
      .filter((n: TrashedNoteItem | null): n is TrashedNoteItem => n !== null);

    const cards = (Array.isArray(parsed?.cards) ? parsed.cards : [])
      .map((item: any, idx: number) => normalizeImportedCard(item, idx))
      .filter((c: FlashcardItem | null): c is FlashcardItem => c !== null);

    const trashedCards = (Array.isArray(parsed?.trashedCards)
      ? parsed.trashedCards
      : []
    )
      .map((item: any, idx: number) => {
        const base = normalizeImportedCard(item, idx);
        if (!base) return null;
        return {
          ...base,
          deletedAt:
            typeof item.deletedAt === "string"
              ? item.deletedAt
              : new Date().toISOString(),
        };
      })
      .filter(
        (c: TrashedFlashcardItem | null): c is TrashedFlashcardItem =>
          c !== null
      );

    const telemetry: TelemetryAuditEntry[] = Array.isArray(parsed?.telemetry)
      ? parsed.telemetry.slice(0, 250)
      : [];

    if (notes.length === 0 && cards.length === 0) {
      throw new Error("Backup file contains 0 valid notes or flashcards.");
    }

    return {
      kind: "full-backup",
      notes,
      trashedNotes,
      cards,
      trashedCards,
      telemetry,
    };
  }

  // Markdown manuscript import (.md / .txt)
  const headingMatch = trimmed.match(/^#\s+(.+)$/m);
  const derivedTitle =
    headingMatch?.[1]?.trim() ||
    fileName.replace(/\.(md|markdown|txt)$/i, "").replace(/[-_]+/g, " ").trim() ||
    "Imported Manuscript";

  return {
    kind: "single-markdown",
    title: derivedTitle,
    content: trimmed,
  };
}
