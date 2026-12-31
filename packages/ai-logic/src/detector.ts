/**
 * BrainDrop AI — On-Device AI Capability Detector & Unified Chrome Built-in AI Session Runner
 * Supports Chrome 138+ Standardized Globals (LanguageModel, Summarizer, Translator)
 * AND Chrome 128-137 Legacy window.ai Namespace.
 */

export type NanoStatus = "available" | "downloadable" | "unavailable" | "unknown";

export interface DeviceCapability {
  nanoStatus: NanoStatus;
  browserName: string;
  browserVersion: string;
  supportsWebGPU: boolean;
  apiGeneration: "chrome-138-global" | "window-ai-legacy" | "none";
  timestamp: Date;
}

export interface LocalPromptOptions {
  outputLanguage?: "en" | "es" | "ja";
  systemPrompt?: string;
  timeoutMs?: number;
}

function resolveLanguageModelFactory(): {
  factory: any | null;
  generation: "chrome-138-global" | "window-ai-legacy" | "none";
} {
  const globalScope =
    typeof globalThis !== "undefined" ? (globalThis as any) : null;
  if (globalScope?.LanguageModel?.create) {
    return {
      factory: globalScope.LanguageModel,
      generation: "chrome-138-global",
    };
  }
  if (globalScope?.ai?.languageModel?.create) {
    return {
      factory: globalScope.ai.languageModel,
      generation: "window-ai-legacy",
    };
  }
  return { factory: null, generation: "none" };
}

export async function detectOnDeviceAI(): Promise<DeviceCapability> {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isChrome = ua.includes("Chrome");
  const versionMatch = ua.match(/Chrome\/(\d+)/);
  const version = versionMatch ? parseInt(versionMatch[1], 10) : 0;

  let nanoStatus: NanoStatus = "unknown";
  let supportsWebGPU = false;
  const { factory, generation } = resolveLanguageModelFactory();

  if (typeof navigator !== "undefined") {
    supportsWebGPU = "gpu" in navigator;
  }

  if (factory) {
    try {
      // Chrome 138+ standardized availability() API
      if (typeof factory.availability === "function") {
        const status = await factory.availability({
          expectedOutputs: [{ type: "text", languages: ["en"] }],
        });
        if (status === "available" || status === "readily") {
          nanoStatus = "available";
        } else if (
          status === "downloadable" ||
          status === "downloading" ||
          status === "after-download"
        ) {
          nanoStatus = "downloadable";
        } else {
          nanoStatus = "unavailable";
        }
      } else if (typeof factory.capabilities === "function") {
        // Chrome 128-137 capabilities() API
        const capabilities = await factory.capabilities();
        if (capabilities?.available === "readily") {
          nanoStatus = "available";
        } else if (capabilities?.available === "after-download") {
          nanoStatus = "downloadable";
        } else {
          nanoStatus = "unavailable";
        }
      } else {
        nanoStatus = "unavailable";
      }
    } catch {
      nanoStatus = "unavailable";
    }
  } else {
    nanoStatus = "unavailable";
  }

  return {
    nanoStatus,
    browserName: isChrome ? "Chrome" : "Other",
    browserVersion: version.toString(),
    supportsWebGPU,
    apiGeneration: generation,
    timestamp: new Date(),
  };
}

export function isNanoReady(cap: DeviceCapability): boolean {
  return cap.nanoStatus === "available";
}

/**
 * Runs a prompt on Chrome Built-in Gemini Nano (supporting both Chrome 138+ LanguageModel
 * with attested expectedOutputs and legacy window.ai.languageModel).
 * Returns null cleanly if on-device AI is unavailable or times out.
 */
export async function runChromeLocalPrompt(
  prompt: string,
  options: LocalPromptOptions = {}
): Promise<string | null> {
  const { factory } = resolveLanguageModelFactory();
  if (!factory?.create) return null;

  const outputLanguage = options.outputLanguage || "en";
  const timeoutMs = options.timeoutMs ?? 6000;
  let session: any = null;

  const execPromise = (async () => {
    try {
      // Chrome 138+ requires expectedOutputs language attestation
      const createOpts: Record<string, unknown> = {
        expectedOutputs: [{ type: "text", languages: [outputLanguage] }],
      };
      if (options.systemPrompt) {
        createOpts.initialPrompts = [
          { role: "system", content: options.systemPrompt },
        ];
      }

      try {
        session = await factory.create(createOpts);
      } catch {
        // Fallback for Chrome 128-137 which may not accept expectedOutputs
        session = await factory.create(
          options.systemPrompt
            ? { systemPrompt: options.systemPrompt }
            : undefined
        );
      }

      if (!session?.prompt) return null;
      const raw = await session.prompt(prompt);
      return typeof raw === "string" && raw.trim().length > 0
        ? raw.trim()
        : null;
    } catch {
      return null;
    } finally {
      try {
        session?.destroy?.();
      } catch {
        // Ignore session cleanup errors
      }
    }
  })();

  const timeoutPromise = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), timeoutMs)
  );

  return Promise.race([execPromise, timeoutPromise]);
}

const LANGUAGE_BCP47_MAP: Record<string, string> = {
  Indonesian: "id",
  English: "en",
  Japanese: "ja",
  Spanish: "es",
  Mandarin: "zh",
};

/**
 * Attempts native Chrome 138+ Translator API if available before falling back to LanguageModel.
 */
export async function runChromeLocalTranslate(
  text: string,
  targetLanguageName: string,
  sourceLanguageCode = "en"
): Promise<string | null> {
  const targetCode = LANGUAGE_BCP47_MAP[targetLanguageName];
  if (!targetCode || targetCode === sourceLanguageCode) return null;

  const globalScope =
    typeof globalThis !== "undefined" ? (globalThis as any) : null;
  const translatorFactory =
    globalScope?.Translator || globalScope?.ai?.translator;

  if (translatorFactory?.create) {
    let translator: any = null;
    try {
      if (typeof translatorFactory.availability === "function") {
        const avail = await translatorFactory.availability({
          sourceLanguage: sourceLanguageCode,
          targetLanguage: targetCode,
        });
        if (avail === "unavailable" || avail === "no") {
          return null;
        }
      }
      translator = await translatorFactory.create({
        sourceLanguage: sourceLanguageCode,
        targetLanguage: targetCode,
      });
      if (translator?.translate) {
        const out = await translator.translate(text);
        if (typeof out === "string" && out.trim().length > 0) {
          return out.trim();
        }
      }
    } catch {
      // Fall back to LanguageModel or hybrid cloud endpoint
    } finally {
      try {
        translator?.destroy?.();
      } catch {}
    }
  }

  return null;
}
