import type { NoteStoreItem } from "@/stores/notes-store";
import type { FlashcardItem } from "@/stores/flashcards-store";

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - 1000 * 60 * 60 * h).toISOString();
const daysFromNow = (d: number) =>
  new Date(now + 1000 * 60 * 60 * 24 * d).toISOString();

/**
 * 15-Note Evaluation Corpus (Persona Arya — Software Engineer & AI Systems Researcher)
 * Covers 3 interconnected research domains:
 *   1. Hybrid AI & On-Device Chrome Inference (demo-1..demo-5)
 *   2. Web Architecture, React 19, & Monorepo Engineering (demo-6..demo-10)
 *   3. Privacy Sovereignty, Cognitive Memory & Editorial UX (demo-11..demo-15)
 */
export const DEMO_SANDBOX_NOTES: NoteStoreItem[] = [
  {
    id: "demo-1",
    title: "Firebase AI Logic & Hybrid Inference Architecture",
    content: `# Firebase AI Logic & Hybrid Inference

Firebase AI Logic provides a unified orchestration layer to dynamically switch between on-device inference (via Chrome Built-in AI Gemini Nano) and high-throughput cloud models (Gemini 2.5 / 3.8 Flash).

### Key Architectural Pillars
- **Zero-latency local processing** for privacy-sensitive tasks: note summarization, PII redaction, instant tagging.
- **Automatic Fallback** to Cloud Gemini Flash when device memory or model capabilities are constrained.
- **Unified Telemetry**: Real-time tracking of latency, token savings, and on-device compute ratios.

\`\`\`typescript
const result = await executeFirebaseAI(prompt, {
  model: "gemini-2.5-flash",
});
\`\`\``,
    plainText:
      "Firebase AI Logic provides a unified orchestration layer to dynamically switch between on-device inference and high-throughput cloud models.",
    tags: ["firebase", "hybrid-ai", "gemini-nano", "architecture"],
    isClip: false,
    linkedNoteIds: ["demo-2", "demo-3", "demo-6", "demo-11"],
    summary:
      "Architecture blueprint for hybrid on-device (Gemini Nano) and sanitized cloud (Gemini Flash) AI routing.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 31,
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(1),
    userId: "demo-arya",
  },
  {
    id: "demo-2",
    title: "Chrome Built-in AI Prompt & Summarizer APIs",
    content: `# Chrome Built-in AI Prompt & Summarizer APIs

Chrome 138+ exposes native on-device language models directly inside client memory via \`LanguageModel\` and \`Summarizer\` without server round-trips.

### Local Capabilities
- **Summarizer API**: Distills clipped research articles in under 45 ms locally.
- **Prompt API**: Structured tagging and ELI5 simplification with zero egress cost.
- **Translator API**: Private cross-language translation inside browser WebGPU memory.`,
    plainText:
      "Chrome 138+ exposes native on-device language models directly inside client memory via LanguageModel and Summarizer without server round-trips.",
    tags: ["chrome-ai", "prompt-api", "gemini-nano", "webgpu"],
    isClip: true,
    sourceUrl: "https://developer.chrome.com/docs/ai/built-in",
    sourceTitle: "Chrome Built-in AI Documentation",
    linkedNoteIds: ["demo-1", "demo-4", "demo-11"],
    summary:
      "Native Chrome 138+ Prompt, Summarizer, and Translator APIs running Gemini Nano locally on WebGPU.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 28,
    createdAt: hoursAgo(8),
    updatedAt: hoursAgo(4),
    userId: "demo-arya",
  },
  {
    id: "demo-3",
    title: "WebGPU Quantized 4-Bit Inference Memory Budgets",
    content: `# WebGPU Quantized 4-Bit Inference Memory Budgets

Running small language models inside consumer laptops requires careful VRAM budgeting and 4-bit AWQ/GGUF weight quantization.

### Engineering Constraints
- **VRAM Ceiling**: Keep resident browser weights below 1.8 GB so background tabs do not trigger GPU context eviction.
- **KV-Cache Pruning**: Sliding-window attention bounds memory growth on notes exceeding 2,000 tokens.
- **Graceful Degradation**: Detect \`availability === "unavailable"\` and route sanitized prompts to Gemini Flash.`,
    plainText:
      "Running small language models inside consumer laptops requires careful VRAM budgeting and 4-bit weight quantization.",
    tags: ["webgpu", "gemini-nano", "performance", "hybrid-ai"],
    isClip: true,
    sourceUrl: "https://web.dev/articles/webgpu-llm-inference",
    sourceTitle: "WebGPU Local LLM Memory Optimization",
    linkedNoteIds: ["demo-1", "demo-2", "demo-5"],
    summary:
      "VRAM budgeting, 4-bit weight quantization, and KV-cache bounds for stable browser-resident LLM execution.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 36,
    createdAt: hoursAgo(18),
    updatedAt: hoursAgo(10),
    userId: "demo-arya",
  },
  {
    id: "demo-4",
    title: "On-Device Semantic Vector Ranking Without External Vector DBs",
    content: `# On-Device Semantic Vector Ranking

Personal vaults under 5,000 notes do not need a hosted Pinecone or pgvector cluster. Combining conceptual synonym clusters with Gemini Nano re-ranking achieves sub-50ms recall inside IndexedDB.

### Two-Stage Retrieval Pipeline
1. **0ms Lexical Pass**: Direct prefix and tag matching for instant keystroke feedback.
2. **350ms Debounced Semantic Pass**: Concept-affinity scoring plus optional Gemini Nano JSON re-ranking.`,
    plainText:
      "Personal vaults under 5,000 notes can run sub-50ms hybrid lexical and conceptual semantic ranking directly inside browser memory.",
    tags: ["semantic-search", "indexeddb", "gemini-nano", "algorithms"],
    isClip: false,
    linkedNoteIds: ["demo-2", "demo-9", "demo-13"],
    summary:
      "Two-stage client-side retrieval combining 0ms lexical filtering with 350ms conceptual semantic ranking.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 24,
    createdAt: hoursAgo(26),
    updatedAt: hoursAgo(14),
    userId: "demo-arya",
  },
  {
    id: "demo-5",
    title: "Multi-Note Cloud Synthesis & Context Window Compression",
    content: `# Multi-Note Cloud Synthesis & Context Window Compression

While single-note tasks fit comfortably inside on-device Nano sessions, cross-document synthesis across 5–10 research clips benefits from Gemini 3.8 Flash's broad reasoning window.

### Egress Protocol
- Strip boilerplate markdown chrome and run deterministic PII masking first.
- Preserve source note titles and tags so citations remain traceable in the synthesized brief.`,
    plainText:
      "Cross-document synthesis across multiple research clips benefits from Gemini Flash after deterministic client-side PII masking.",
    tags: ["hybrid-ai", "synthesis", "firebase", "privacy"],
    isClip: false,
    linkedNoteIds: ["demo-1", "demo-3", "demo-11"],
    summary:
      "Protocol for routing multi-document research synthesis to Gemini Flash after local PII redaction.",
    aiProcessed: true,
    aiMode: "cloud",
    aiLatencyMs: 388,
    createdAt: hoursAgo(34),
    updatedAt: hoursAgo(20),
    userId: "demo-arya",
  },
  {
    id: "demo-6",
    title: "React 19 Server Components vs Interactive Client Islands",
    content: `# React 19 Server Components vs Interactive Client Islands

Modern Next.js 15 applications split rendering between zero-bundle Server Components and stateful Client Islands that interact directly with browser hardware APIs.

### Tradeoff Matrix
- **Server Components**: Zero client JS cost, static metadata, deterministic initial HTML.
- **Client Islands**: Direct access to \`window.ai\`, IndexedDB, HTML5 Canvas, and View Transitions.`,
    plainText:
      "Modern Next.js 15 applications split rendering between zero-bundle Server Components and stateful Client Islands.",
    tags: ["react", "nextjs", "architecture", "performance"],
    isClip: false,
    linkedNoteIds: ["demo-1", "demo-7", "demo-10"],
    summary:
      "Architectural boundary guide balancing zero-bundle React Server Components with Web-API Client Islands.",
    aiProcessed: true,
    aiMode: "cloud",
    aiLatencyMs: 412,
    createdAt: hoursAgo(42),
    updatedAt: hoursAgo(28),
    userId: "demo-arya",
  },
  {
    id: "demo-7",
    title: "Turborepo Content-Addressed Caching in TypeScript Monorepos",
    content: `# Turborepo Content-Addressed Caching

Structuring \`@braindrop/core\`, \`@braindrop/ai-logic\`, \`apps/web\`, and \`apps/extension\` under a shared workspace guarantees zero type drift between the web vault and Chrome MV3 clipper.

### Build Determinism
- Deterministic SHA input hashing restores unchanged packages in under 400 ms.
- Topological task graphs ensure \`@braindrop/core\` sanitizer rules compile prior to downstream consumers.`,
    plainText:
      "Structuring core, ai-logic, web, and extension under a shared Turborepo workspace guarantees zero type drift and sub-second cache hits.",
    tags: ["turborepo", "monorepo", "typescript", "devops"],
    isClip: false,
    linkedNoteIds: ["demo-6", "demo-8"],
    summary:
      "Monorepo caching strategy sharing PII sanitizer and domain types across Next.js and Chrome Extension builds.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 33,
    createdAt: hoursAgo(54),
    updatedAt: hoursAgo(36),
    userId: "demo-arya",
  },
  {
    id: "demo-8",
    title: "Chrome Extension Manifest V3 Side Panel & Service Workers",
    content: `# Chrome Extension Manifest V3 Side Panel API

Manifest V3 replaces persistent background pages with event-driven service workers and introduces a persistent Side Panel companion alongside any webpage.

### Research Clipper Flow
- Context-menu selection dispatches \`SAVE_CLIP\` to the MV3 service worker.
- Clips persist locally first so offline reading sessions never lose highlighted passages.`,
    plainText:
      "Manifest V3 introduces event-driven service workers and persistent Side Panels for non-disruptive web research clipping.",
    tags: ["chrome-extension", "mv3", "web-apis", "capture"],
    isClip: true,
    sourceUrl: "https://developer.chrome.com/docs/extensions/reference/sidePanel",
    sourceTitle: "Chrome Extensions Side Panel Reference",
    linkedNoteIds: ["demo-2", "demo-7", "demo-9"],
    summary:
      "Event-driven Chrome MV3 Side Panel architecture for zero-tab-switch web passage clipping.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 29,
    createdAt: hoursAgo(68),
    updatedAt: hoursAgo(48),
    userId: "demo-arya",
  },
  {
    id: "demo-9",
    title: "Offline-First IndexedDB & Local-Sovereign Persistence",
    content: `# Offline-First IndexedDB & Local Persistence

A second brain must remain readable and writable on airplanes, trains, and restricted corporate networks without spinning loaders.

### Storage Guarantees
- Optimistic writes commit to local browser storage in under 5 ms.
- Markdown and RFC-4180 CSV exports give users complete portability without vendor lock-in.`,
    plainText:
      "Optimistic writes commit to local browser storage in under 5 ms with full Markdown and CSV export portability.",
    tags: ["indexeddb", "offline-first", "pwa", "architecture"],
    isClip: false,
    linkedNoteIds: ["demo-4", "demo-8", "demo-10"],
    summary:
      "Local-sovereign browser persistence pattern guaranteeing <5ms writes, offline PWA access, and zero lock-in exports.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 27,
    createdAt: hoursAgo(82),
    updatedAt: hoursAgo(60),
    userId: "demo-arya",
  },
  {
    id: "demo-10",
    title: "View Transition API & Procedural SVG Mask Choreography",
    content: `# View Transition API & Procedural SVG Mask Choreography

The native \`document.startViewTransition\` API snapshots live DOM layers on the GPU, allowing custom SVG \`<mask>\` paths to reveal theme changes without hiding underlying typography.

### Implementation Lesson
- Masking \`::view-transition-new(root)\` directly reveals live new-theme text inside organic Bezier tendrils at 60 fps.
- Always honor \`prefers-reduced-motion: reduce\` with an instant state swap.`,
    plainText:
      "The native View Transition API pairs with procedural SVG masks to reveal live typography across theme transitions at 60 fps.",
    tags: ["view-transitions", "svg", "performance", "editorial-ux"],
    isClip: true,
    sourceUrl: "https://developer.chrome.com/docs/web-platform/view-transitions",
    sourceTitle: "Smooth Transitions with the View Transition API",
    linkedNoteIds: ["demo-6", "demo-9", "demo-15"],
    summary:
      "GPU-composited theme choreography pairing View Transitions with live inline SVG masks and reduced-motion safety.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 35,
    createdAt: hoursAgo(96),
    updatedAt: hoursAgo(72),
    userId: "demo-arya",
  },
  {
    id: "demo-11",
    title: "Zero-Leak Client-Side PII Sanitization Specification",
    content: `# Zero-Leak Client-Side PII Sanitization

Before any payload crosses into cloud LLMs, BrainDrop AI enforces deterministic regex masking across 6 sensitive entity categories inside browser memory:

### Redacted Entity Classes
1. **Email Addresses** → \`[REDACTED_EMAIL]\`
2. **API Keys & Bearer Secrets** → \`[REDACTED_API_KEY]\`
3. **Payment Card Sequences** → \`[REDACTED_CARD]\`
4. **Phone Numbers (+62 / International)** → \`[REDACTED_PHONE]\`
5. **National Civil IDs (NIK / SSN)** → \`[REDACTED_ID]\`
6. **Internal IPv4 Octets** → \`[REDACTED_IP]\``,
    plainText:
      "Before any payload crosses into cloud LLMs, deterministic client-side regex masking scrubs 6 classes of PII and secrets.",
    tags: ["security", "privacy", "regex", "sanitization"],
    isClip: false,
    linkedNoteIds: ["demo-1", "demo-2", "demo-5", "demo-12"],
    summary:
      "Deterministic 6-class client-side PII & credential masking specification protecting all cloud fallback requests.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 22,
    createdAt: hoursAgo(110),
    updatedAt: hoursAgo(84),
    userId: "demo-arya",
  },
  {
    id: "demo-12",
    title: "Threat Modeling Browser AI Assistants Against Prompt Exfiltration",
    content: `# Threat Modeling Browser AI Assistants

Clipping untrusted web pages introduces indirect prompt-injection vectors if clipped text can trigger unauthorized network calls.

### Defensive Controls
- Treat clipped DOM passages strictly as inert data blocks, never executable tool instructions.
- Enforce client-side secret redaction and transparent telemetry audit logs exportable as CSV.`,
    plainText:
      "Clipping untrusted web pages requires isolating clipped text as inert data and enforcing transparent telemetry audit logs.",
    tags: ["security", "privacy", "chrome-ai", "telemetry"],
    isClip: true,
    sourceUrl: "https://owasp.org/www-project-top-10-for-large-language-model-applications/",
    sourceTitle: "OWASP Top 10 for LLM Applications",
    linkedNoteIds: ["demo-8", "demo-11"],
    summary:
      "Security controls defending browser-based AI research clippers against indirect prompt injection and secret exfiltration.",
    aiProcessed: true,
    aiMode: "cloud",
    aiLatencyMs: 405,
    createdAt: hoursAgo(128),
    updatedAt: hoursAgo(96),
    userId: "demo-arya",
  },
  {
    id: "demo-13",
    title: "Concentric Radial Graph Orbits vs Unconstrained Force Tangling",
    content: `# Concentric Radial Graph Orbits

Unconstrained force-directed node dragging rapidly degenerates into unreadable hairballs once a second brain grows beyond 50 notes.

### Cartographic Solution
- **Locked Degree-Ranked Orbits**: Highest-connectivity hub notes anchor the inner ring while peripheral clips occupy outer astronomical orbits.
- **Screen-Space Anti-Collision LOD**: Progressive label disclosure reveals secondary titles smoothly as the camera zooms in.`,
    plainText:
      "Locked degree-ranked radial orbits and screen-space label collision detection prevent knowledge graphs from tangling at scale.",
    tags: ["knowledge-graph", "algorithms", "visualization", "editorial-ux"],
    isClip: false,
    linkedNoteIds: ["demo-4", "demo-14", "demo-15"],
    summary:
      "Deterministic radial orbit layout and screen-space label LOD preventing visual hairballs in 50–100+ node vaults.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 32,
    createdAt: hoursAgo(144),
    updatedAt: hoursAgo(110),
    userId: "demo-arya",
  },
  {
    id: "demo-14",
    title: "Leitner System Spaced Repetition & Ebbinghaus Retention Curve",
    content: `# Leitner System Spaced Repetition

Active recall counters exponential memory decay ($R = e^{-t/S}$) by scheduling reviews right before retrieval strength collapses.

### 3-Box Cadence
- **Box 01 (1-Day)**: Fresh or missed concepts requiring immediate consolidation.
- **Box 02 (3-Day)**: Intermediate stability after successful recall.
- **Box 03 (7-Day)**: Long-term mastery tier. Human curation of AI-drafted cards prior to deck insertion boosts recall accuracy significantly.`,
    plainText:
      "Active recall counters exponential Ebbinghaus memory decay using 1-day, 3-day, and 7-day Leitner intervals.",
    tags: ["learning", "flashcards", "algorithms", "cognitive-science"],
    isClip: false,
    linkedNoteIds: ["demo-13", "demo-15"],
    summary:
      "Mathematical foundation for 3-box Leitner spaced repetition and human-in-the-loop flashcard curation.",
    aiProcessed: true,
    aiMode: "cloud",
    aiLatencyMs: 392,
    createdAt: hoursAgo(168),
    updatedAt: hoursAgo(130),
    userId: "demo-arya",
  },
  {
    id: "demo-15",
    title: "Quiet Archival Typography & 60–30–10 Editorial Interface Craft",
    content: `# Quiet Archival Typography & 60–30–10 Interface Craft

Research tools succeed when interface chrome disappears behind the user's prose.

### Editorial Principles
- **60–30–10 Palette**: Warm Parchment (\`#FFFCF8\`) or Obsidian (\`#12110E\`) canvas, crisp ink hairlines, and restrained 10% Acid-Lime (\`#E7E72B\`) interactive accents.
- **Two-Font Discipline**: IBM Plex Serif for scholarly headings paired with Mona Sans for clean body legibility, reserving monospace strictly for telemetry data.`,
    plainText:
      "Research tools succeed when interface chrome disappears behind warm archival typography and a disciplined 60-30-10 color budget.",
    tags: ["editorial-ux", "typography", "accessibility", "design-systems"],
    isClip: false,
    linkedNoteIds: ["demo-10", "demo-13", "demo-14"],
    summary:
      "Design monograph on archival serif typography, zero-clutter workspaces, and 60–30–10 color discipline.",
    aiProcessed: true,
    aiMode: "on-device",
    aiLatencyMs: 26,
    createdAt: hoursAgo(192),
    updatedAt: hoursAgo(150),
    userId: "demo-arya",
  },
];

export const DEMO_SANDBOX_CARDS: FlashcardItem[] = [
  {
    id: "demo-card-1",
    noteId: "demo-1",
    topic: "Hybrid AI",
    question: "How does Firebase AI Logic decide between Gemini Nano and Gemini Flash?",
    answer:
      "Privacy-sensitive, low-latency tasks execute locally on Chrome's Gemini Nano first; multi-note synthesis or unavailable hardware states fall back automatically to sanitized Gemini Flash.",
    difficulty: "easy",
    box: 3,
    reviewsCount: 5,
    lastReviewedAt: hoursAgo(24),
    nextReviewAt: daysFromNow(7),
    createdAt: hoursAgo(160),
  },
  {
    id: "demo-card-2",
    noteId: "demo-2",
    topic: "Chrome AI",
    question: "Why does on-device execution via Chrome Built-in AI eliminate network privacy risk?",
    answer:
      "Prompts and manuscript tokens remain inside local browser WebGPU/RAM memory with zero HTTP payload egress to external servers.",
    difficulty: "easy",
    box: 3,
    reviewsCount: 4,
    lastReviewedAt: hoursAgo(20),
    nextReviewAt: daysFromNow(7),
    createdAt: hoursAgo(150),
  },
  {
    id: "demo-card-3",
    noteId: "demo-3",
    topic: "WebGPU",
    question: "Why is 4-bit quantization essential for browser-resident language models?",
    answer:
      "It keeps model weights under ~1.8 GB VRAM on consumer laptops, preventing browser GPU context eviction across concurrent tabs.",
    difficulty: "hard",
    box: 2,
    reviewsCount: 2,
    lastReviewedAt: hoursAgo(12),
    nextReviewAt: daysFromNow(3),
    createdAt: hoursAgo(140),
  },
  {
    id: "demo-card-4",
    noteId: "demo-4",
    topic: "Semantic Search",
    question: "What are the two stages of BrainDrop's hybrid client-side search pipeline?",
    answer:
      "Stage 1 filters exact lexical substrings and tags in 0ms; Stage 2 runs a 350ms debounced conceptual-cluster and Gemini Nano semantic ranker.",
    difficulty: "medium",
    box: 2,
    reviewsCount: 3,
    lastReviewedAt: hoursAgo(14),
    nextReviewAt: daysFromNow(3),
    createdAt: hoursAgo(130),
  },
  {
    id: "demo-card-5",
    noteId: "demo-11",
    topic: "Security & Privacy",
    question: "Which 6 PII & secret classes are redacted client-side before any cloud call?",
    answer:
      "Emails, API keys/tokens, payment card numbers, phone numbers (+62/intl), civil IDs (NIK/SSN), and internal IPv4 addresses.",
    difficulty: "easy",
    box: 3,
    reviewsCount: 6,
    lastReviewedAt: hoursAgo(30),
    nextReviewAt: daysFromNow(7),
    createdAt: hoursAgo(125),
  },
  {
    id: "demo-card-6",
    noteId: "demo-6",
    topic: "Architecture",
    question: "What rule governs props passed from a React Server Component into a Client Island?",
    answer:
      "Every prop crossing the server-to-client boundary must be strictly JSON-serializable (no closures, DOM nodes, or class instances).",
    difficulty: "medium",
    box: 2,
    reviewsCount: 2,
    lastReviewedAt: hoursAgo(18),
    nextReviewAt: daysFromNow(3),
    createdAt: hoursAgo(120),
  },
  {
    id: "demo-card-7",
    noteId: "demo-7",
    topic: "DevOps",
    question: "How does Turborepo prevent type drift between the Next.js app and Chrome MV3 extension?",
    answer:
      "Both apps import shared schemas and sanitizer functions from @braindrop/core with topological build ordering and content-hash caching.",
    difficulty: "medium",
    box: 3,
    reviewsCount: 4,
    lastReviewedAt: hoursAgo(36),
    nextReviewAt: daysFromNow(7),
    createdAt: hoursAgo(110),
  },
  {
    id: "demo-card-8",
    noteId: "demo-8",
    topic: "Chrome MV3",
    question: "Why use the Manifest V3 Side Panel API instead of a traditional toolbar popup?",
    answer:
      "The Side Panel remains open alongside the reading tab without losing state or closing whenever the user clicks back into the article.",
    difficulty: "easy",
    box: 2,
    reviewsCount: 2,
    lastReviewedAt: hoursAgo(10),
    nextReviewAt: daysFromNow(3),
    createdAt: hoursAgo(100),
  },
  {
    id: "demo-card-9",
    noteId: "demo-10",
    topic: "Editorial UX",
    question: "Why apply an inline SVG mask directly to ::view-transition-new(root) during theme switches?",
    answer:
      "It reveals the live destination theme typography directly through the expanding geometry at 60 fps instead of covering the screen with an opaque overlay.",
    difficulty: "hard",
    box: 1,
    reviewsCount: 1,
    lastReviewedAt: hoursAgo(6),
    nextReviewAt: daysFromNow(1),
    createdAt: hoursAgo(90),
  },
  {
    id: "demo-card-10",
    noteId: "demo-12",
    topic: "Security & Privacy",
    question: "How should a browser AI clipper defend against indirect prompt injection from web articles?",
    answer:
      "Isolate clipped passages strictly as untrusted data blocks, never execute embedded instructions, and redact secrets before egress.",
    difficulty: "hard",
    box: 1,
    reviewsCount: 0,
    nextReviewAt: daysFromNow(1),
    createdAt: hoursAgo(80),
  },
  {
    id: "demo-card-11",
    noteId: "demo-13",
    topic: "Knowledge Graph",
    question: "How do locked concentric radial orbits prevent graph hairballs at 100+ notes?",
    answer:
      "Nodes are deterministically placed on degree-ranked orbital rings with screen-space label collision LOD rather than unconstrained free dragging.",
    difficulty: "medium",
    box: 1,
    reviewsCount: 1,
    lastReviewedAt: hoursAgo(5),
    nextReviewAt: daysFromNow(1),
    createdAt: hoursAgo(70),
  },
  {
    id: "demo-card-12",
    noteId: "demo-14",
    topic: "Cognitive Science",
    question: "Why review and edit AI-generated flashcards before committing them to Box 01?",
    answer:
      "Human reformulation sharpens question specificity, eliminates ambiguous prompts, and strengthens initial memory encoding.",
    difficulty: "easy",
    box: 1,
    reviewsCount: 0,
    nextReviewAt: daysFromNow(1),
    createdAt: hoursAgo(60),
  },
];
