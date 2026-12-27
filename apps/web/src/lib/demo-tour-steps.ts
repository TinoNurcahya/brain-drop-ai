export type TourPlacement = "right" | "left" | "bottom" | "top";

export interface DemoTourLocaleCopy {
  roomLabel: string;
  title: string;
  body: string;
  tip: string;
}

export interface DemoTourStep {
  id: string;
  route: "/notes" | "/graph" | "/flashcards" | "/capture" | "/dashboard";
  selector: string;
  preferredPlacement: TourPlacement;
  padding: number;
  scrollBlock?: ScrollLogicalPosition;
  copy: {
    en: DemoTourLocaleCopy;
    id: DemoTourLocaleCopy;
  };
}

export const DEMO_TOUR_UI_COPY = {
  en: {
    back: "Back",
    next: "Next",
    finish: "Explore Demo Vault",
    skip: "Skip tour",
    closeAria: "Close guided tour",
    kbdHint: "← / → navigate · Esc close",
    tourLabel: "Guided Tour",
  },
  id: {
    back: "Kembali",
    next: "Lanjut",
    finish: "Jelajahi Vault Demo",
    skip: "Lewati tur",
    closeAria: "Tutup panduan tur",
    kbdHint: "← / → navigasi · Esc tutup",
    tourLabel: "Panduan Tur",
  },
} as const;

export const DEMO_TOUR_STEPS: DemoTourStep[] = [
  {
    id: "notes-semantic-search",
    route: "/notes",
    selector: '[data-tour="notes-semantic-search"]',
    preferredPlacement: "right",
    padding: 8,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Notes · Search",
        title: "Hybrid On-Device Semantic Search",
        body: "Filter 15 preloaded research notes in 0ms by title or #tags, then let the 350ms on-device semantic ranker surface conceptually related notes with a match score.",
        tip: 'Try typing "prevent leaking secrets" or press ⌘K anytime to jump across rooms.',
      },
      id: {
        roomLabel: "Notes · Pencarian",
        title: "Pencarian Semantik Lokal Hibrida",
        body: "Saring 15 catatan riset secara instan (0ms) lewat judul atau #tag, lalu biarkan peringkat semantik lokal (350ms) menemukan catatan yang relevan secara konsep lengkap dengan persentase kecocokan.",
        tip: 'Coba ketik "prevent leaking secrets" atau tekan ⌘K kapan saja untuk berpindah ruang.',
      },
    },
  },
  {
    id: "notes-editor-canvas",
    route: "/notes",
    selector: '[data-tour="notes-editor-canvas"]',
    preferredPlacement: "left",
    padding: 6,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Notes · Manuscript",
        title: "Local-First Manuscript Canvas",
        body: "Write in distraction-free Markdown backed by browser storage. Pause typing for 3 seconds and local Chrome Gemini Nano automatically refreshes your summary and topic tags.",
        tip: "Everything you draft stays private on your own hardware with zero sign-up wall.",
      },
      id: {
        roomLabel: "Notes · Manuskrip",
        title: "Kanvas Manuskrip Lokal Tanpa Distraksi",
        body: "Tulis catatan Markdown yang langsung tersimpan di memori browser. Berhenti mengetik sejenak dan Gemini Nano lokal otomatis memperbarui ringkasan serta tag topikmu.",
        tip: "Seluruh draf tetap privat di perangkatmu sendiri tanpa wajib login atau lock-in cloud.",
      },
    },
  },
  {
    id: "notes-ai-inspector",
    route: "/notes",
    selector: '[data-tour="notes-ai-inspector"]',
    preferredPlacement: "left",
    padding: 6,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Notes · Inspector",
        title: "Local Inspector: Simplify, Expand & Translate",
        body: "Inspect live engine latency, run on-device ELI5 simplification, link related notes, or Expand and Translate manuscripts into 5 languages inside a safe preview drawer.",
        tip: "Transformations never overwrite your manuscript automatically—choose Append, Replace, or Save New.",
      },
      id: {
        roomLabel: "Notes · Inspektor",
        title: "Inspektor Lokal: Ringkas, Kembangkan & Terjemahkan",
        body: "Pantau latensi inferensi, sederhanakan teks di perangkat, tautkan catatan terkait, atau gunakan Expand & Translate ke 5 bahasa dalam kotak pratinjau yang aman.",
        tip: "Hasil AI tidak pernah menimpa tulisanmu otomatis—pilih Append, Replace, atau Save New.",
      },
    },
  },
  {
    id: "notes-synthesize-btn",
    route: "/notes",
    selector: '[data-tour="notes-synthesize-btn"]',
    preferredPlacement: "right",
    padding: 8,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Notes · Synthesis",
        title: "Multi-Note Sanitized Cloud Synthesis",
        body: "Toggle Synthesize to select 2 or more vault notes and compile a unified research brief. Before any cloud request leaves Chrome, 6 classes of PII and API keys are redacted locally.",
        tip: "Saved briefs automatically link back to every source note inside your Knowledge Graph.",
      },
      id: {
        roomLabel: "Notes · Sintesis",
        title: "Sintesis Lintas-Catatan Tersensor",
        body: "Aktifkan Synthesize untuk memilih 2 catatan atau lebih dan merangkai ringkasan riset terpadu. Sebelum menyentuh cloud, 6 kelas data pribadi (PII) & kunci API disensor lokal lebih dulu.",
        tip: "Hasil sintesis otomatis tertaut kembali ke setiap catatan sumber di Peta Konstelasi.",
      },
    },
  },
  {
    id: "graph-constellation-stage",
    route: "/graph",
    selector: '[data-tour="graph-constellation-stage"]',
    preferredPlacement: "bottom",
    padding: 10,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Graph · Constellation",
        title: "Locked Concentric Constellation Graph",
        body: "Explore all 15 evaluation notes arranged on degree-ranked radial orbits. High-connectivity hubs anchor inner rings with anti-collision labels so dense vaults never tangle.",
        tip: "Scroll to zoom for deeper label detail, or click any node to auto-pan and inspect connections.",
      },
      id: {
        roomLabel: "Graph · Konstelasi",
        title: "Peta Konstelasi Orbit Konsentris",
        body: "Telusuri ke-15 catatan demo yang tersusun rapi pada orbit radial berdasarkan jumlah koneksi. Node inti berada di cincin dalam dengan label anti-tabrakan agar graf tidak pernah kusut.",
        tip: "Scroll untuk zoom dan membuka detail label, atau klik simpul mana saja untuk fokus otomatis.",
      },
    },
  },
  {
    id: "flashcards-generate-btn",
    route: "/flashcards",
    selector: '[data-tour="flashcards-generate-btn"]',
    preferredPlacement: "bottom",
    padding: 8,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Flashcards · Leitner",
        title: "Leitner Recall Deck & 2-Step AI Review",
        body: "Turn any vault note into active-recall cards scheduled across 1-day, 3-day, and 7-day mastery boxes. Review, edit, or discard AI-drafted cards before committing them to your deck.",
        tip: "While studying, press Space to flip cards and keys 1, 2, or 3 to rate recall speed.",
      },
      id: {
        roomLabel: "Flashcards · Leitner",
        title: "Dek Leitner & Tinjauan Kartu AI 2-Tahap",
        body: "Ubah catatan apa pun menjadi kartu hafalan aktif berjadwal 1 hari, 3 hari, dan 7 hari. Tinjau, sunting, atau hapus draf kartu AI terlebih dahulu sebelum menyimpannya ke Box 01.",
        tip: "Saat belajar, tekan Space untuk membalik kartu dan tombol 1, 2, atau 3 untuk menilai ingatan.",
      },
    },
  },
  {
    id: "capture-desk-tabs",
    route: "/capture",
    selector: '[data-tour="capture-desk-tabs"]',
    preferredPlacement: "right",
    padding: 10,
    scrollBlock: "nearest",
    copy: {
      en: {
        roomLabel: "Capture · Clipper Desk",
        title: "The Clipper Desk & Live PII Shield",
        body: "Ingest raw thoughts via Quick Note, extract clean excerpts from URLs, dictate Voice Memos, or sync highlights from the Chrome MV3 Extension—with live client-side PII detection.",
        tip: "Paste an email address or mock API key to see the zero-leak sanitizer flag it instantly.",
      },
      id: {
        roomLabel: "Capture · Meja Klip",
        title: "Meja Klip & Perisai Deteksi PII Langsung",
        body: "Tangkap ide lewat Quick Note, ekstrak artikel dari URL, rekam Voice Memo, atau sinkronkan sorotan Ekstensi Chrome MV3—dilengkapi pemindaian PII lokal secara real-time.",
        tip: "Coba tempel alamat email atau kunci API palsu untuk melihat sanitizer menandainya seketika.",
      },
    },
  },
  {
    id: "dashboard-audit-csv",
    route: "/dashboard",
    selector: '[data-tour="dashboard-audit-csv"]',
    preferredPlacement: "bottom",
    padding: 10,
    scrollBlock: "center",
    copy: {
      en: {
        roomLabel: "Dashboard · Ledger",
        title: "Privacy Sovereignty & CSV Audit Export",
        body: "Audit every local Gemini Nano and sanitized Gemini 3.8 Flash inference across your session, inspect latency speedups, and export an RFC-4180 CSV ledger or full Markdown vault.",
        tip: "You are ready to explore! Replay this guide or click Exit Demo anytime from the top ribbon.",
      },
      id: {
        roomLabel: "Dashboard · Buku Besar",
        title: "Kedaulatan Privasi & Ekspor Audit CSV",
        body: "Audit setiap inferensi Gemini Nano lokal dan Gemini 3.8 Flash tersensor sepanjang sesi, pantau keunggulan latensi, dan unduh log audit CSV maupun ekspor penuh Markdown.",
        tip: "Kamu siap menjelajah! Putar ulang panduan ini atau klik Exit Demo kapan saja di pita atas.",
      },
    },
  },
];
