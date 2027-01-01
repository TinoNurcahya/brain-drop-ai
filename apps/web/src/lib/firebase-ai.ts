/**
 * BrainDrop AI — Dual Cloud Inference Engine
 * 1. Primary Production Server Path: Direct Google Gemini REST API via server-only GEMINI_API_KEY
 * 2. Hackathon Evaluator Path: Official Firebase AI Logic SDK (firebase/ai) when real Firebase credentials exist
 * 3. Daily Cloud Quota Guard: Skips outbound cloud calls gracefully once AI_DAILY_BUDGET_LIMIT is reached
 * 4. Instant Sovereign Fallback: Throws CloudAIUnconfiguredError in <1ms when neither key is set yet
 */
import { getFirebaseApp, getCloudGenerativeModel } from "./firebase";
import { consumeCloudDailyBudget } from "./api-guard";

export interface FirebaseAIGenerateOptions {
  model?: string;
  responseMimeType?: string;
  temperature?: number;
  timeoutMs?: number;
}

export interface FirebaseAIResult {
  text: string;
  latencyMs: number;
  model: string;
  source: "gemini-api-cloud" | "firebase-ai-cloud" | "fallback-local";
}

export class CloudAIUnconfiguredError extends Error {
  constructor() {
    super("Cloud AI credentials are not configured; using sovereign local engine.");
    this.name = "CloudAIUnconfiguredError";
  }
}

export class CloudDailyBudgetExhaustedError extends Error {
  public readonly dailyLimit: number;

  constructor(dailyLimit: number) {
    super(
      `Daily Cloud AI budget (${dailyLimit} requests/day) reached; serving sovereign local fallback.`
    );
    this.name = "CloudDailyBudgetExhaustedError";
    this.dailyLimit = dailyLimit;
  }
}

const DEMO_PLACEHOLDER_FIREBASE_KEY = "AIzaSyDemoEvaluatorKey_GoogleBuildHybridAI";

function hasValidGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === DEMO_PLACEHOLDER_FIREBASE_KEY || key.length < 20) {
    return null;
  }
  return key;
}

function hasValidFirebaseApiKey(): boolean {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  return Boolean(
    key && key !== DEMO_PLACEHOLDER_FIREBASE_KEY && key.length >= 20
  );
}

async function executeDirectGeminiApi(
  prompt: string,
  modelName: string,
  apiKey: string,
  options: FirebaseAIGenerateOptions,
  startTime: number
): Promise<FirebaseAIResult> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent`;

  const generationConfig: Record<string, unknown> = {
    temperature: options.temperature ?? 0.3,
  };
  if (options.responseMimeType) {
    generationConfig.responseMimeType = options.responseMimeType;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig,
    }),
    signal: AbortSignal.timeout(options.timeoutMs ?? 45_000),
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim() || "";

  if (!text) {
    throw new Error("Empty response from Gemini API");
  }

  return {
    text,
    latencyMs: Math.round(performance.now() - startTime),
    model: modelName,
    source: "gemini-api-cloud",
  };
}

/**
 * Execute Cloud Inference via Google Gemini Server API or Firebase AI Logic SDK
 */
export async function executeFirebaseAI(
  prompt: string,
  options: FirebaseAIGenerateOptions = {}
): Promise<FirebaseAIResult> {
  const startTime = performance.now();
  const modelName =
    options.model || process.env.GEMINI_MODEL || "gemini-3.8-flash";

  const geminiKey = hasValidGeminiApiKey();
  const firebaseReady = hasValidFirebaseApiKey();

  if (!geminiKey && !firebaseReady) {
    throw new CloudAIUnconfiguredError();
  }

  // Safeguard daily Cloud AI budget prior to any outbound network egress
  const budget = await consumeCloudDailyBudget();
  if (!budget.allowed) {
    throw new CloudDailyBudgetExhaustedError(budget.limit);
  }

  // 1. Server-side GEMINI_API_KEY direct execution (most reliable for Vercel / Node SSR)
  if (geminiKey) {
    try {
      return await executeDirectGeminiApi(
        prompt,
        modelName,
        geminiKey,
        options,
        startTime
      );
    } catch (err) {
      if (!firebaseReady) {
        console.warn("[BrainDrop Cloud AI] Gemini API fallback triggered:", err);
        throw err;
      }
    }
  }

  // 2. Official Firebase AI Logic SDK execution
  try {
    const app = getFirebaseApp();
    const model = getCloudGenerativeModel(modelName, app);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const latencyMs = Math.round(performance.now() - startTime);

    return {
      text,
      latencyMs,
      model: modelName,
      source: "firebase-ai-cloud",
    };
  } catch (err) {
    console.warn("[Firebase AI Logic] Cloud execution fallback triggered:", err);
    throw err;
  }
}
