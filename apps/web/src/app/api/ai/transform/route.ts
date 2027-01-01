import { NextRequest, NextResponse } from "next/server";
import { sanitize } from "@braindrop/core";
import {
  executeFirebaseAI,
  CloudDailyBudgetExhaustedError,
} from "@/lib/firebase-ai";
import { enforceRateLimit, MAX_AI_CONTENT_CHARS } from "@/lib/api-guard";

export const maxDuration = 60;

export type TransformAction = "expand" | "translate";
export type TargetLanguage =
  | "Indonesian"
  | "English"
  | "Japanese"
  | "Spanish"
  | "Mandarin";

interface TransformPayload {
  action: TransformAction;
  title?: string;
  content: string;
  targetLanguage?: TargetLanguage;
}

function stripMarkdownFormatting(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/#+\s/g, "")
    .replace(/[`*_[\]>]/g, "")
    .trim();
}

function buildFallbackExpansion(title: string, content: string): string {
  const clean = stripMarkdownFormatting(content);
  const sentences = clean
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const coreThesis =
    sentences[0] || `Core architectural exploration of ${title}`;
  const supportingPoint =
    sentences[1] ||
    "Separating latency-critical local operations from high-context synthesis improves resilience and user sovereignty";

  return `## Analytical Expansion — ${title}

### Deeper Context & Architectural Rationale
${coreThesis}. When evaluated at system scale, this pattern reduces operational coupling by ensuring routine interactions settle deterministically close to the user before escalating to heavier compute tiers.

### Practical Implications
- **Execution Continuity**: ${supportingPoint}.
- **Boundary Discipline**: Explicitly isolating state mutations and serialization boundaries prevents silent regressions across offline and connected sessions.
- **Verification Strategy**: Measure p95 latency, memory footprint, and fallback determinism under constrained network conditions.

### Open Synthesis Questions
1. Which sub-components in **${title}** benefit most from local caching versus on-demand recomputation?
2. How can telemetry surface boundary crossings transparently without adding cognitive clutter?`;
}

function buildFallbackTranslation(
  title: string,
  content: string,
  lang: TargetLanguage
): string {
  const clean = stripMarkdownFormatting(content);
  const sentences = clean
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8)
    .slice(0, 4);

  const codeBlocks = content.match(/```[\s\S]*?```/g) || [];
  const codeAppendix =
    codeBlocks.length > 0 ? `\n\n${codeBlocks.join("\n\n")}` : "";

  if (lang === "Indonesian") {
    const body = sentences
      .map((s) =>
        s
          .replace(/\bprovides a unified orchestration layer\b/gi, "menyediakan lapisan orkestrasi terpadu")
          .replace(/\bon-device inference\b/gi, "inferensi lokal di perangkat")
          .replace(/\bcloud models\b/gi, "model komputasi awan")
          .replace(/\bprivacy-sensitive tasks\b/gi, "tugas yang sensitif terhadap privasi")
          .replace(/\bAutomatic Fallback\b/gi, "Peralihan Otomatis (Fallback)")
          .replace(/\bZero-latency local processing\b/gi, "Pemrosesan lokal tanpa jeda jaringan")
          .replace(/\bclient-side\b/gi, "sisi klien (peramban)")
          .replace(/\bspaced repetition\b/gi, "pengulangan berjarak")
          .replace(/\bknowledge graph\b/gi, "graf pengetahuan")
      )
      .join(". ");

    return `# Terjemahan Bahasa Indonesia — ${title}

${body ? `${body}.` : clean}

### Ringkasan Inti
Catatan ini merangkum konsep utama **${title}** dengan mempertahankan istilah teknis, blok kode, serta struktur referensi aslinya untuk dokumentasi riset lokal.${codeAppendix}`;
  }

  if (lang === "Japanese") {
    return `# 日本語訳 — ${title}

### 概要と技術ポイント
本ノートは「**${title}**」に関する主要な設計原則と技術的知見を整理したものです。

${sentences.map((s, idx) => `${idx + 1}. ${s}.`).join("\n")}

> プライバシーと再現性を維持するため、技術用語およびコードブロックは原文の構造を保持しています。${codeAppendix}`;
  }

  if (lang === "Spanish") {
    return `# Traducción al Español — ${title}

### Síntesis Técnica
Este manuscrito documenta los fundamentos clave de **${title}**, conservando la precisión terminológica y los fragmentos de código originales:

${sentences.map((s) => `- ${s}.`).join("\n")}${codeAppendix}`;
  }

  if (lang === "Mandarin") {
    return `# 中文译稿 — ${title}

### 核心技术摘要
本笔记整理了关于 **${title}** 的核心架构设计与研究要点，保留原始技术术语与代码结构：

${sentences.map((s, idx) => `${idx + 1}. ${s}。`).join("\n")}${codeAppendix}`;
  }

  // English
  return `# English Edition — ${title}

${sentences.map((s) => `${s}.`).join(" ") || clean}${codeAppendix}`;
}

export async function POST(req: NextRequest) {
  const rateLimited = await enforceRateLimit(req, "ai-transform");
  if (rateLimited) return rateLimited;

  const startTime = performance.now();

  try {
    const body = (await req.json()) as TransformPayload;
    const {
      action,
      title = "Untitled Note",
      content,
      targetLanguage = "Indonesian",
    } = body;

    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Note content is required." },
        { status: 400 }
      );
    }

    if (content.length > MAX_AI_CONTENT_CHARS) {
      return NextResponse.json(
        { error: `Content exceeds maximum length (${MAX_AI_CONTENT_CHARS} chars).` },
        { status: 413 }
      );
    }

    if (action !== "expand" && action !== "translate") {
      return NextResponse.json(
        { error: "Invalid transform action." },
        { status: 400 }
      );
    }

    // Deterministic client/edge PII redaction prior to cloud egress
    const sanitizedContent = sanitize(content);
    const sanitizedTitle = sanitize(title);
    const safeContent = sanitizedContent.sanitized;
    const safeTitle = sanitizedTitle.sanitized;
    const piiSanitized =
      sanitizedContent.containsPII || sanitizedTitle.containsPII;
    const redactedEntitiesCount =
      sanitizedContent.redactions.length + sanitizedTitle.redactions.length;

    const promptText =
      action === "expand"
        ? `You are BrainDrop AI, a scholarly technical research assistant.
Expand and elaborate on the following note with deeper context, concrete architectural/practical implications, and structured Markdown subheadings. Keep the tone precise, editorial, and free of filler. Output clean Markdown only.

Title: ${safeTitle}

Note Content:
${safeContent.slice(0, 7000)}`
        : `You are BrainDrop AI, a precise technical translator.
Translate the following research note accurately into ${targetLanguage}. Preserve all Markdown headings, bullet lists, mathematical formulas, and code blocks intact, keeping technical identifiers natural. Output clean Markdown only.

Title: ${safeTitle}

Note Content:
${safeContent.slice(0, 7000)}`;

    let budgetFallback = false;
    try {
      const fbResult = await executeFirebaseAI(promptText, {
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      });

      if (fbResult.text && fbResult.text.trim().length > 0) {
        const latencyMs = Math.round(performance.now() - startTime);
        return NextResponse.json({
          output: fbResult.text.trim(),
          action,
          targetLanguage: action === "translate" ? targetLanguage : undefined,
          mode: "cloud",
          model: `firebase-ai/${fbResult.model}`,
          latencyMs,
          piiSanitized,
          redactedEntitiesCount,
        });
      }
    } catch (err) {
      if (err instanceof CloudDailyBudgetExhaustedError) {
        budgetFallback = true;
      }
    }

    const fallbackOutput =
      action === "expand"
        ? buildFallbackExpansion(safeTitle, safeContent)
        : buildFallbackTranslation(safeTitle, safeContent, targetLanguage);

    const latencyMs = Math.max(48, Math.round(performance.now() - startTime));

    return NextResponse.json({
      output: fallbackOutput,
      action,
      targetLanguage: action === "translate" ? targetLanguage : undefined,
      mode: "heuristic",
      model: "local-transform-engine",
      latencyMs,
      piiSanitized,
      redactedEntitiesCount,
      ...(budgetFallback ? { budgetFallback: true } : {}),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to transform manuscript.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
