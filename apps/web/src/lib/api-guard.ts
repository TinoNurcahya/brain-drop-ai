import { NextRequest, NextResponse } from "next/server";
import { redisIncrWithExpiry } from "./upstash-rest";

export const MAX_AI_CONTENT_CHARS = 32_000;
export const MAX_SYNTHESIS_NOTES = 12;

interface RateBucket {
  timestamps: number[];
}

interface DailyBudgetCounter {
  utcDate: string;
  count: number;
}

const rateBuckets = new Map<string, RateBucket>();
let lastPruneMs = 0;
let memoryDailyBudget: DailyBudgetCounter = {
  utcDate: "",
  count: 0,
};

export function resetApiGuardStateForTests(): void {
  rateBuckets.clear();
  lastPruneMs = 0;
  memoryDailyBudget = { utcDate: "", count: 0 };
}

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

function build429Response(limit: number, retryAfterSec: number): NextResponse {
  const safeRetry = Math.max(1, retryAfterSec);
  return NextResponse.json(
    {
      error: `Rate limit exceeded (${limit} requests/min). Please retry in ${safeRetry}s.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(safeRetry),
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": "0",
      },
    }
  );
}

/**
 * Hybrid per-IP rate limiter for AI and scraper API endpoints.
 * Uses Upstash Redis REST globally when configured, falling back seamlessly to in-memory sliding windows.
 */
export async function enforceRateLimit(
  req: NextRequest,
  routeKey: string,
  customLimitPerMin?: number
): Promise<NextResponse | null> {
  const configured = Number.parseInt(
    process.env.AI_RATE_LIMIT_PER_MINUTE || "24",
    10
  );
  const limit =
    customLimitPerMin ??
    (Number.isFinite(configured) && configured > 0 ? configured : 24);
  const windowMs = 60_000;
  const nowMs = Date.now();
  const clientIp = extractClientIp(req);

  // 1. Distributed Upstash Redis fixed-minute bucket (when configured)
  const epochMinute = Math.floor(nowMs / windowMs);
  const redisKey = `bd:rl:${routeKey}:${clientIp}:${epochMinute}`;
  const redisCount = await redisIncrWithExpiry(redisKey, 70);

  if (redisCount !== null) {
    if (redisCount > limit) {
      const elapsedInMinuteSec = Math.floor((nowMs % windowMs) / 1000);
      return build429Response(limit, Math.max(1, 60 - elapsedInMinuteSec));
    }
    return null;
  }

  // 2. Zero-config in-memory sliding-window fallback
  pruneStaleBuckets(nowMs, windowMs);

  const key = `${routeKey}:${clientIp}`;
  const existing = rateBuckets.get(key) || { timestamps: [] };
  const recent = existing.timestamps.filter((t) => nowMs - t < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (nowMs - oldest)) / 1000)
    );
    return build429Response(limit, retryAfterSec);
  }

  recent.push(nowMs);
  rateBuckets.set(key, { timestamps: recent });
  return null;
}

export interface DailyBudgetStatus {
  allowed: boolean;
  used: number;
  limit: number;
  source: "upstash-redis" | "in-memory";
}

/**
 * Tracks daily Cloud Gemini invocations (UTC day) to safeguard API quota.
 * When exhausted, callers skip outbound Gemini requests and degrade gracefully to local heuristics.
 */
export async function consumeCloudDailyBudget(): Promise<DailyBudgetStatus> {
  const rawLimit = Number.parseInt(
    process.env.AI_DAILY_BUDGET_LIMIT || "250",
    10
  );
  const limit = Number.isFinite(rawLimit) ? rawLimit : 250;

  if (limit <= 0) {
    return { allowed: true, used: 0, limit: 0, source: "in-memory" };
  }

  const utcDate = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const redisKey = `bd:budget:cloud:${utcDate}`;
  const redisUsed = await redisIncrWithExpiry(redisKey, 90_000);

  if (redisUsed !== null) {
    return {
      allowed: redisUsed <= limit,
      used: redisUsed,
      limit,
      source: "upstash-redis",
    };
  }

  if (memoryDailyBudget.utcDate !== utcDate) {
    memoryDailyBudget = { utcDate, count: 0 };
  }
  memoryDailyBudget.count += 1;

  return {
    allowed: memoryDailyBudget.count <= limit,
    used: memoryDailyBudget.count,
    limit,
    source: "in-memory",
  };
}
