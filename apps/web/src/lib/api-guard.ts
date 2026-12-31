import { NextRequest, NextResponse } from "next/server";

export const MAX_AI_CONTENT_CHARS = 32_000;
export const MAX_SYNTHESIS_NOTES = 12;

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();
let lastPruneMs = 0;

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

function pruneStaleBuckets(nowMs: number, windowMs: number) {
  if (nowMs - lastPruneMs < 30_000) return;
  lastPruneMs = nowMs;
  for (const [key, bucket] of rateBuckets.entries()) {
    const active = bucket.timestamps.filter((t) => nowMs - t < windowMs);
    if (active.length === 0) {
      rateBuckets.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
}

/**
 * Sliding-window per-IP rate limiter for AI and scraper API endpoints.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function enforceRateLimit(
  req: NextRequest,
  routeKey: string,
  customLimitPerMin?: number
): NextResponse | null {
  const configured = Number.parseInt(
    process.env.AI_RATE_LIMIT_PER_MINUTE || "24",
    10
  );
  const limit =
    customLimitPerMin ??
    (Number.isFinite(configured) && configured > 0 ? configured : 24);
  const windowMs = 60_000;
  const nowMs = Date.now();

  pruneStaleBuckets(nowMs, windowMs);

  const clientIp = extractClientIp(req);
  const key = `${routeKey}:${clientIp}`;
  const existing = rateBuckets.get(key) || { timestamps: [] };
  const recent = existing.timestamps.filter((t) => nowMs - t < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (nowMs - oldest)) / 1000)
    );
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${limit} requests/min). Please retry in ${retryAfterSec}s.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "X-RateLimit-Limit": String(limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  recent.push(nowMs);
  rateBuckets.set(key, { timestamps: recent });
  return null;
}
