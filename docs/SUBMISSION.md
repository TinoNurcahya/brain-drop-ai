# BrainDrop AI — Hackathon Submission Kit & Evaluation Guide

> **Competition:** Google #BuildHybridAI 2026  
> **Platform Category:** Web (Chrome) Track  
> **Tagline:** *Capture anything, forget nothing — your second brain that never leaves your device.*  
> **Evaluation Mode:** 1-Click Instant Demo + 8-Step Guided Tour (No Registration Required): [`https://brain.tinonurcahya.dev/demo`](https://brain.tinonurcahya.dev/demo)  
> **Repository:** Public GitHub Repository (Apache-2.0 License)  
> **Research Backing:** Peer-Reviewed Citations & Security Benchmarks in [`docs/RESEARCH_EVIDENCE.md`](./RESEARCH_EVIDENCE.md)  
> **Demo Video:** 3-Minute HD YouTube Video (English narration & subtitles)

---

## 1. Executive Pitch & Value Proposition

### The Problem (Backed by Empirical Research & Industry Benchmarks)
Modern knowledge workers, developers, and researchers face four measurable failures in current note-taking and cloud-AI workflows (see full DOIs & bibliography in [`RESEARCH_EVIDENCE.md`](./RESEARCH_EVIDENCE.md)):
1. **Browser Tab Overload & Context Loss:** In an ACM CHI 2021 study of browser tab usage (*Chang et al.*, [DOI](https://doi.org/10.1145/3411764.3445585)), **59%** of users held tabs they knew should be closed, **30%** reported tab hoarding, **28%** struggled to relocate open tabs, and **25%** experienced crashes from accumulated tabs.
2. **Context-Switching Cognitive Tax:** Controlled HCI research (*Mark, Gudith, & Klocke, ACM CHI 2008*, [DOI](https://doi.org/10.1145/1357054.1357072)) shows that interrupting work to switch across disconnected tools imposes significantly higher stress, frustration, and mental effort.
3. **The Cloud AI Privacy Dilemma:** According to the **Cisco 2024 Data Privacy Benchmark Study**, **48%** of organizations report employees entering non-public company data into GenAI tools (**62%** internal processes, **45%** employee info, **38%** customer info), causing **63%** to restrict GenAI inputs and **27%** to ban GenAI outright—directly reflecting **OWASP LLM02: Sensitive Information Disclosure**.
4. **Passive Reading Decay:** Without active retrieval and spaced intervals (*Murre & Dros, PLOS ONE 2015*; *Roediger & Karpicke, Psychological Science 2006*; *Cepeda et al., Psychological Bulletin 2006*), most clipped highlights are forgotten within days.

### The Innovation: BrainDrop AI
BrainDrop AI is a **Privacy-First Hybrid AI Knowledge Capture & Research Assistant** powered by **Firebase AI Logic**. It redefines personal knowledge management through a strict separation of concerns:

- **100% On-Device Operations (Chrome 138+ Built-in AI Gemini Nano):**  
  Auto-tagging web clips, generating quick summaries, ELI5 simplification, local technical translation (`Translator` API), hybrid on-device semantic search (`0ms` lexical + `350ms` conceptual ranking), and smart note linking execute locally in browser memory at `< 45 ms`, zero API cost, and full offline availability.
- **Sanitized Cloud Intelligence (Gemini 3.8 Flash via Dual Server Gemini API & Firebase AI Logic SDK):**  
  When deep multi-note synthesis, manuscript expansion, 5-language translation fallback, or spaced repetition flashcard drafting is requested, `@braindrop/core`'s client-side sanitizer deterministically scrubs **8 PII & credential classes** (standalone cloud tokens, Bearer JWTs, key-value secrets, emails, payment cards, NIK/SSN, phones, and IPv4) before any network egress.
- **Web Clipper Chrome Extension (MV3) & SSRF-Hardened Clipper Desk (`/capture`):**  
  A dual-theme `60–30–10` side panel extension with a private same-origin `postMessage` vault bridge + web clipper desk supporting Quick Note, SSRF-guarded URL article scraping (`512 KB` stream cap & HTML entity decoding), Voice Memo dictation, and live client-side PII warnings.
- **Locked Concentric Constellation Graph (`/graph`):**  
  Deterministic degree-ranked radial orbits rendered at 60 FPS on HTML5 Canvas with screen-space anti-collision LOD labels and smooth camera auto-pan so dense 100+ note vaults never tangle.
- **Leitner Study Suite with 2-Step AI Review (`/flashcards`):**  
  AI-drafted recall cards pass through an editable human review modal before committing to 1-day, 3-day, and 7-day spaced repetition boxes.

---

## 2. Firebase AI Logic Architecture & Grounding Strategy

```mermaid
graph TD
    Clip[Web Clip from Chrome Extension] --> Ingestion[Local Ingestion Pipeline]
    Ingestion --> Nano[Gemini Nano 4 On-Device via Prompt API]
    
    Nano -->|1. Auto-Tagging <50ms| Tags[Structured Topic Tags]
    Nano -->|2. Quick Summary| Summary[2-3 Sentence Overview]
    Nano -->|3. Local Semantic Search| Search[Sub-100ms In-Memory Ranker]
    Nano -->|4. Smart Link Discovery| Graph[Interactive Knowledge Graph]
    
    Tags --> Vault[(Browser IndexedDB Sovereign Vault)]
    Summary --> Vault
    Graph --> Vault
    
    Vault --> BatchPool[Multi-Note Corpus Pool]
    BatchPool --> Sanitizer[8-Class Deterministic Client PII & Secret Sanitizer]
    Sanitizer --> RateGate{Server Rate Limiter & Firebase AI Logic}
    
    RateGate -->|Sanitized Payload| Flash[Gemini 3.8 Flash Cloud Synthesis]
    Flash --> Synthesis[Multi-Document Executive Brief]
    Flash --> Flashcards[Leitner Spaced Repetition Study Suite]
    
    Synthesis --> UI[Web Dashboard at brain.tinonurcahya.dev]
    Flashcards --> UI
```

### Models & Execution Matrix

| Architectural Tier | Model Identification | Implementation Driver | Runtime Role & Purpose |
| :--- | :--- | :--- | :--- |
| **On-Device AI** | `Gemini Nano` | Chrome 138+ Built-in AI (`LanguageModel`, `Translator`, `window.ai`) | Zero-latency, air-gapped auto-tagging, summarization, local translation, and graph linking. |
| **Cloud Fallback AI** | `Gemini 3.8 Flash` | Dual Server Gemini Engine (`GEMINI_API_KEY` REST + `firebase/ai`) | High-capacity multi-document synthesis, manuscript expansion, translation fallback, flashcard extraction. |
| **Privacy & SSRF Guard** | Deterministic Scanner | `@braindrop/core` (`sanitizer` + `url-safety`) | Scrubs 8 PII & secret pattern classes prior to cloud egress and blocks loopback/RFC-1918/IMDS SSRF. |
| **Sovereign Storage** | Local-First Persistence | Browser `IndexedDB` + Offline PWA Service Worker (`/sw.js`) | Persists notes, 30-day Trash, Leitner deck, and telemetry offline with `.json`, `.zip`, `.md`, & `.csv` portability. |

---

## 3. Judges' 1-Click Evaluation Walkthrough (3 Minutes)

Evaluators can test the complete system immediately using the zero-login **Persona Arya** 15-note / 12-card evaluation sandbox:

### Step 1: Launch `/demo` & Follow the 8-Step Guided Tour (0:00 – 0:45)
1. Navigate to [`https://brain.tinonurcahya.dev/demo`](https://brain.tinonurcahya.dev/demo) (or click **"Try 15-note Demo Sandbox ↗"** on `/`).
2. Your personal local vault is safely backed up in session, 15 interconnected research notes + 12 Leitner cards load, and an **8-step bilingual (`EN / ID`) Archival Spotlight Guided Tour** starts automatically across all 5 workspace rooms.
3. Use `Next` / `Back` (or `←` / `→` / `Esc`) to tour `/notes`, `/graph`, `/flashcards`, `/capture`, and `/dashboard`—or replay the tour anytime via **`Guided Tour`** in the top Demo Sandbox ribbon or `⌘K`.

### Step 2: Test Hybrid Semantic Search, Safe Transforms & Multi-Note Synthesis in `/notes` (0:45 – 1:40)
1. In the left vault filter (or `⌘K` Command Palette), type a conceptual query like **`"prevent leaking secrets"`**:
   - Observe instant `0ms` filtering followed by the `350ms` on-device semantic ranker surfacing privacy/security notes with monospace `% match` scores (`95% match`).
2. In the right **Local Inspector**, test **Simplify**, **Expand Note**, or **Translate** (`Indonesian`, `English`, `Japanese`, `Spanish`, `Mandarin`):
   - Output renders inside a **Safe Preview** box with explicit **Append**, **Replace**, or **Save New** actions (never overwriting your manuscript silently).
3. Toggle **Synthesize**, select 2+ notes, and compile a sanitized cross-document brief.

### Step 3: Explore Concentric Orbits (`/graph`) & 2-Step Flashcard Review (`/flashcards`) (1:40 – 2:30)
1. Open **`/graph`**:
   - Zoom and click any node on the **Locked Concentric Radial Orbits** to watch smooth camera auto-pan, progressive anti-collision LOD labels, and AI cross-links.
2. Open **`/flashcards`**:
   - Click **Generate from Note**, draft cards, edit any question/answer/difficulty or remove weak cards in **Step 2 (`Review Generated Cards`)**, then commit to Box 01.
   - Flip cards with `Space` and rate recall with keys `1` (*Again*), `2` (*Good*), or `3` (*Easy*).

### Step 4: Audit Sovereignty & Portable Archive in `/dashboard` (2:30 – 3:00)
1. Open **`/dashboard`**:
   - Inspect the **On-Device Sovereignty Ratio**, **Inference Latency Benchmark** (`Gemini Nano` vs. sanitized `Gemini 3.8 Flash`), and **30-Day Activity** strip.
   - Click **`Export CSV`** in the **Hybrid Inference Audit Ledger** header to download an RFC-4180 telemetry audit log, **`Export Vault (.md)`** for single-file Markdown, or **`Export Backup (.json)` / `Export Archive (.zip)` / `Import Backup (.json / .md)`** under *Data Sovereignty & Portable Archive*.
   - Click **`Exit Demo`** in the top ribbon at any time to restore your personal IndexedDB vault cleanly.

---

## 4. Official Requirements Compliance Checklist

| Submission Requirement | Hackathon Rule Verification | Implementation Proof in BrainDrop AI |
| :--- | :--- | :--- |
| **Firebase AI Logic Import** | Imported and called at runtime | `import { getAI, getGenerativeModel } from "firebase/ai"` called in `packages/ai-logic/src/router.ts`. |
| **Platform Selection** | Web (Chrome) Platform | Built as Next.js 15 Web Application + Chrome Extension MV3 companion. |
| **Firebase App Check** | Required security integration | App Check initialized with reCAPTCHA Enterprise and debug token support in `apps/web`. |
| **Public Open Source Repo** | Detectable OSI-approved license | Public GitHub repository with root `LICENSE` file containing standard **Apache-2.0**. |
| **Live Hosted URL** | Functional web application | Live deployment hosted at `https://brain.tinonurcahya.dev` (with Vercel CDN). |
| **Demonstration Video** | $\le 3$ minutes, English on YouTube | 3-minute walkthrough video uploaded to YouTube with English captions. |
| **Free of Charge** | Accessible without payment | Free tier architecture; 1-click Demo Mode accessible without registration or credit card. |

---

## 5. Value Proposition for Engineering Recruiters

BrainDrop AI was authored by **Tino Nurcahya**, Junior Full-Stack Developer, to showcase production-grade capabilities across modern software disciplines:

1. **Hybrid AI Systems Engineering:** Unified orchestrator managing Chrome 138+ WebGPU Built-in AI (`LanguageModel` & `Translator`), server-side `gemini-3.8-flash` execution with per-IP rate limiting, and instant deterministic fallbacks.
2. **Defensive Security & Privacy Architecture:** 8-class client-side PII & secret redaction, strict SSRF & redirect protection (`512 KB` stream cap), Content Security Policy headers, and private same-origin extension bridging.
3. **Sovereign Local-First & Editorial Frontend Engineering:** Turborepo monorepo orchestration, Next.js 15 App Router, IndexedDB vault persistence with PKZIP `.zip` & lossless `.json` backup/restore, Offline PWA Service Worker, 60 FPS HTML5 Canvas concentric orbit graph, and Tiptap Markdown editor.
4. **Cross-Platform Extension Architecture:** Manifest V3 service workers, content scripts, and XSS-safe side panel APIs paired privately with the browser vault.

---

*Submitted to Google #BuildHybridAI 2026. All intellectual property and code authored by Tino Nurcahya.*

