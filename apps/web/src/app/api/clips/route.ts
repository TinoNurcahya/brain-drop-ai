import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-guard";

export interface ClipItem {
  id: string;
  text: string;
  sourceUrl?: string;
  sourceTitle: string;
  tags: string[];
  summary?: string;
  createdAt: string;
}

const PUBLIC_SEED_CLIPS: ClipItem[] = [
  {
    id: "clip-seed-1",
    text: "Chrome Built-in AI Prompt API enables zero-roundtrip inference directly inside browser service workers and client pages with Gemini Nano.",
    sourceUrl: "https://developer.chrome.com/docs/ai/built-in",
    sourceTitle: "Chrome Built-in AI Documentation",
    tags: ["chrome-ai", "gemini-nano", "api"],
    summary: "Built-in AI prompt API execution details for client pages.",
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "clip-seed-2",
    text: "Firebase AI Logic provides dynamic hybrid routing, falling back to Gemini 3.8 Flash whenever token windows or reasoning complexity exceed on-device constraints.",
    sourceUrl: "https://firebase.google.com/docs/ai",
    sourceTitle: "Firebase AI Logic Overview",
    tags: ["firebase", "hybrid-ai", "gemini-flash"],
    summary: "Dynamic hybrid inference switching between device and cloud models.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
];

interface VaultRelaySlot {
  clips: ClipItem[];
  updatedAtMs: number;
}

// Per-vault isolated relay map keyed strictly by X-Vault-Token (never shared across visitors)
const isolatedVaultBuffers = new Map<string, VaultRelaySlot>();
const SLOT_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MAX_CLIPS_PER_VAULT = 50;
const MAX_CLIP_TEXT_CHARS = 16_000;

function pruneExpiredSlots() {
  const now = Date.now();
  for (const [token, slot] of isolatedVaultBuffers.entries()) {
    if (now - slot.updatedAtMs > SLOT_TTL_MS) {
      isolatedVaultBuffers.delete(token);
    }
  }
}

function getValidatedVaultToken(req: NextRequest): string | null {
  const raw = req.headers.get("x-vault-token")?.trim();
  if (!raw || raw.length < 16 || raw.length > 128) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  return raw;
}

function buildCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const isAllowedOrigin =
    origin.startsWith("chrome-extension://") ||
    origin === "https://brain.tinonurcahya.dev" ||
    origin === (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/+$/, "") ||
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:");

  return {
    "Access-Control-Allow-Origin": isAllowedOrigin ? origin : "https://brain.tinonurcahya.dev",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Vault-Token",
    Vary: "Origin",
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(req),
  });
}

export async function POST(request: NextRequest) {
  const corsHeaders = buildCorsHeaders(request);
  const rateLimited = enforceRateLimit(request, "clips-post", 30);
  if (rateLimited) return rateLimited;

  try {
    const vaultToken = getValidatedVaultToken(request);
    if (!vaultToken) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Missing X-Vault-Token. Open BrainDrop in your browser once to pair the extension privately.",
        },
        { status: 401, headers: corsHeaders }
      );
    }

    const body = await request.json();

    if (!body.text || typeof body.text !== "string") {
      return NextResponse.json(
        { error: "Clip text is required." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (body.text.length > MAX_CLIP_TEXT_CHARS) {
      return NextResponse.json(
        { error: `Clip exceeds ${MAX_CLIP_TEXT_CHARS} character limit.` },
        { status: 413, headers: corsHeaders }
      );
    }

    pruneExpiredSlots();

    const clip: ClipItem = {
      id: typeof body.id === "string" && body.id ? body.id : `clip-${Date.now()}`,
      text: body.text.trim(),
      sourceUrl: typeof body.sourceUrl === "string" ? body.sourceUrl.slice(0, 2048) : "",
      sourceTitle:
        typeof body.sourceTitle === "string" && body.sourceTitle.trim()
          ? body.sourceTitle.trim().slice(0, 240)
          : "Web Clip",
      tags: Array.isArray(body.tags)
        ? body.tags.slice(0, 8).map((t: unknown) => String(t))
        : ["web-clip"],
      summary:
        typeof body.summary === "string" && body.summary.trim()
          ? body.summary.trim().slice(0, 400)
          : `${body.text.trim().slice(0, 150)}...`,
      createdAt: new Date().toISOString(),
    };

    const existing = isolatedVaultBuffers.get(vaultToken)?.clips || [];
    const deduped = [clip, ...existing.filter((c) => c.id !== clip.id)].slice(
      0,
      MAX_CLIPS_PER_VAULT
    );

    isolatedVaultBuffers.set(vaultToken, {
      clips: deduped,
      updatedAtMs: Date.now(),
    });

    return NextResponse.json(
      { success: true, clip, total: deduped.length },
      { status: 201, headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to process clip." },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function GET(request: NextRequest) {
  const corsHeaders = buildCorsHeaders(request);
  pruneExpiredSlots();

  const vaultToken = getValidatedVaultToken(request);
  const privateClips = vaultToken
    ? isolatedVaultBuffers.get(vaultToken)?.clips || []
    : [];

  const combined = [...privateClips, ...PUBLIC_SEED_CLIPS];

  return NextResponse.json(
    {
      success: true,
      clips: combined,
      privateCount: privateClips.length,
      total: combined.length,
    },
    { headers: corsHeaders }
  );
}
