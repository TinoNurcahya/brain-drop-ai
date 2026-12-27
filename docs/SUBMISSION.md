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

- **100% On-Device Operations (Gemini Nano 4 via Chrome Built-in AI):**  
  Auto-tagging web clips, generating quick summaries, ELI5 simplification, hybrid on-device semantic search (`0ms` lexical + `350ms` conceptual ranking), and smart note linking execute locally in browser memory at `< 45 ms`, zero API cost, and full offline availability.
- **Sanitized Cloud Intelligence (Gemini 3.8 Flash via Firebase AI Logic SDK):**  
  When deep multi-note synthesis, manuscript expansion, 5-language translation, or spaced repetition flashcard drafting is requested, `@braindrop/core`'s client-side sanitizer deterministically scrubs 6 PII & credential classes before any network egress.
- **Web Clipper Chrome Extension (MV3) & The Clipper Desk (`/capture`):**  
  A companion side panel extension + web clipper desk supporting Quick Note, URL article scraping, Voice Memo dictation, and live client-side PII warnings.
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
    
    Tags --> Firestore[(Cloud Firestore + App Check)]
    Summary --> Firestore
    Graph --> Firestore
    
    Firestore --> BatchPool[Multi-Note Corpus Pool]
    BatchPool --> Sanitizer[Deterministic Client PII Sanitizer]
    Sanitizer --> AppCheckGate{Firebase App Check Attestation}
    
    AppCheckGate -->|Verified JWT| Flash[Gemini 3.8 Flash via Firebase AI Logic]
    Flash --> Synthesis[Multi-Document Executive Brief]
    Flash --> Flashcards[Leitner Spaced Repetition Study Suite]
    
    Synthesis --> UI[Web Dashboard at brain.tinonurcahya.dev]
    Flashcards --> UI
```

### Models & Execution Matrix

| Architectural Tier | Model Identification | Implementation Driver | Runtime Role & Purpose |
| :--- | :--- | :--- | :--- |
| **On-Device AI** | `Gemini Nano 4` | Chrome Built-in AI (`window.ai`) | Zero-latency, air-gapped auto-tagging, summarization, and local graph linking. |
| **Cloud Fallback AI** | `Gemini 3.8 Flash` | Firebase AI Logic SDK (`firebase/ai`) | High-capacity multi-document synthesis, research brief generation, flashcard extraction. |
| **Privacy Guard** | Client Regex Scanner | `@braindrop/core/sanitizer` | Deterministic scrubbing of 6 PII pattern classes prior to any network egress. |
| **Evaluator Fallback** | Deterministic Mock | `@braindrop/ai-logic/simulation` | Ensures recruiters and evaluators on non-flagged browsers experience full 60fps UX. |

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

### Step 4: Audit Sovereignty & Export CSV in `/dashboard` (2:30 – 3:00)
1. Open **`/dashboard`**:
   - Inspect the **On-Device Sovereignty Ratio**, **Inference Latency Benchmark** (`Gemini Nano` vs. sanitized `Gemini 3.8 Flash`), and **30-Day Activity** strip.
   - Click **`Export CSV`** in the **Hybrid Inference Audit Ledger** header to download an RFC-4180 telemetry audit log, or **`Export Vault (.md)`** for full Markdown portability.
   - Click **`Exit Demo`** in the top ribbon at any time to restore your personal vault cleanly.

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

BrainDrop AI was authored by **Tino Nurcahya**, a fresh graduate software engineer, to showcase production-grade capabilities across modern software disciplines:

1. **AI Systems Engineering:** Nuanced orchestrator managing client-side WebGPU Prompt APIs, multi-model fallback cascades, and context token optimization.
2. **Defensive Privacy Architecture:** Hardened client-side PII sanitization ensuring compliance with modern enterprise data protection standards (GDPR, UU PDP).
3. **Advanced Frontend Engineering:** Turborepo monorepo orchestration, Next.js 15 App Router, 60 FPS HTML5 Canvas physics graph rendering, Tiptap ProseMirror extensions, and Tailwind CSS 4 design systems.
4. **Cross-Platform Extension Architecture:** Manifest V3 background service workers, content scripts, and side panel APIs communicating with web application backends.

---

*Submitted to Google #BuildHybridAI 2026. All intellectual property and code authored by Tino Nurcahya.*

