# BrainDrop AI — Chrome Web Store Publication Guide

> **Extension Name:** `BrainDrop AI — Web Clipper` (`v1.0.0`, Manifest V3)  
> **Store Upload Artifact:** `apps/extension/dist/braindrop-chrome-web-store.zip` (generated via `npm --workspace apps/extension run build`)  
> **Public Privacy Policy URL:** [`https://brain.tinonurcahya.dev/privacy`](https://brain.tinonurcahya.dev/privacy)  
> **Homepage & Support URL:** [`https://brain.tinonurcahya.dev`](https://brain.tinonurcahya.dev)

---

## 1. Build the Clean Chrome Web Store Package

Run the cross-platform packager from the repository root:

```bash
npm --workspace apps/extension run build
```

This produces two deterministic 11-file PKZIP archives containing zero development scripts or build metadata:

| Bundle Path | Target Audience | `host_permissions` |
| :--- | :--- | :--- |
| `apps/web/public/braindrop-extension.zip` | Website download & local developers | `https://brain.tinonurcahya.dev/*`, `http://localhost:3000/*`, `http://127.0.0.1:3000/*` |
| `apps/extension/dist/braindrop-chrome-web-store.zip` | **Chrome Web Store Dashboard upload** | `https://brain.tinonurcahya.dev/*` *(strictly production HTTPS)* |

Upload **`apps/extension/dist/braindrop-chrome-web-store.zip`** in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).

---

## 2. Store Listing Copy (Copy-Paste Ready)

- **Category:** `Productivity` → `Workflow & Planning` (or `Tools`)
- **Language:** `English`
- **Short Summary (≤ 132 characters):**
  > Privacy-first web clipper for BrainDrop AI. Save passages with source provenance locally and sync directly to your browser vault.
- **Detailed Description:**
  ```text
  BrainDrop AI — Web Clipper captures highlighted passages, technical documentation excerpts, and quick notes directly into your sovereign local BrainDrop AI vault (https://brain.tinonurcahya.dev).

  KEY CAPABILITIES
  • Floating Selection Clipper & Context Menu: Highlight any passage on a webpage and click "B Clip to BrainDrop" (or right-click → "Clip to BrainDrop") to save the excerpt alongside its exact source URL, page title, and timestamp.
  • Persistent Manifest V3 Side Panel: Browse, search, open original sources, or remove saved clips alongside your reading workflow without losing context.
  • Quick-Note Popup: Jot down quick research thoughts and inspect daily clip counters in a calm archival dual-theme (Parchment Light & Obsidian Dark).
  • Private Browser Vault Bridge: Transfers queued clips from chrome.storage.local directly into your open BrainDrop tab via same-origin messaging and per-browser X-Vault-Token isolation — zero mandatory sign-up and zero third-party ad tracking.
  ```

---

## 3. Privacy Practices Tab (Exact Permission Justifications)

### Single Purpose Description
> Allows users to clip highlighted text excerpts and quick research notes from web pages into their personal BrainDrop AI knowledge vault (`https://brain.tinonurcahya.dev`) with source URL and page title provenance.

### Permission Justifications

| Permission | Copy-Paste Justification for Chrome Web Store Reviewer |
| :--- | :--- |
| **`activeTab`** | Reads the active tab's title and URL strictly when the user explicitly clicks `"Clip to BrainDrop"` or saves a quick note from the extension popup so source provenance is attached to the clip. |
| **`contextMenus`** | Adds a single `"Clip to BrainDrop"` right-click context menu item on user text selections (`contexts: ["selection"]`). |
| **`sidePanel`** | Renders the extension's local clip library inside Chrome's native Side Panel so users can review, filter, and manage saved passages while reading. |
| **`storage`** | Persists the user's clipped excerpts, sync status flags, private `X-Vault-Token`, and selected vault endpoint locally inside `chrome.storage.local`. |
| **`host_permissions`** (`https://brain.tinonurcahya.dev/*`) | Allows the background service worker to sync user-captured clips to the user's paired BrainDrop AI vault endpoint (`/api/clips`) over HTTPS. |
| **`content_scripts`** (`<all_urls>`) | Renders the floating `"B Clip to BrainDrop"` selection button when the user highlights text on an article and bridges locally queued clips directly into the user's open BrainDrop web vault tab. No browsing history or background page text is collected unless the user clicks clip. |
| **Remote Code** | Select **"No, I am not using Remote code"** — all JavaScript and CSS are bundled statically inside the extension package. |

### Data Usage Disclosures
- **Data Collected:** *Website content* (strictly user-highlighted text excerpts, source URL, and page title when the user initiates a clip).
- **Certifications:** Check all three mandatory Chrome Web Store Developer Program Policy certifications (no sale of data to third parties, no use for purposes unrelated to the item's single purpose, no use for creditworthiness/lending).
- **Privacy Policy URL:** `https://brain.tinonurcahya.dev/privacy`
