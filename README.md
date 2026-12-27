# 🧠 BrainDrop AI

[![Build](https://github.com/TinoNurcahya/brain-drop-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/TinoNurcahya/brain-drop-ai/actions)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase-AI_Logic-FFCA28?logo=firebase)](https://firebase.google.com/docs/ai-logic)
[![Built for #BuildHybridAI](https://img.shields.io/badge/%23BuildHybridAI-2026-4285F4?logo=google)](https://firebasehybridaihackathon.devpost.com/)

> **Capture anything, forget nothing — your second brain that never leaves your device.**

BrainDrop AI is a privacy-first knowledge capture and research assistant built with **Firebase AI Logic Hybrid Inference**. Clip content from the web, organize notes with on-device semantic search & AI actions, visualize a locked concentric knowledge graph, and turn notes into Leitner flashcards — all while keeping your personal data on-device first.

> ⚡ **1-Click Evaluator Sandbox:** Visit **`/demo`** to load a 15-note / 12-card research corpus with an automatic **8-step bilingual (`EN / ID`) cross-route guided tour** — zero sign-up required.

---

## 🔬 Why BrainDrop? (Research-Backed Problem → Solution)

Every architectural pillar in BrainDrop AI addresses an empirically documented failure mode in personal knowledge work and cloud-only AI tooling (full citations & DOIs in [`docs/RESEARCH_EVIDENCE.md`](./docs/RESEARCH_EVIDENCE.md)):

| Documented Problem | Verified Evidence & Standards | BrainDrop AI Solution |
| :--- | :--- | :--- |
| **Browser Tab Overload & Lost Context** | **59%** of users hold tabs they know should be closed, **30%** report tab hoarding, **28%** struggle to relocate tabs, and **25%** experienced crashes from open tabs (*Chang et al., ACM CHI 2021*, [DOI](https://doi.org/10.1145/3411764.3445585)). | **Chrome MV3 Side Panel Clipper & `/capture`** saves excerpts with URL, title, and timestamp locally in `< 15 ms` so tabs can be closed without losing provenance. |
| **Context-Switching Stress** | Interruptions and tool-switching increase stress, frustration, and mental effort as workers compensate with speed (*Mark, Gudith, & Klocke, ACM CHI 2008*, [DOI](https://doi.org/10.1145/1357054.1357072)). | **Unified 5-Room Workspace + `⌘K` Palette + Hybrid Semantic Search** unifies clipping, writing, graph exploration, and recall in one keyboard-first local vault. |
| **Cloud GenAI Privacy Leakage** | **48%** of organizations report employees pasting non-public company data into GenAI tools; **63%** restrict inputs and **27%** banned GenAI (*Cisco 2024 Data Privacy Benchmark Study*; **OWASP LLM02: Sensitive Information Disclosure**). | **On-Device-First Hybrid AI**: Tagging, summaries, ELI5 simplification, and semantic ranking stay **100% local** (`Gemini Nano`). Cloud tasks (`Gemini 3.8 Flash`) pass through a **6-class client PII sanitizer** first. |
| **Forgetting Curve After Passive Reading** | Passive reading decays rapidly along the forgetting curve (*Murre & Dros, PLOS ONE 2015*, [DOI](https://doi.org/10.1371/journal.pone.0120644)); active recall (*Roediger & Karpicke, 2006*) and spaced repetition (*Cepeda et al., 2006*) drive durable retention. | **3-Box Leitner Recall Deck (`/flashcards`)** with **2-Step Draft Review & Edit** before committing AI-generated cards to 1-day, 3-day, and 7-day schedules. |

---

## 📸 Product Showcase & Responsive Preview

All 6 application routes are captured across **Desktop (`1440×900`)** and **Responsive Mobile (`390×844`)** viewports in both **Light Mode (`Parchment #FFFCF8`)** and **Dark Mode (`Obsidian #12110E`)** inside [`./docs/screenshot/`](./docs/screenshot/).

### 1. Live Dual-Theme Transition — Obsidian Dark ↔ Parchment Light (`/notes`)

| Obsidian Dark (`#12110E`) ↔ Parchment Light (`#FFFCF8`) — Live Symbiote Tendril-Web Mask Transition |
| :---: |
| ![BrainDrop Dual-Theme Live Transition](./docs/screenshot/theme-transition-venom.png) |

### 2. Editorial Scrollytelling Landing (`/`)

| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Landing Desktop](./docs/screenshot/landing-hero-desktop.png) | <img src="./docs/screenshot/landing-mobile.png" width="210" alt="Landing Mobile" /> |

### 3. Manuscript Notes Workspace & Hybrid AI Inspector (`/notes`)

| Desktop — Light Mode (`1440×900`) | Desktop — Dark Mode (`1440×900`) |
| :---: | :---: |
| ![Notes Desktop Light](./docs/screenshot/notes-desktop-light.png) | ![Notes Desktop Dark](./docs/screenshot/notes-desktop-dark.png) |

| Mobile — Light (`390×844`) | Mobile — Dark (`390×844`) |
| :---: | :---: |
| <img src="./docs/screenshot/notes-mobile-light.png" width="210" alt="Notes Mobile Light" /> | <img src="./docs/screenshot/notes-mobile-dark.png" width="210" alt="Notes Mobile Dark" /> |

### 4. Telemetry & Privacy Ledger (`/dashboard`)

| Desktop — Light Mode (`1440×900`) | Desktop — Dark Mode (`1440×900`) |
| :---: | :---: |
| ![Dashboard Desktop Light](./docs/screenshot/dashboard-desktop-light.png) | ![Dashboard Desktop Dark](./docs/screenshot/dashboard-desktop-dark.png) |

| Mobile — Light (`390×844`) | Mobile — Dark (`390×844`) |
| :---: | :---: |
| <img src="./docs/screenshot/dashboard-mobile-light.png" width="210" alt="Dashboard Mobile Light" /> | <img src="./docs/screenshot/dashboard-mobile-dark.png" width="210" alt="Dashboard Mobile Dark" /> |

### 5. The Clipper Desk & Constellation Graph (`/capture`, `/graph`)

| The Clipper Desk (`/capture`) — Light | The Clipper Desk (`/capture`) — Dark |
| :---: | :---: |
| ![Capture Desktop Light](./docs/screenshot/capture-desktop-light.png) | ![Capture Desktop Dark](./docs/screenshot/capture-desktop-dark.png) |

| Constellation Graph (`/graph`) — Light | Constellation Graph (`/graph`) — Dark |
| :---: | :---: |
| ![Graph Desktop Light](./docs/screenshot/graph-desktop-light.png) | ![Graph Desktop Dark](./docs/screenshot/graph-desktop-dark.png) |

| Capture — Mobile (Light) | Capture — Mobile (Dark) | Graph — Mobile (Light) | Graph — Mobile (Dark) |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshot/capture-mobile-light.png" width="210" alt="Capture Mobile Light" /> | <img src="./docs/screenshot/capture-mobile-dark.png" width="210" alt="Capture Mobile Dark" /> | <img src="./docs/screenshot/graph-mobile-light.png" width="210" alt="Graph Mobile Light" /> | <img src="./docs/screenshot/graph-mobile-dark.png" width="210" alt="Graph Mobile Dark" /> |

### 6. The Leitner Recall Deck (`/flashcards`)

| Desktop — Light Mode (`1440×900`) | Desktop — Dark Mode (`1440×900`) |
| :---: | :---: |
| ![Flashcards Desktop Light](./docs/screenshot/flashcards-desktop-light.png) | ![Flashcards Desktop Dark](./docs/screenshot/flashcards-desktop-dark.png) |

| Mobile — Light (`390×844`) | Mobile — Dark (`390×844`) |
| :---: | :---: |
| <img src="./docs/screenshot/flashcards-mobile-light.png" width="210" alt="Flashcards Mobile Light" /> | <img src="./docs/screenshot/flashcards-mobile-dark.png" width="210" alt="Flashcards Mobile Dark" /> |

> 📂 **Full 23-Screenshot Archive**: Browse all routes (`/`, `/notes`, `/dashboard`, `/capture`, `/graph`, `/flashcards`) across Desktop & Mobile in Light & Dark Mode inside [`./docs/screenshot/`](./docs/screenshot/).

---

## 🏗️ Architecture

```
On-Device (Gemini Nano 4)          Cloud (Gemini 3.8 Flash)
├── Auto-tag clips                 ├── Deep synthesis
├── Quick summarize                ├── Multi-doc analysis  
├── Semantic search                ├── Flashcard generation
├── Smart linking                  └── Translation
└── PII detection
         \                              /
          \── Firebase AI Logic ──────/
                    |
              Hybrid Router
           (prefer on-device)
```

## 🚀 Features

- **The Clipper Desk & Chrome Extension MV3 (`/capture`)** — Quick Note, URL article extraction, Voice Memo dictation, Chrome Side Panel clipper sync, and live client-side PII scanning
- **Smart Manuscript Notes & Local Inspector (`/notes`)** — Tiptap editor with background Gemini Nano summaries/tags, **Simplify**, **Expand & 5-Language Translate** (with safe Append / Replace / Save New preview), and **Multi-Note Sanitized Synthesis**
- **Hybrid On-Device Semantic Search (`/notes` & `⌘K`)** — `0ms` instant lexical match paired with a `350ms` debounced on-device conceptual & Gemini Nano ranker with monospace `% match` scores
- **Locked Concentric Constellation Graph (`/graph`)** — Degree-ranked radial orbits with screen-space anti-collision LOD labels, AI cross-links, and smooth camera auto-pan so 100+ note vaults never tangle
- **Leitner Recall Deck & 2-Step AI Review (`/flashcards`)** — 3D index cards across 1-day, 3-day, and 7-day boxes with inline review/editing of AI-drafted cards before saving
- **Telemetry & Privacy Ledger (`/dashboard`)** — Real-time on-device sovereignty ratio, latency benchmark, full **Markdown Vault Export**, and **RFC-4180 CSV Audit Log Export**
- **1-Click `/demo` Sandbox & 8-Step Guided Tour** — Pre-loaded 15-note / 12-card Persona Arya evaluation vault (safely backing up personal vaults in session) with an automatic bilingual (`EN / ID`) spotlight walkthrough + **Offline PWA Manifest**

## 📦 Monorepo Structure

| Package | Description |
|:--|:--|
| `apps/web` | Next.js 15 web application |
| `apps/extension` | Chrome Extension MV3 (Web Clipper) |
| `packages/core` | Shared TypeScript types & utilities |
| `packages/ai-logic` | Firebase AI Logic hybrid inference |

## 🛠️ Getting Started

```bash
npm install
npm run dev
npm run build
```

### Environment Variables

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

### Chrome Extension

1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" → select `apps/extension/`

## 🔑 Firebase Setup

- **Firebase AI Logic** (Gemini Nano 4 + Gemini 3.8 Flash)
- **Firebase Authentication** (Google Sign-In)
- **Cloud Firestore** (notes database)
- **Firebase App Check** (debug tokens accepted)

## 📚 Documentation Suite

BrainDrop AI features a comprehensive, enterprise-grade documentation suite matching the standard of production AI systems:

| Document | Description |
|:--|:--|
| [**RESEARCH_EVIDENCE.md**](./docs/RESEARCH_EVIDENCE.md) | Research Evidence & Problem Validation — Peer-reviewed HCI/cognitive studies, Cisco & OWASP LLM security benchmarks, and empirical telemetry proof. |
| [**PRD.md**](./docs/PRD.md) | Product Requirements Document — User personas, core loops, functional & non-functional requirements. |
| [**ARCHITECTURE.md**](./docs/ARCHITECTURE.md) | System Architecture Blueprint — Monorepo topology, Mermaid flowcharts, and component layers. |
| [**AI_SPEC.md**](./docs/AI_SPEC.md) | AI Behavioral Specification — Prompt templates, Prompt API runtime, Firebase AI Logic, and PII sanitization. |
| [**DATABASE.md**](./docs/DATABASE.md) | Database & Storage Manual — Cloud Firestore schema, App Check security rules, and demo fixtures. |
| [**DESIGN_RULES.md**](./docs/DESIGN_RULES.md) | Editorial UI/UX Design Rules — 60–30–10 Parchment/Obsidian/Acid-Lime palette, typography scale, and compliance checklist. |
| [**SPRINT.md**](./docs/SPRINT.md) | 15-Day Sprint Plan — Sequential roadmap with daily deliverables, DoD, and validation gates. |
| [**SUBMISSION.md**](./docs/SUBMISSION.md) | Hackathon Submission Kit — Judges' 1-click evaluation guide, compliance checklist, and pitch. |
| [**IMPLEMENTATION_STATUS.md**](./docs/IMPLEMENTATION_STATUS.md) | Implementation Audit — Verified package builds, test commands, and progress tracking. |
| [**GAP.md**](./docs/GAP.md) | Competitive GAP Analysis — Benchmark comparison against Notion AI, Obsidian, and Readwise. |
| [**MEDIA_LIBRARY.md**](./docs/media/MEDIA_LIBRARY.md) | Media & Asset Registry — 3-minute video storyboard, UI screenshots inventory, and badges. |

## 🏆 Hackathon

Built for [Google #BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/) — Web (Chrome) platform.

## 📄 License

[Apache License 2.0](LICENSE)

