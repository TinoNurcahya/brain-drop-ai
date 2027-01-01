/**
 * BrainDrop AI — Zero-Dependency Upstash Redis REST Pipeline Client
 * Uses native fetch() with a tight 1.5s timeout so optional global rate limiting,
 * daily cloud budget caps, and /api/clips relay storage never stall user requests.
 */

interface UpstashPipelineItem<T = unknown> {
  result?: T;
  error?: string;
}

function getUpstashCredentials(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token || !url.startsWith("https://")) {
    return null;
  }
  return { url, token };
}

export function isUpstashConfigured(): boolean {
  return getUpstashCredentials() !== null;
}

async function runUpstashPipeline(
  commands: Array<Array<string | number>>
): Promise<Array<UpstashPipelineItem> | null> {
  const creds = getUpstashCredentials();
  if (!creds) return null;

  try {
    const response = await fetch(`${creds.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${creds.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as Array<UpstashPipelineItem>;
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Atomically increments a counter key in Upstash Redis and sets its TTL when first created.
 * Returns null if Upstash is unconfigured or unreachable so callers fall back to memory.
 */
export async function redisIncrWithExpiry(
  key: string,
  ttlSeconds: number
): Promise<number | null> {
  const res = await runUpstashPipeline([
    ["INCR", key],
    ["TTL", key],
  ]);
  if (!res || typeof res[0]?.result !== "number") {
    return null;
  }

  const count = res[0].result;
  const currentTtl = typeof res[1]?.result === "number" ? res[1].result : -1;

  if (count === 1 || currentTtl < 0) {
    void runUpstashPipeline([["EXPIRE", key, ttlSeconds]]);
  }

  return count;
}

export async function redisGetJson<T>(key: string): Promise<T | null> {
  const res = await runUpstashPipeline([["GET", key]]);
  const raw = res?.[0]?.result;
  if (typeof raw !== "string" || !raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function redisSetJson(
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<boolean> {
  const serialized = JSON.stringify(value);
  const res = await runUpstashPipeline([
    ["SET", key, serialized, "EX", ttlSeconds],
  ]);
  return Boolean(res && res[0]?.result === "OK");
}
