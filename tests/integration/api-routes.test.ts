import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  resetApiGuardStateForTests,
  MAX_AI_CONTENT_CHARS,
} from "../../apps/web/src/lib/api-guard.ts";
import { resetClipsRelayForTests } from "../../apps/web/src/lib/clips-relay.ts";
import {
  GET as getClips,
  POST as postClip,
  OPTIONS as optionsClips,
} from "../../apps/web/src/app/api/clips/route.ts";
import { POST as scrapeUrl } from "../../apps/web/src/app/api/clips/scrape/route.ts";
import { POST as analyzeNote } from "../../apps/web/src/app/api/ai/analyze/route.ts";
import { POST as transformNote } from "../../apps/web/src/app/api/ai/transform/route.ts";

describe("Next.js API Route Security, Isolation & Budget Fallback Integration", () => {
  const savedEnv = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    AI_RATE_LIMIT_PER_MINUTE: process.env.AI_RATE_LIMIT_PER_MINUTE,
    AI_DAILY_BUDGET_LIMIT: process.env.AI_DAILY_BUDGET_LIMIT,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  };
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetApiGuardStateForTests();
    resetClipsRelayForTests();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.GEMINI_API_KEY;
    delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    process.env.AI_RATE_LIMIT_PER_MINUTE = "24";
    process.env.AI_DAILY_BUDGET_LIMIT = "250";
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it("enforces X-Vault-Token isolation and CORS preflight on /api/clips", async () => {
    const preflightReq = new NextRequest("http://localhost:3000/api/clips", {
      method: "OPTIONS",
      headers: { Origin: "chrome-extension://abcdefghijklmnop" },
    });
    const preflightRes = await optionsClips(preflightReq);
    assert.equal(preflightRes.status, 204);
    assert.equal(
      preflightRes.headers.get("access-control-allow-origin"),
      "chrome-extension://abcdefghijklmnop"
    );

    // Reject missing X-Vault-Token
    const unauthReq = new NextRequest("http://localhost:3000/api/clips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Unpaired clip attempt" }),
    });
    const unauthRes = await postClip(unauthReq);
    assert.equal(unauthRes.status, 401);

    // Isolate Vault A clips strictly from Vault B
    const tokenA = "vault_token_alpha_1234567890";
    const tokenB = "vault_token_bravo_0987654321";

    const createAReq = new NextRequest("http://localhost:3000/api/clips", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Vault-Token": tokenA,
      },
      body: JSON.stringify({
        id: "private-clip-a1",
        text: "Confidential research note from User A",
        sourceTitle: "Private Paper A",
      }),
    });
    const createARes = await postClip(createAReq);
    assert.equal(createARes.status, 201);

    const readBReq = new NextRequest("http://localhost:3000/api/clips", {
      method: "GET",
      headers: { "X-Vault-Token": tokenB },
    });
    const readBJson = await (await getClips(readBReq)).json();
    assert.equal(readBJson.privateCount, 0);
    assert.equal(
      readBJson.clips.some((c: { id: string }) => c.id === "private-clip-a1"),
      false
    );

    const readAReq = new NextRequest("http://localhost:3000/api/clips", {
      method: "GET",
      headers: { "X-Vault-Token": tokenA },
    });
    const readAJson = await (await getClips(readAReq)).json();
    assert.equal(readAJson.privateCount, 1);
    assert.equal(readAJson.clips[0].id, "private-clip-a1");
  });

  it("blocks SSRF loopback and cloud metadata targets on /api/clips/scrape with HTTP 400", async () => {
    for (const unsafeUrl of [
      "http://127.0.0.1:3000/api/clips",
      "http://169.254.169.254/latest/meta-data/",
      "file:///etc/passwd",
    ]) {
      const req = new NextRequest("http://localhost:3000/api/clips/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: unsafeUrl }),
      });
      const res = await scrapeUrl(req);
      assert.equal(res.status, 400, `Expected 400 for ${unsafeUrl}`);
    }
  });

  it("enforces payload size limits (HTTP 413) and per-IP burst rate limiting (HTTP 429)", async () => {
    // 1. Oversized payload -> 413
    const hugeReq = new NextRequest("http://localhost:3000/api/ai/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "203.0.113.10",
      },
      body: JSON.stringify({
        title: "Oversized",
        content: "x".repeat(MAX_AI_CONTENT_CHARS + 50),
      }),
    });
    const hugeRes = await analyzeNote(hugeReq);
    assert.equal(hugeRes.status, 413);

    // 2. Per-IP sliding-window burst limit -> 429
    process.env.AI_RATE_LIMIT_PER_MINUTE = "2";
    resetApiGuardStateForTests();

    const makeReq = () =>
      new NextRequest("http://localhost:3000/api/ai/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.77",
        },
        body: JSON.stringify({
          title: "Architecture Note",
          content: "Local silicon executes summaries with zero network bytes.",
        }),
      });

    assert.equal((await analyzeNote(makeReq())).status, 200);
    assert.equal((await analyzeNote(makeReq())).status, 200);

    const thirdRes = await analyzeNote(makeReq());
    assert.equal(thirdRes.status, 429);
    assert.ok(Number(thirdRes.headers.get("retry-after")) >= 1);
  });

  it("degrades gracefully to local heuristic (0 outbound Gemini calls) when AI_DAILY_BUDGET_LIMIT is reached", async () => {
    process.env.GEMINI_API_KEY = "synthetic_test_gemini_key_123456789012345";
    process.env.AI_DAILY_BUDGET_LIMIT = "1";
    resetApiGuardStateForTests();

    let geminiOutboundCalls = 0;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = String(input);
      if (urlStr.includes("generativelanguage.googleapis.com")) {
        geminiOutboundCalls += 1;
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: "## Cloud Expanded Section\n\nVerified live response." }],
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(input, init);
    }) as typeof fetch;

    const buildTransformReq = () =>
      new NextRequest("http://localhost:3000/api/ai/transform", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.25",
        },
        body: JSON.stringify({
          action: "expand",
          title: "Privacy Audit",
          content: "Send draft to lead@research.org before review.",
        }),
      });

    // Call #1: Within daily budget (1/1) -> calls Gemini API after PII sanitization
    const firstRes = await transformNote(buildTransformReq());
    const firstData = await firstRes.json();
    assert.equal(firstRes.status, 200);
    assert.equal(firstData.mode, "cloud");
    assert.equal(firstData.piiSanitized, true);
    assert.equal(geminiOutboundCalls, 1);

    // Call #2: Exceeds daily budget (2/1) -> 0 extra Gemini calls, serves HTTP 200 sovereign fallback!
    const secondRes = await transformNote(buildTransformReq());
    const secondData = await secondRes.json();
    assert.equal(secondRes.status, 200);
    assert.equal(secondData.mode, "heuristic");
    assert.equal(secondData.budgetFallback, true);
    assert.equal(geminiOutboundCalls, 1);
  });
});
