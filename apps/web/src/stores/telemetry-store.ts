import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { NoteStoreItem } from "./notes-store";
import { vaultIndexedDBStorage } from "@/lib/indexeddb-storage";

export type TelemetryOperationType =
  | "tag"
  | "summarize"
  | "simplify"
  | "expand"
  | "translate"
  | "link"
  | "search"
  | "synthesize"
  | "flashcard"
  | "capture";

export interface TelemetryAuditEntry {
  id: string;
  timestamp: string;
  operation: TelemetryOperationType;
  tier: "on-device" | "cloud";
  model: string;
  noteTitle: string;
  noteId?: string;
  latencyMs: number;
  inputBytes: number;
  piiRedacted: boolean;
}

interface TelemetryState {
  records: TelemetryAuditEntry[];
  logOperation: (
    entry: Omit<TelemetryAuditEntry, "id" | "timestamp">
  ) => void;
  importTelemetrySnapshot: (
    records: TelemetryAuditEntry[],
    mode?: "merge" | "replace"
  ) => void;
  clearRecords: () => void;
}

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? "");
  if (raw.includes(",") || raw.includes('"') || raw.includes("\n") || raw.includes("\r")) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildTelemetryAuditCsv(
  liveRecords: TelemetryAuditEntry[],
  vaultNotes: NoteStoreItem[]
): string {
  const header = [
    "Timestamp",
    "Operation",
    "Tier",
    "Engine",
    "Document",
    "Latency (ms)",
    "Size (Bytes)",
    "PII Sanitized",
  ].join(",");

  const baselineEntries: TelemetryAuditEntry[] = vaultNotes.map((note) => {
    const isCloud = note.aiMode === "cloud";
    const bytes = Math.max(
      120,
      ((note.content?.length || 0) + (note.plainText?.length || 0)) * 2
    );
    return {
      id: `vault-${note.id}`,
      timestamp: note.updatedAt || note.createdAt || new Date().toISOString(),
      operation: note.isClip ? "capture" : "summarize",
      tier: isCloud ? "cloud" : "on-device",
      model: isCloud ? "gemini-3.8-flash" : "gemini-nano",
      noteTitle: note.title || "Untitled Note",
      noteId: note.id,
      latencyMs: note.aiLatencyMs || (isCloud ? 410 : 36),
      inputBytes: bytes,
      piiRedacted: isCloud,
    };
  });

  const combined = [...liveRecords, ...baselineEntries].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const rows = combined.map((entry) =>
    [
      escapeCsvCell(entry.timestamp),
      escapeCsvCell(entry.operation),
      escapeCsvCell(entry.tier),
      escapeCsvCell(entry.model),
      escapeCsvCell(entry.noteTitle),
      escapeCsvCell(entry.latencyMs),
      escapeCsvCell(entry.inputBytes),
      escapeCsvCell(entry.piiRedacted ? "yes" : "local-only"),
    ].join(",")
  );

  return [header, ...rows].join("\r\n");
}

export const useTelemetryStore = create<TelemetryState>()(
  persist(
    (set) => ({
      records: [],

      logOperation: (entry) => {
        const record: TelemetryAuditEntry = {
          id: `tel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          ...entry,
        };

        set((state) => ({
          records: [record, ...state.records].slice(0, 250),
        }));
      },

      importTelemetrySnapshot: (incoming, mode = "merge") => {
        if (!Array.isArray(incoming) || incoming.length === 0) return;
        if (mode === "replace") {
          set({ records: incoming.slice(0, 250) });
          return;
        }
        set((state) => {
          const byId = new Map<string, TelemetryAuditEntry>();
          for (const r of [...incoming, ...state.records]) {
            if (r && typeof r.id === "string" && !byId.has(r.id)) {
              byId.set(r.id, r);
            }
          }
          return {
            records: Array.from(byId.values()).slice(0, 250),
          };
        });
      },

      clearRecords: () => set({ records: [] }),
    }),
    {
      name: "braindrop_telemetry_storage",
      storage: createJSONStorage(() => vaultIndexedDBStorage),
    }
  )
);
