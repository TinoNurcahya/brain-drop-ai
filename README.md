# BrainDrop AI

[![Build](https://github.com/TinoNurcahya/brain-drop-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/TinoNurcahya/brain-drop-ai/actions)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase-AI_Logic-FFCA28?logo=firebase)](https://firebase.google.com/docs/ai-logic)
[![Built for #BuildHybridAI](https://img.shields.io/badge/%23BuildHybridAI-2026-4285F4?logo=google)](https://firebasehybridaihackathon.devpost.com/)

> **Capture anything, forget nothing — your second brain that never leaves your device.**

BrainDrop AI is a **Privacy-First Hybrid AI Knowledge Capture & Research Assistant** built with **Chrome Built-in AI (Gemini Nano 4)** and **Firebase AI Logic (Gemini 3.8 Flash)**.

Researchers, developers, and students open dozens of browser tabs every day—documentation, papers, engineering threads, and personal drafts—yet most of what they read vanishes into closed tabs or unsearchable notes.

BrainDrop AI helps users answer:

* **Where did that exact quote from 30 open tabs yesterday go?**
* **Can I use AI to tag, summarize, and search my notes without uploading private code or API keys?**
* **How do these scattered research clips connect across topics?**
* **How do I actually retain what I read a week later instead of passively hoarding highlights?**
* **How much of my thinking actually stayed local versus crossing into the cloud?**

Instead of functioning as another cloud-only AI wrapper, BrainDrop AI anchors every note, clip, and routine AI operation **locally inside browser memory first**, escalating to sanitized cloud intelligence only when deep cross-document reasoning is explicitly requested.

> ⚡ **1-Click Evaluator Sandbox:** Visit **`/demo`** (`https://brain.tinonurcahya.dev/demo`) to back up any personal vault in session, load a pre-built **15-note / 12-card Persona Arya research corpus**, and launch an automatic **8-step bilingual (`EN / ID`) cross-route guided tour** — zero registration required.

---

## 📚 Specification & Research Documentation

BrainDrop AI is specified across a mutually synchronized suite of engineering, design, and empirical research documents:

* **[RESEARCH_EVIDENCE.md](./docs/RESEARCH_EVIDENCE.md)** — Peer-Reviewed HCI & Cognitive Science Citations (DOIs), Cisco & OWASP LLM Security Benchmarks, and Empirical Telemetry Proof
* **[PRD.md](./docs/PRD.md)** — Product Requirements Document (Personas, Core Loops, Functional & Non-Functional Requirements)
* **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — Monorepo Topology, Hybrid Inference Flows, and Component Layers
* **[AI_SPEC.md](./docs/AI_SPEC.md)** — Prompt Templates, Chrome 138+ On-Device Runtime, Dual Cloud AI Engine, and 8-Class PII Sanitization
* **[DATABASE.md](./docs/DATABASE.md)** — Sovereign IndexedDB Vault Persistence, Portable Backup Schema, and Optional Cloud Sync Architecture
* **[DESIGN_RULES.md](./docs/DESIGN_RULES.md)** — Archival Editorial UI/UX Rules (`60–30–10` Parchment / Obsidian / Acid-Lime, Typography Scale, Compliance Audit)
* **[SUBMISSION.md](./docs/SUBMISSION.md)** — Google `#BuildHybridAI` 2026 Evaluation Kit & 3-Minute Judges' Walkthrough
* **[GAP.md](./docs/GAP.md)** — Competitive Benchmark Matrix (Notion AI, Obsidian, Readwise Reader, Mem.ai)
* **[SPRINT.md](./docs/SPRINT.md)** · **[IMPLEMENTATION_STATUS.md](./docs/IMPLEMENTATION_STATUS.md)** · **[MEDIA_LIBRARY.md](./docs/media/MEDIA_LIBRARY.md)**

---

## ✨ Core Idea

The central idea behind BrainDrop AI is simple:

**Your raw thinking belongs on your own hardware; cloud models should only ever see scrubbed abstractions when deep synthesis is worth the trip.**

Suppose you clip a private engineering draft containing real credentials:

```text
Send staging metrics to arya.dev@company.io with key api_key=demo_98a7bc65de43fg21
from internal host 192.168.10.42 before Friday's architecture review.
```

Before any cloud fallback (`Expand`, `Translate`, `Multi-Note Synthesis`, or `Flashcards`) leaves the browser, `@braindrop/core`'s deterministic sanitizer masks all 8 sensitive entity & credential classes client-side:

```text
Send staging metrics to [REDACTED_EMAIL] with key [REDACTED_SECRET]
from internal host [REDACTED_IP] before Friday's architecture review.
```

Routine tasks—auto-tagging, executive summaries, ELI5 simplification, conceptual semantic search, and graph linking—never leave browser memory at all (`0` network bytes).

### Core Loop

```text
CAPTURE (Chrome MV3 Extension Bridge / SSRF-Hardened Clipper Desk)
 ↓
ON-DEVICE TRIAGE (Chrome 138+ Gemini Nano · < 45 ms · 0 B Egress)
 ↓
CLIENT-SIDE PII SANITIZATION (8 Deterministic Secret & PII Classes)
 ↓
CONNECT (Locked Concentric Constellation Graph)
 ↓
RECALL (3-Box Leitner Deck · 2-Step AI Draft Review)
 ↓
AUDIT & ARCHIVE (IndexedDB Vault · .md, .csv, .json & .zip Portable Backup)
```

---

## 📸 Product Showcase & Responsive Preview

All 6 application routes plus the **8-Step Demo Guided Tour** are captured across **Desktop (`1440×900`)** and **Responsive Mobile (`390×844`)** viewports in both **Light Mode (`Parchment #FFFCF8`)** and **Dark Mode (`Obsidian #12110E`)** inside [`./docs/screenshot/`](./docs/screenshot/).

### 1. Live Dual-Theme Transition — Obsidian Dark ↔ Parchment Light (`/notes`)

| Obsidian Dark (`#12110E`) ↔ Parchment Light (`#FFFCF8`) — Live SVG Tendril-Web Mask Transition |
| :---: |
| ![BrainDrop Dual-Theme Live Transition](./docs/screenshot/theme-transition-venom.png) |

### 2. Editorial Scrollytelling Landing (`/`)

| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Landing Desktop](./docs/screenshot/landing-hero-desktop.png) | <img src="./docs/screenshot/landing-mobile.png" width="210" alt="Landing Mobile" /> |

### 3. 1-Click `/demo` Sandbox & 8-Step Bilingual Guided Spotlight Tour

| Step 01/08 — Semantic Search Spotlight (`/notes`, Light) | Step 08/08 — Audit Ledger & Export CSV (`/dashboard`, Dark) |
| :---: | :---: |
| ![Demo Guided Tour Step 1 Light](./docs/screenshot/demo-tour-desktop-light.png) | ![Demo Guided Tour Step 8 Dark](./docs/screenshot/demo-tour-dashboard-dark.png) |

### 4. Manuscript Notes Workspace & Local Inspector (`/notes`)

| Desktop — Light Mode (`1440×900`) | Desktop — Dark Mode (`1440×900`) |
| :---: | :---: |
| ![Notes Desktop Light](./docs/screenshot/notes-desktop-light.png) | ![Notes Desktop Dark](./docs/screenshot/notes-desktop-dark.png) |

| Mobile — Light (`390×844`) | Mobile — Dark (`390×844`) |
| :---: | :---: |
| <img src="./docs/screenshot/notes-mobile-light.png" width="210" alt="Notes Mobile Light" /> | <img src="./docs/screenshot/notes-mobile-dark.png" width="210" alt="Notes Mobile Dark" /> |

### 5. Telemetry & Privacy Ledger (`/dashboard`)

| Desktop — Light Mode (`1440×900`) | Desktop — Dark Mode (`1440×900`) |
| :---: | :---: |
| ![Dashboard Desktop Light](./docs/screenshot/dashboard-desktop-light.png) | ![Dashboard Desktop Dark](./docs/screenshot/dashboard-desktop-dark.png) |

| Mobile — Light (`390×844`) | Mobile — Dark (`390×844`) |
| :---: | :---: |
| <img src="./docs/screenshot/dashboard-mobile-light.png" width="210" alt="Dashboard Mobile Light" /> | <img src="./docs/screenshot/dashboard-mobile-dark.png" width="210" alt="Dashboard Mobile Dark" /> |

### 6. The Clipper Desk & Constellation Graph (`/capture`, `/graph`)

| The Clipper Desk (`/capture`) — Light | The Clipper Desk (`/capture`) — Dark |
| :---: | :---: |
| ![Capture Desktop Light](./docs/screenshot/capture-desktop-light.png) | ![Capture Desktop Dark](./docs/screenshot/capture-desktop-dark.png) |

| Constellation Graph (`/graph`) — Light | Constellation Graph (`/graph`) — Dark |
| :---: | :---: |
| ![Graph Desktop Light](./docs/screenshot/graph-desktop-light.png) | ![Graph Desktop Dark](./docs/screenshot/graph-desktop-dark.png) |

| Capture — Mobile (Light) | Capture — Mobile (Dark) | Graph — Mobile (Light) | Graph — Mobile (Dark) |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshot/capture-mobile-light.png" width="210" alt="Capture Mobile Light" /> | <img src="./docs/screenshot/capture-mobile-dark.png" width="210" alt="Capture Mobile Dark" /> | <img src="./docs/screenshot/graph-mobile-light.png" width="210" alt="Graph Mobile Light" /> | <img src="./docs/screenshot/graph-mobile-dark.png" width="210" alt="Graph Mobile Dark" /> |

### 7. The Leitner Recall Deck (`/flashcards`)

| Desktop — Light Mode (`1440×900`) | Desktop — Dark Mode (`1440×900`) |
| :---: | :---: |
| ![Flashcards Desktop Light](./docs/screenshot/flashcards-desktop-light.png) | ![Flashcards Desktop Dark](./docs/screenshot/flashcards-desktop-dark.png) |

| Mobile — Light (`390×844`) | Mobile — Dark (`390×844`) |
| :---: | :---: |
| <img src="./docs/screenshot/flashcards-mobile-light.png" width="210" alt="Flashcards Mobile Light" /> | <img src="./docs/screenshot/flashcards-mobile-dark.png" width="210" alt="Flashcards Mobile Dark" /> |

> 📂 **Full 25-Screenshot Archive**: Browse all routes (`/`, `/notes`, `/dashboard`, `/capture`, `/graph`, `/flashcards`, plus the `/demo` 8-Step Guided Tour) across Desktop & Mobile in Light & Dark Mode inside [`./docs/screenshot/`](./docs/screenshot/).

---

## 🔬 Problem — Backed by Peer-Reviewed Research & Security Benchmarks

Every architectural choice in BrainDrop AI directly addresses a documented empirical failure mode in knowledge work and cloud-only AI tooling (full citations & DOIs in [`docs/RESEARCH_EVIDENCE.md`](./docs/RESEARCH_EVIDENCE.md)):

| Documented Failure Mode | Verified Empirical Evidence & Standards | BrainDrop AI Solution |
| :--- | :--- | :--- |
| **Browser Tab Overload & Context Loss** | **59%** of users hold tabs they know should be closed, **30%** report tab hoarding, **28%** struggle to relocate tabs, and **25%** suffered browser/system crashes from open tabs (*Chang et al., ACM CHI 2021*, [DOI](https://doi.org/10.1145/3411764.3445585)). | **Chrome MV3 Side Panel Clipper & `/capture`** saves excerpts with exact URL, title, and timestamp locally in `< 15 ms` so tabs can be closed immediately without losing provenance. |
| **Context-Switching Cognitive Tax** | Interruptions and tool-switching force workers to compensate with speed at the cost of significantly elevated stress, frustration, and mental effort (*Mark, Gudith, & Klocke, ACM CHI 2008*, [DOI](https://doi.org/10.1145/1357054.1357072)). | **Unified 5-Room Workspace + `⌘K` Palette + Hybrid Semantic Search** unifies clipping, writing, graph exploration, and active recall inside one keyboard-first local vault. |
| **Cloud GenAI Privacy Leakage** | **48%** of organizations admit employees enter non-public company data into GenAI tools (**62%** internal processes, **45%** employee info, **38%** customer info); **63%** restrict inputs and **27%** banned GenAI (*Cisco 2024 Data Privacy Benchmark Study*; **OWASP LLM02: Sensitive Information Disclosure**). | **On-Device-First Hybrid Routing**: Tagging, summaries, ELI5 simplification, and semantic search stay **100% local** (`Gemini Nano`). Cloud tasks (`Gemini 3.8 Flash`) pass through an **8-class client PII & secret sanitizer** first. |
| **Forgetting Curve After Reading** | Passive reading decays rapidly along an exponential forgetting curve (*Murre & Dros, PLOS ONE 2015*, [DOI](https://doi.org/10.1371/journal.pone.0120644)); active recall (*Roediger & Karpicke, 2006*) and spaced repetition (*Cepeda et al., 2006*) drive durable retention. | **3-Box Leitner Recall Deck (`/flashcards`)** with **2-Step Human Draft Review & Edit** before committing AI-generated cards to 1-day, 3-day, and 7-day mastery intervals. |

---

## 🚀 Key Features

### 1. Chrome Extension MV3 (`v1.0.0`) & The Clipper Desk (`/capture`)
- **60–30–10 Editorial Clipper + Private Vault Bridge**: Dual-mode Obsidian/Parchment Chrome MV3 extension with floating `Clip to BrainDrop` selection trigger, XSS-safe persistent Side Panel, direct same-origin `postMessage` browser vault bridge (zero serverless cold-start loss & zero cross-user leakage), and `X-Vault-Token` isolated sync target (`Auto`, `brain.tinonurcahya.dev`, or `localhost:3000`).
- **SSRF-Hardened Multi-Modal Capture Desk**: Capture via **Quick Note**, **Web Clipper URL Extraction** (protected against loopback, RFC-1918 private IPs, and cloud metadata SSRF with a `512 KB` stream cap & HTML entity decoder), **Web Speech Voice Memo**, or automatic **Extension Bridge Sync**, with a live client-side PII pre-flight detector.

### 2. Smart Manuscript Canvas & Local Inspector (`/notes`)
- Distraction-free **Tiptap Markdown** editor saved locally with automatic background Gemini Nano triage (summaries & `#tags`).
- **Local Inspector** right rail displaying live inference tier (`Gemini Nano · Local` vs. `Gemini 3.8 Flash · Cloud`) and latency `ms`, featuring **Simplify (ELI5)**, **Find Related Notes**, **Expand Note**, and **5-Language Translate** (`Indonesian`, `English`, `Japanese`, `Spanish`, `Mandarin`).
- **Safe Preview Drawer**: `Expand` and `Translate` never overwrite your manuscript silently—inspect the output first and choose **Append**, **Replace**, or **Save New** (automatically linked in the graph).

### 3. Hybrid On-Device Semantic Search (`/notes` & `⌘K`)
- Combines **`0 ms` instant lexical matching** while typing with a **`350 ms` debounced on-device semantic ranker** (Chrome Built-in Gemini Nano when available + deterministic conceptual-cluster affinity index).
- Conceptual queries such as `"prevent leaking secrets"` or `"spaced memory"` surface relevant privacy or Leitner notes with monospace relevance percentages (e.g. `95% match`).

### 4. Multi-Note Sanitized Cloud Synthesis
- Toggle **Synthesize** in `/notes` to multi-select 2+ vault notes and generate a **Comprehensive Brief**, **Comparative Analysis**, or **Actionable Roadmap** via sanitized Firebase AI Logic, saving the output as a new note automatically linked back to every source.

### 5. Locked Concentric Constellation Graph (`/graph`)
- Renders your vault on **deterministic degree-ranked concentric radial orbits** at 60 FPS on HTML5 Canvas—eliminating the hairball tangling of unconstrained force-directed dragging at 50–100+ nodes.
- Features astronomical `1px` dashed orbital hairlines, **screen-space anti-collision Level-of-Detail (LOD) labels**, toggleable AI cross-links, and smooth camera auto-pan when selecting nodes.

### 6. Leitner Recall Deck & 2-Step AI Draft Review (`/flashcards`)
- Hardware-accelerated 3D flip index cards scheduled across **Box 01 (1-day)**, **Box 02 (3-day)**, and **Box 03 (7-day mastered)** with keyboard shortcuts (`Space` to flip, `← / →` to browse, `1 / 2 / 3` to rate).
- **2-Step Human-in-the-Loop Generation**: Click **Generate from Note** to draft Q&A cards, then edit questions, answers, difficulty levels, add blank cards, or delete weak prompts before clicking **Save N Cards to Deck**.

### 7. Telemetry, Privacy Ledger & Portable Backup (`/dashboard`)
- Real-time accounting of **On-Device Sovereignty Ratio**, **Inference Latency Benchmark** (`Gemini Nano` vs. `Gemini 3.8 Flash`), **Vault Topics**, **30-Day Vault Activity**, and a filterable **Hybrid Inference Audit Ledger**.
- **Sovereign IndexedDB & Cross-Device Portability**: All notes, Trash, Leitner study cards, and telemetry persist in browser **IndexedDB** (`braindrop_sovereign_vault`, auto-migrated from `localStorage`). Includes 1-click **Export Vault (`.md`)**, **Export CSV** (RFC-4180 audit log), **Export Backup (`.json`)**, **Export Archive (`.zip` Obsidian-compatible multi-file bundle)**, and **Import Backup (`.json` / `.md`)** restore.

### 8. 30-Day Trash (Soft-Delete & Auto-Purge)
- Deleting notes (`/notes`) or study cards (`/flashcards`) moves them safely to a **30-day Trash** tab with an instant **Undo** toast, live countdown (`30d left`), **read-only Trash preview** for notes, 1-click **Restore**, 2-click **Empty Trash** confirmation, and automatic expiration purging after 30 days.

### 9. 1-Click `/demo` Sandbox & 8-Step Bilingual Guided Tour
- Visiting `/demo` safely snapshots your personal vault & trash into `sessionStorage`, loads **15 interconnected Persona Arya research notes + 12 Leitner cards**, and automatically launches an **8-step bilingual (`EN / ID`) Archival SVG Cutout Spotlight Tour** traversing `/notes` → `/graph` → `/flashcards` → `/capture` → `/dashboard`.
- Replay anytime via **`Guided Tour`** in the top hairline ribbon or **`⌘K`**, and restore your original vault cleanly with **`Exit Demo`**.

### 10. Global `EN / ID` Localization, Venom Dual-Theme & Offline PWA
- Instant **English ↔ Bahasa Indonesia** switching synchronized across the Landing Page, all 5 Workspace rooms, modals, Trash, HUD, error boundaries, and Guided Tour (accessible via `⌘K`, mobile drawer, Landing `MENU`, and Tour card).
- Live **ViewTransition SVG Tendril-Web Mask** smoothly revealing **Parchment (`#FFFCF8`) ↔ Obsidian (`#12110E`)** surfaces, backed by an **Offline App Shell Service Worker** (`/sw.js`) + PWA Manifest (`/manifest.webmanifest`) so the entire vault reloads offline without internet.

---

## 🤖 Hybrid AI Architecture & Privacy Boundaries

BrainDrop AI enforces a strict separation between **on-device inference**, **deterministic client logic**, and **sanitized cloud synthesis**:

| Layer | Runtime Engine | Responsibilities | Outbound Network |
| :--- | :--- | :--- | :--- |
| **On-Device AI** | Chrome 138+ Built-in AI (`LanguageModel`, `Translator`, legacy `window.ai`) + Local Semantic Index | Auto-tagging, quick summaries, ELI5 simplification, local translation, hybrid semantic search, note-to-note link discovery | **0 bytes** (100% in browser memory) |
| **Deterministic Client Logic** | TypeScript (`@braindrop/core` + Zustand + IndexedDB) | 8-class PII & secret regex redaction, concentric radial orbit math, screen-space LOD collision, Leitner scheduling, 30-day Trash auto-purge, PKZIP `.zip` / `.json` / `.md` / RFC-4180 `.csv` backup & restore | **0 bytes** |
| **Sanitized Cloud AI** | Dual Server Gemini Engine (`GEMINI_API_KEY` REST + `firebase/ai` `Gemini 3.8 Flash`) + Rate Limiter | Multi-note synthesis, analytical manuscript expansion, 5-language technical translation, flashcard draft extraction (with instant offline fallback) | **Sanitized text only** (`[REDACTED_*]` tokens) |

### System Topology

```text
┌──────────────────────────────────────────────────────────┐
│                 User (Chrome Desktop / PWA)              │
└─────────────┬────────────────────────────┬───────────────┘
              │                            │
              ▼                            ▼
┌───────────────────────────┐  ┌───────────────────────────┐
│  Chrome Extension (MV3)   │  │   Next.js 15 Workspace    │
│  • Floating Selection Clip│  │   • /capture  • /notes    │
│  • XSS-Safe Side Panel    │─►│   • /graph    • /flashcards│
│  • Configurable Endpoint  │  │   • /dashboard • /demo    │
└───────────────────────────┘  └─────────────┬─────────────┘
                                             │
              ┌──────────────────────────────┴──────────────────────────────┐
              ▼                                                             ▼
┌────────────────────────────────────────┐    ┌────────────────────────────────────────┐
│     On-Device Tier (0 B Egress)        │    │   Deterministic Privacy Gate           │
│  • Chrome Built-in AI (Gemini Nano 4)  │    │   @braindrop/core sanitize()           │
│  • 0ms Lexical + 350ms Semantic Index  │    │   Scrubs: Email, API Keys, Cards,      │
│  • Local Storage / IndexedDB Vault     │    │   Phones, NIK/SSN, Internal IPv4       │
└────────────────────────────────────────┘    └───────────────────┬────────────────────┘
                                                                  │ Sanitized Payload +
                                                                  │ Firebase App Check
                                                                  ▼
                                              ┌────────────────────────────────────────┐
                                              │   Firebase AI Logic (Gemini Flash)     │
                                              │   • Multi-Note Synthesis               │
                                              │   • Expand & 5-Language Translate      │
                                              │   • Flashcard Draft Generation         │
                                              │   (Deterministic Offline Fallback)     │
                                              └────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, React 19, TypeScript 5 Strict Mode) |
| **Monorepo Orchestration** | Turborepo (`apps/web`, `apps/extension`, `packages/core`, `packages/ai-logic`) |
| **Hybrid AI Runtime** | Chrome 138+ Built-in AI (`LanguageModel`, `Translator`, `window.ai`) + Google Gemini `gemini-3.8-flash` Server API + Firebase AI Logic (`firebase/ai`) & App Check |
| **Rich Editor & Canvas** | Tiptap / ProseMirror (Markdown + Task Lists), Custom 60 FPS HTML5 Canvas Radial Constellation Engine |
| **State & Persistence** | Zustand (`persist` middleware), Browser IndexedDB (`braindrop_sovereign_vault`) + Portable `.json`/`.zip` Backup, Offline PWA Service Worker (`/sw.js`) |
| **Security & Hardening** | 8-Class Client PII/Secret Redactor, SSRF URL & Redirect Validator (`512 KB` stream cap), Per-IP Sliding-Window Rate Limiter, Strict CSP & HTTP Security Headers |
| **Motion & Styling** | Tailwind CSS 4, GSAP ScrollTrigger + Lenis (Landing Scrollytelling), Framer Motion, Native View Transition API + Live SVG Masks |
| **Companion Extension** | Chrome Extension Manifest V3 (Service Worker, Side Panel API, Content Script, Pure-Node PNG Icon & Zip Packager) |

---

## 📁 Monorepo Structure

```text
braindrop-ai/
├── apps/
│   ├── web/
│   │   ├── public/
│   │   │   ├── braindrop-extension.zip       # Built Chrome MV3 extension bundle
│   │   │   └── images/                       # Editorial photography & tactile grain
│   │   └── src/
│   │       ├── app/
│   │       │   ├── page.tsx                  # Editorial scrollytelling landing (/)
│   │       │   ├── demo/page.tsx             # 1-click Demo Sandbox entry (/demo)
│   │       │   ├── manifest.ts               # Offline PWA Web App Manifest
│   │       │   ├── not-found.tsx             # Bilingual editorial 404 page
│   │       │   ├── (dashboard)/              # /capture, /notes, /graph, /flashcards, /dashboard
│   │       │   └── api/                      # /api/ai/{analyze,transform,synthesize,flashcards}, /api/clips
│   │       ├── components/
│   │       │   ├── editor/                   # TiptapEditor, AIInspector, SynthesisStudioModal
│   │       │   ├── graph/                    # KnowledgeGraphCanvas (Locked Concentric Orbits)
│   │       │   ├── landing/                  # ExperimentLanding, WaltonHud, ConjoinedControl
│   │       │   ├── layout/                   # Navbar, DemoModeBanner, DemoGuidedTour, FluidCursor, ThemeProvider, LocaleProvider
│   │       │   └── navigation/               # WorkspaceCommandPalette (⌘K + Semantic Search)
│   │       ├── lib/                          # semantic-search, demo-fixtures, demo-tour-steps, workspace-i18n, trash-utils, venom-theme-transition
│   │       └── stores/                       # notes-store, flashcards-store, telemetry-store, tour-store
│   └── extension/                            # Chrome MV3 Clipper (v1.0.0, 60-30-10 Obsidian/Parchment)
│       ├── manifest.json, background.js, content.js, styles.css
│       ├── popup.html/js, sidepanel.html/js
│       └── scripts/                          # generate-icons.js (Obsidian B PNGs) & package-extension.js
├── packages/
│   ├── core/                                 # Shared types, 8-class PII/secret sanitizer, SSRF validator, PKZIP builder, formatters
│   └── ai-logic/                             # Chrome 138+ LanguageModel/Translator runner, hybrid router, prompt templates
├── docs/
│   ├── screenshot/                           # 25 Desktop & Mobile Light/Dark showcase screenshots
│   └── *.md                                  # RESEARCH_EVIDENCE, PRD, ARCHITECTURE, AI_SPEC, DATABASE, DESIGN_RULES, SUBMISSION, GAP
├── tests/unit/                               # Automated node:test suites (PII sanitizer, SSRF guard, Trash math, PKZIP & Chrome 138+ AI)
├── package.json
└── turbo.json
```

---

## ⚡ Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Optional)

```bash
cp apps/web/.env.example apps/web/.env.local
```

*(Note: BrainDrop AI works out of the box with zero API keys via on-device Chrome Built-in AI and deterministic local fallbacks. Add `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) in `apps/web/.env.local` — and in Vercel Environment Variables for production — to activate live `gemini-3.8-flash` cloud synthesis, expansion, translation, and flashcard drafting.)*

### 3. Run the Development Server & Verification Suite

```bash
npm run dev          # Start Next.js workspace on http://localhost:3000
npm test             # Run automated unit tests (PII sanitizer, SSRF guard, Trash, PKZIP, Chrome 138+ AI)
npm run typecheck    # Run strict TypeScript verification across all workspaces
```

Open `http://localhost:3000` (or jump straight into `http://localhost:3000/demo` for the 15-note guided walkthrough).

### 4. Build & Load the Chrome Extension (MV3)

```bash
npm --workspace apps/extension run build
```

1. Open `chrome://extensions/` and enable **Developer mode**.
2. Click **Load unpacked** → select `apps/extension/dist/` (or extract `apps/web/public/braindrop-extension.zip`).
3. Choose your **Sync target** (`Auto`, `brain.tinonurcahya.dev`, or `localhost:3000`) inside the extension popup.

---

## 🔐 Privacy & Design Principles

### Privacy Guarantees
- **On-Device First:** Routine AI operations stay inside browser memory with zero network payload.
- **Deterministic Zero-Leak Gate:** 6 entity classes (`Email`, `API Keys`, `Cards`, `Phones`, `NIK/SSN`, `IPv4`) are masked locally before any cloud egress.
- **Full Portability & Control:** Export your entire vault as Markdown (`.md`) or audit telemetry as RFC-4180 CSV (`.csv`), and recover accidental deletions for 30 days in Trash.

### Editorial Design Discipline (`60–30–10`)
- **Surface / Ink / Accent:** Warm Parchment (`#FFFCF8`) ↔ Obsidian (`#12110E`) × Acid-Lime (`#E7E72B`) across both web and Chrome Extension.
- **Typography:** `IBM Plex Serif` for scholarly headings paired with `Mona Sans` for reading clarity, reserving system monospace strictly for telemetry data and code.
- **Calm Archival Geometry:** Sharp `0px` architectural framing across workspace tools, zero decorative pill badges, zero uppercase eyebrow kickers, and full `prefers-reduced-motion` compliance.

---

## ✅ Implementation Status

- [x] Editorial scrollytelling landing page (`/`) with interactive Live Redaction Gate & `EN / ID` support
- [x] Five-room workspace (`/capture`, `/notes`, `/graph`, `/flashcards`, `/dashboard`) in Light & Dark modes
- [x] Live SVG tendril-web ViewTransition theme switcher (`Parchment` ↔ `Obsidian`) & Archival Reticle cursor
- [x] `Expand` & 5-language `Translate` with safe preview (`Append` / `Replace` / `Save New`)
- [x] Hybrid on-device semantic search (`0 ms` lexical + `350 ms` conceptual `% match`) in `/notes` & `⌘K`
- [x] Multi-note sanitized cloud synthesis (`SynthesisStudioModal`)
- [x] Locked concentric radial orbits Knowledge Graph with anti-collision LOD labels (`/graph`)
- [x] 3-box Leitner Recall Deck with 2-step editable AI draft review (`/flashcards`)
- [x] Persisted IndexedDB Telemetry & Privacy Ledger with `.md`, RFC-4180 `.csv`, `.json` backup, `.zip` archive & restore importer (`/dashboard`)
- [x] 30-day Trash (soft-delete, Undo toast, read-only preview, auto-purge) in `/notes` & `/flashcards`
- [x] 1-click `/demo` sandbox (15 notes / 12 cards) with 8-step bilingual cross-route guided spotlight tour
- [x] Global `EN / ID` workspace localization, Offline PWA Service Worker (`/sw.js`), CSP & SSRF hardening, and automated `node:test` CI suite
- [x] Redesigned Chrome Extension MV3 (`v1.0.0`, 60–30–10 theme, private browser vault bridge, configurable sync, XSS-safe Side Panel)
- [x] Peer-reviewed research & security validation documentation (`docs/RESEARCH_EVIDENCE.md`)

---

## 🏆 Hackathon & License

Built for **[Google #BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/)** — Web (Chrome) Track.  
Released under the **[Apache-2.0 License](./LICENSE)**.

---

## 👤 Author

**Tino Nurcahya**  
Junior Full-Stack Developer  
GitHub: [`@TinoNurcahya`](https://github.com/TinoNurcahya)

---

### BrainDrop AI

> **Capture anything, forget nothing —  
> your second brain that never leaves your device.**
