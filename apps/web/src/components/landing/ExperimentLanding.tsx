"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Minus, Plus, Share2, X } from "lucide-react";
import { sanitize } from "@braindrop/core";
import { useLocale } from "@/components/layout/LocaleProvider";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { scrollToTarget, scrollToY } from "@/lib/smooth-scroll";
import { WALTON_COPY } from "@/lib/landing-walton-copy";
import type { VaultRoomItem } from "@/lib/landing-walton-copy";
import { CarveText } from "./CarveText";
import { ConjoinedLink, LiquidGooFilterDef } from "./ConjoinedControl";
import {
  PortalSchematicDiagram,
  SplitPortraitDiagram,
} from "./WaltonDiagrams";
import { WaltonHud } from "./WaltonHud";
import { VaultLivePreview } from "./VaultLivePreview";
import "@/styles/exp/landing-exp.css";

gsap.registerPlugin(ScrollTrigger);

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function invLerp(a: number, b: number, v: number): number {
  return clamp01((v - a) / (b - a));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function renderSanitized(text: string) {
  const parts = text.split(/(\[REDACTED_[A-Z_]+\])/g).filter(Boolean);
  if (parts.length === 0) return <span>…</span>;
  return parts.map((part, idx) =>
    part.startsWith("[REDACTED_") ? (
      <mark key={idx} className="wf-redacted-mark">
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

const CHAPTER_IDS = [
  "ch-hero",
  "ch-portal",
  "ch-split",
  "ch-proof",
  "ch-vault",
  "ch-hybrid",
  "ch-manifesto",
  "ch-faq",
] as const;

// Walton exact percentage Phase 2 cluster (9 items: 1-by-1 directional sliding chase top-right 88% -> bottom-left 9%)
const HERO_PHASE2 = [
  { kind: "chip", color: "#56544d", x: 88, y: -3, w: "clamp(22px, 2.2vw, 32px)", ratio: "4 / 3" },
  { kind: "photo", src: "/images/preview-notes.jpg", x: 80, y: -5, w: "clamp(46px, 4vw, 62px)", ratio: "4 / 5" },
  { kind: "photo", src: "/images/preview-graph.jpg", x: 69, y: -7, w: "clamp(78px, 8.4vw, 124px)", ratio: "3 / 2" },
  { kind: "photo", src: "/images/hybrid-overview.jpg", x: 50, y: -1, w: "clamp(120px, 14vw, 200px)", ratio: "3 / 2" },
  { kind: "photo", src: "/images/preview-capture.jpg", x: 42, y: 14, w: "clamp(78px, 8.4vw, 124px)", ratio: "16 / 9" },
  { kind: "photo", src: "/images/preview-flashcards.jpg", x: 28, y: 31, w: "clamp(56px, 5.9vw, 88px)", ratio: "7 / 10" },
  { kind: "chip", color: "#9b8b73", x: 22, y: 45, w: "clamp(32px, 4.1vw, 56px)", ratio: "4 / 3" },
  { kind: "photo", src: "/images/preview-dashboard.jpg", x: 14, y: 48, w: "clamp(78px, 8.5vw, 124px)", ratio: "3 / 2" },
  { kind: "chip", color: "#e7e72b", x: 9, y: 68, w: "clamp(24px, 3vw, 42px)", ratio: "4 / 3" },
] as const;

// Walton exact percentage Phase 3 constellation sweeping below [ 01 ] left-top -> center -> right-bottom (1-by-1 sliding chase)
const HERO_PHASE3 = [
  { kind: "photo", src: "/images/preview-notes.jpg", x: -4, y: -6, w: "clamp(92px, 11.5vw, 165px)", ratio: "5 / 4" },
  { kind: "photo", src: "/images/preview-capture.jpg", x: -1, y: 6, w: "clamp(160px, 21vw, 310px)", ratio: "4 / 3" },
  { kind: "photo", src: "/images/preview-graph.jpg", x: 5, y: 38, w: "clamp(68px, 7vw, 102px)", ratio: "4 / 3" },
  { kind: "chip", color: "#56544d", x: 15, y: 52, w: "clamp(22px, 1.9vw, 30px)", ratio: "4 / 3" },
  { kind: "photo", src: "/images/hybrid-overview.jpg", x: 20, y: 42, w: "clamp(136px, 17.5vw, 255px)", ratio: "3 / 2" },
  { kind: "photo", src: "/images/preview-flashcards.jpg", x: 28, y: 36, w: "clamp(68px, 7vw, 102px)", ratio: "4 / 3" },
  { kind: "chip", color: "#9b8b73", x: 44, y: 40, w: "clamp(32px, 3.5vw, 50px)", ratio: "4 / 3" },
  { kind: "chip", color: "#e7e72b", x: 43, y: 64, w: "clamp(22px, 1.8vw, 28px)", ratio: "4 / 3" },
  { kind: "photo", src: "/images/preview-dashboard.jpg", x: 52, y: 66, w: "clamp(68px, 6.9vw, 100px)", ratio: "4 / 3" },
  { kind: "photo", src: "/images/preview-notes.jpg", x: 71.5, y: 48, w: "clamp(96px, 11.5vw, 165px)", ratio: "1 / 1" },
  { kind: "photo", src: "/images/preview-capture.jpg", x: 69.5, y: 60, w: "clamp(164px, 22vw, 320px)", ratio: "4 / 3" },
  { kind: "chip", color: "#12110e", x: 84, y: 92, w: "clamp(22px, 1.8vw, 28px)", ratio: "4 / 3" },
] as const;

// 14 organic paired thumbnails & muted chips forming Walton's circular-trail mosaic (angles ordered clockwise)
const ORBIT_TRAIL = [
  { kind: "chip", color: "#c29248", w: 28, h: 18, angle: 2.38, radiusMul: 1.02 },
  { kind: "photo", src: "/images/preview-capture.jpg", w: 68, h: 52, angle: 2.75, radiusMul: 0.96 },
  { kind: "chip", color: "#9b8b73", w: 24, h: 16, angle: 3.16, radiusMul: 1.05 },
  { kind: "photo", src: "/images/preview-notes.jpg", w: 72, h: 54, angle: 3.56, radiusMul: 0.94 },
  { kind: "photo", src: "/images/hybrid-overview.jpg", w: 56, h: 44, angle: 3.82, radiusMul: 1.06 },
  { kind: "photo", src: "/images/preview-graph.jpg", w: 48, h: 60, angle: 4.46, radiusMul: 0.98 },
  { kind: "photo", src: "/images/preview-flashcards.jpg", w: 76, h: 56, angle: 4.82, radiusMul: 0.93 },
  { kind: "chip", color: "#e7e72b", w: 28, h: 18, angle: 5.28, radiusMul: 1.04 },
  { kind: "photo", src: "/images/preview-dashboard.jpg", w: 72, h: 54, angle: 5.88, radiusMul: 0.96 },
  { kind: "photo", src: "/images/preview-capture.jpg", w: 60, h: 46, angle: 6.18, radiusMul: 1.03 },
  { kind: "chip", color: "#56544d", w: 22, h: 28, angle: 6.72, radiusMul: 1.01 },
  { kind: "photo", src: "/images/preview-notes.jpg", w: 64, h: 48, angle: 7.22, radiusMul: 0.95 },
  { kind: "photo", src: "/images/preview-graph.jpg", w: 54, h: 42, angle: 7.52, radiusMul: 1.06 },
  { kind: "photo", src: "/images/preview-flashcards.jpg", w: 66, h: 50, angle: 7.98, radiusMul: 0.97 },
] as const;

// Strictly monotonic Right -> Left 1-by-1 sliding chase (Slots 0..12, with Slide 1 at Slot 6 Dead Center!)
const BRIDGE_CHASE_ITEMS = [
  // Slots 0..2: Right-edge cropped entry beside bridge copy (Frame 1)
  { slot: 0, kind: "photo", src: "/images/preview-capture.jpg", x: 93, y: 26, upVh: 64, w: "clamp(82px, 8.2vw, 122px)", ratio: "1 / 1" },
  { slot: 1, kind: "photo", src: "/images/hybrid-overview.jpg", x: 86, y: 44, upVh: 78, w: "clamp(136px, 14.5vw, 218px)", ratio: "4 / 3" },
  { slot: 2, kind: "photo", src: "/images/preview-flashcards.jpg", x: 84, y: 78, upVh: 98, w: "clamp(84px, 8.4vw, 124px)", ratio: "4 / 3" },
  // Slots 3..5: Mid-right chase leading into center Slide 1 (Frame 2)
  { slot: 3, kind: "chip", color: "#56544d", x: 70, y: 56, upVh: 80, w: "clamp(32px, 3vw, 46px)", ratio: "4 / 3" },
  { slot: 4, kind: "chip", color: "#9b8b73", x: 66, y: 74, upVh: 92, w: "clamp(20px, 1.8vw, 26px)", ratio: "4 / 3" },
  { slot: 5, kind: "photo", src: "/images/preview-capture.jpg", x: 56, y: 82, upVh: 100, w: "clamp(68px, 6.6vw, 98px)", ratio: "1 / 1" },
  // [Slot 6 is Slide 1 (.wf-cine-slide.is-s1) centered at 40.5%..59.5%]
  // Slots 7..12: Left-side chase sliding out from behind Slide 1 -> far left (Frame 3 -> 4)
  { slot: 7, kind: "chip", color: "#c29248", x: 36, y: 66, upVh: 86, w: "clamp(22px, 2vw, 30px)", ratio: "4 / 3" },
  { slot: 8, kind: "photo", src: "/images/preview-dashboard.jpg", x: 23, y: 66, upVh: 84, w: "clamp(84px, 8vw, 120px)", ratio: "4 / 3" },
  { slot: 9, kind: "chip", color: "#e7e72b", x: 11, y: 50, upVh: 74, w: "clamp(20px, 1.8vw, 26px)", ratio: "4 / 3" },
  { slot: 10, kind: "photo", src: "/images/preview-graph.jpg", x: 1, y: 48, upVh: 72, w: "clamp(88px, 8.8vw, 132px)", ratio: "1 / 1" },
  { slot: 11, kind: "photo", src: "/images/preview-notes.jpg", x: -1, y: 56, upVh: 78, w: "clamp(144px, 16vw, 240px)", ratio: "4 / 5" },
  { slot: 12, kind: "chip", color: "#56544d", x: 2, y: 86, upVh: 104, w: "clamp(22px, 2vw, 30px)", ratio: "4 / 3" },
] as const;

// Chapter [04] Mirrored editorial cascade: starts behind bottom-left corner of [ 03 ] portrait -> left flank -> sweeps Left -> Center -> Right-Bottom
const CH4_TRAIL = [
  // Upper-left lead-in sliding out from behind bottom-left corner of [ 03 ] portrait (42%, -7%)
  { kind: "chip", color: "#56544d", x: 35, y: -2, w: "clamp(16px, 1.4vw, 22px)", ratio: "1 / 1", dir: -1 },
  { kind: "chip", color: "#9b8b73", x: 26, y: 6, w: "clamp(18px, 1.6vw, 24px)", ratio: "4 / 3", dir: -1 },
  { kind: "chip", color: "#56544d", x: 16, y: 15, w: "clamp(24px, 2.3vw, 34px)", ratio: "4 / 3", dir: -1 },
  { kind: "photo", src: "/images/preview-capture.jpg", x: 8, y: 25, w: "clamp(72px, 7vw, 106px)", ratio: "4 / 3", dir: -1 },
  // Turns smoothly Left -> Center -> Right-Bottom across lower runway (each slides out from behind the previous)
  { kind: "photo", src: "/images/preview-notes.jpg", x: 12, y: 40, w: "clamp(132px, 13.5vw, 200px)", ratio: "3 / 4", dir: 1 },
  { kind: "chip", color: "#56544d", x: 30, y: 59, w: "clamp(30px, 3vw, 46px)", ratio: "4 / 3", dir: 1 },
  { kind: "chip", color: "#e7e72b", x: 39, y: 65, w: "clamp(16px, 1.5vw, 22px)", ratio: "1 / 1", dir: 1 },
  { kind: "photo", src: "/images/hybrid-overview.jpg", x: 41, y: 58, w: "clamp(176px, 19vw, 286px)", ratio: "4 / 5", dir: 1 },
  { kind: "photo", src: "/images/preview-flashcards.jpg", x: 59, y: 72, w: "clamp(205px, 25.5vw, 380px)", ratio: "4 / 3", dir: 1 },
  { kind: "chip", color: "#c29248", x: 84, y: 80, w: "clamp(20px, 2vw, 30px)", ratio: "4 / 3", dir: 1 },
  { kind: "photo", src: "/images/preview-dashboard.jpg", x: 91, y: 87, w: "clamp(82px, 8.2vw, 122px)", ratio: "4 / 3", dir: 1 },
] as const;

const FOOTER_PLATES = [
  { key: "default", href: "/notes", src: "/images/hybrid-overview.jpg", alt: "Optical prism and drafting straightedge" },
  { key: "/capture", href: "/capture", src: "/images/preview-capture.jpg", alt: "Capture studio plate" },
  { key: "/notes", href: "/notes", src: "/images/preview-notes.jpg", alt: "Notes manuscript studio plate" },
  { key: "/graph", href: "/graph", src: "/images/preview-graph.jpg", alt: "Knowledge graph spatial studio plate" },
  { key: "/demo", href: "/demo", src: "/images/hybrid-overview.jpg", alt: "Demo evaluation sandbox plate" },
  { key: "/flashcards", href: "/flashcards", src: "/images/preview-flashcards.jpg", alt: "Flashcards linen tray studio plate" },
  { key: "/dashboard", href: "/dashboard", src: "/images/preview-dashboard.jpg", alt: "Dashboard telemetry studio plate" },
] as const;

export function ExperimentLanding() {
  useSmoothScroll();
  const { locale, toggleLocale } = useLocale();
  const c = WALTON_COPY[locale];

  const rootRef = useRef<HTMLDivElement>(null);
  const orbitalSecRef = useRef<HTMLDivElement>(null);
  const cinePortalRef = useRef<HTMLDivElement>(null);
  const splitSecRef = useRef<HTMLElement>(null);
  const vaultPinRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);

  // HUD & Hero state
  const [heroReady, setHeroReady] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isDarkSurface, setIsDarkSurface] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [showBottomHud, setShowBottomHud] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Chapter [05] Interactive Five-Room Vault state
  const [selectedRoomId, setSelectedRoomId] = useState<VaultRoomItem["id"]>("capture");
  const [vaultMode, setVaultMode] = useState<"live" | "study">("live");
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Chapter [06] Obsidian Hybrid Stage + Live Redaction state
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [presetIdx, setPresetIdx] = useState(0);
  const [draftByLocale, setDraftByLocale] = useState<Record<string, string>>({});
  const pillarRefs = useRef<(HTMLElement | null)[]>([]);

  // Chapter [08] FAQ & Footer Atelier Plate state
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [footerPlateHref, setFooterPlateHref] = useState<string | null>(null);

  const activeFooterPlate = useMemo(() => {
    const key = footerPlateHref ?? "default";
    return FOOTER_PLATES.find((p) => p.key === key) ?? FOOTER_PLATES[0];
  }, [footerPlateHref]);

  const activeRoomIdx = useMemo(() => {
    const idx = c.vault.rooms.findIndex((r) => r.id === selectedRoomId);
    return idx >= 0 ? idx : 0;
  }, [c.vault.rooms, selectedRoomId]);
  const activeRoom = c.vault.rooms[activeRoomIdx] ?? c.vault.rooms[0];

  const presetKey = `${locale}-${presetIdx}`;
  const activePreset = c.hybrid.presets[presetIdx] ?? c.hybrid.presets[0];
  const currentDraft = draftByLocale[presetKey] ?? activePreset.text;
  const liveRedaction = useMemo(() => sanitize(currentDraft), [currentDraft]);

  useEffect(() => {
    const t = window.setTimeout(() => setHeroReady(true), 60);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowRight") {
        const next = (activeRoomIdx + 1) % c.vault.rooms.length;
        setSelectedRoomId(c.vault.rooms[next].id);
      } else if (e.key === "ArrowLeft") {
        const prev = (activeRoomIdx - 1 + c.vault.rooms.length) % c.vault.rooms.length;
        setSelectedRoomId(c.vault.rooms[prev].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, activeRoomIdx, c.vault.rooms]);

  // Scrollspy: active chapter (01..08), dark surface HUD inversion, bottom HUD visibility
  useEffect(() => {
    let raf = 0;
    const evaluate = () => {
      raf = 0;
      const vh = window.innerHeight;
      const probeY = vh * 0.42;

      let currentIdx = 0;
      CHAPTER_IDS.forEach((id, idx) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= probeY) {
          currentIdx = idx;
        }
      });
      setActiveChapterIdx((prev) => (prev === currentIdx ? prev : currentIdx));

      // Invert HUD when Slide 1 expands fullscreen inside cinePortal, over ch-hybrid, or over Footer
      let overDark = false;
      const cineEl = cinePortalRef.current;
      const hybridSec = document.getElementById("ch-hybrid");
      const mainCurtain = curtainRef.current;

      if (cineEl) {
        const cr = cineEl.getBoundingClientRect();
        const totalTravel = Math.max(1, cr.height - vh * 0.2);
        const cineProg = (vh * 0.8 - cr.top) / totalTravel;
        // Dark surface active from Slide 1 fullscreen (~0.26) until rising split shutter crosses topbar (~0.955)
        if (cineProg >= 0.26 && cineProg < 0.955 && cr.bottom >= 64) {
          overDark = true;
        }
      }

      if (hybridSec) {
        const hr = hybridSec.getBoundingClientRect();
        if (hr.top <= 72 && hr.bottom >= 48) {
          overDark = true;
        }
      }

      if (mainCurtain && mainCurtain.getBoundingClientRect().bottom <= 72) {
        overDark = true;
      }

      setIsDarkSurface((prev) => (prev === overDark ? prev : overDark));

      const heroEl = document.getElementById("ch-hero");
      const orbitalEl = orbitalSecRef.current;
      const isPastHero = heroEl ? heroEl.getBoundingClientRect().bottom < vh * 0.55 : false;
      // Bottom floating HUD enters only AFTER the circular orbital ring completes its trail & burst
      const isPastOrbital = orbitalEl ? orbitalEl.getBoundingClientRect().bottom < vh * 0.65 : false;
      const footerExposed = mainCurtain
        ? mainCurtain.getBoundingClientRect().bottom < vh - 80
        : false;
      const shouldShow = isPastOrbital && !footerExposed;
      setPastHero((prev) => (prev === isPastHero ? prev : isPastHero));
      setShowBottomHud((prev) => (prev === shouldShow ? prev : shouldShow));
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(evaluate);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    evaluate();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Observe Obsidian Hybrid filmstrip frames to highlight corresponding pillar
  useEffect(() => {
    const els = pillarRefs.current.filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = Number(e.target.getAttribute("data-film-idx"));
            if (!Number.isNaN(idx)) {
              setActivePillarIdx(Math.min(2, idx));
            }
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [locale]);

  // =========================================================================
  // DETERMINISTIC WALTON SCROLL CHOREOGRAPHY (Pure CSS Custom Properties!)
  // Immune to browser shorthand serialization & mid-scroll locale toggles.
  // =========================================================================
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      // 1A. Chapter [01] Hero Scroll Choreography (260svh slow runway: Phase 1 Arc Exit -> Exact Walton Phase 2 Sweep)
      const heroPinWrap = document.querySelector<HTMLElement>(".wf-hero-pin-wrap");
      if (heroPinWrap) {
        const heroH1 = heroPinWrap.querySelector<HTMLElement>(".wf-hero-h1");

        // Phase 1: Slowed curve sweep + 1-by-1 shrink
        const p1Config = [
          { sel: ".hb-3", start: 0.0, end: 0.22, tx: 280, ty: -85 },
          { sel: ".hf-2", start: 0.04, end: 0.26, tx: 230, ty: -75 },
          { sel: ".hc-1", start: 0.08, end: 0.3, tx: 190, ty: -65 },
          { sel: ".hb-1", start: 0.12, end: 0.34, tx: 210, ty: -55 },
          { sel: ".hf-1", start: 0.18, end: 0.4, tx: -32, ty: -65 },
          { sel: ".hf-3", start: 0.24, end: 0.44, tx: -48, ty: -75 },
          { sel: ".hc-2", start: 0.29, end: 0.48, tx: -36, ty: -55 },
          { sel: ".hb-2", start: 0.33, end: 0.52, tx: -58, ty: -60 },
        ];
        const p1Items = p1Config
          .map((cfg) => ({ ...cfg, el: heroPinWrap.querySelector<HTMLElement>(cfg.sel) }))
          .filter((item): item is typeof item & { el: HTMLElement } => Boolean(item.el));
        const p1Els = p1Items.map((i) => i.el);
        const p2Els = Array.from(heroPinWrap.querySelectorAll<HTMLElement>(".wf-hero-p2-item"));

        const applyHeroPin = (p: number) => {
          // Gentle rise during tail of Phase 1 -> unpin transition
          const riseP = invLerp(0.65, 1.0, p);
          if (heroH1) {
            heroH1.style.transform = `translate3d(0, ${(-44 * riseP).toFixed(1)}px, 0)`;
          }

          // Phase 1 (0.00 -> 0.72): Slow collective curve flow + staggered 1-by-1 shrink
          const flow1 = invLerp(0, 0.72, p);
          p1Items.forEach(({ el, start, end, tx, ty }) => {
            const p1S = start * 1.32;
            const p1E = end * 1.32;
            const arcX = tx * Math.pow(flow1, tx > 0 ? 1.08 : 0.95);
            const arcY = ty * flow1;
            const shrinkP = easeInOutCubic(invLerp(p1S, p1E, p));
            const scale = 1 - shrinkP;
            const alpha = Math.max(0, 1 - invLerp(0.45, 1.0, shrinkP));

            el.style.transform = `translate3d(${arcX.toFixed(1)}px, ${arcY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
            el.style.opacity = alpha.toFixed(3);
          });
        };

        // Phase 2 spans from tail of Hero pin all the way into [ 01 ] Thesis!
        // Result: inside Hero only the first 3 top-right items (88%, 80%, 69%) appear above WHERE;
        // items 3..8 bloom smoothly as Hero unpins into ROOT -> stem -> [ 01 ]!
        const applyPhase2 = (p: number) => {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const chaseFlow = invLerp(0.28, 1.0, p);
          const p2Count = Math.max(1, p2Els.length);

          p2Els.forEach((el, idx) => {
            const spec = HERO_PHASE2[idx];
            if (!spec) return;
            const prevX = idx === 0 ? 100 : HERO_PHASE2[idx - 1].x;
            const prevY = idx === 0 ? -10 : HERO_PHASE2[idx - 1].y;

            const start = 0.24 + (idx / p2Count) * 0.56;
            const end = start + 0.14;
            const rawT = invLerp(start, end, p);
            const glideP = easeOutCubic(rawT);
            const alphaP = easeOutCubic(invLerp(0, 0.25, rawT));

            const rawDx = ((prevX - spec.x) / 100) * vw * 0.85;
            const rawDy = ((prevY - spec.y) / 100) * vh * 0.72;
            const enterX = Math.max(-240, Math.min(240, rawDx)) * (1 - glideP);
            const enterY = Math.max(-180, Math.min(180, rawDy)) * (1 - glideP);

            const driftX = -52 * chaseFlow;
            const driftY = 22 * chaseFlow;
            const scale = 0.78 + 0.22 * glideP;

            el.style.transform = `translate3d(${(enterX + driftX).toFixed(1)}px, ${(enterY + driftY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
            el.style.opacity = alphaP.toFixed(3);
          });
        };

        // Phase 3 trail animation below [ 01 ]: 1-by-1 directional sliding chase from behind previous item
        const p3Trail = document.querySelector<HTMLElement>(".wf-phase3-trail");
        if (p3Trail) {
          const p3Els = Array.from(p3Trail.querySelectorAll<HTMLElement>(".wf-p3-item"));
          const count = Math.max(1, p3Els.length);
          const applyP3 = (p: number) => {
            const trailW = p3Trail.offsetWidth || window.innerWidth;
            const trailH = p3Trail.offsetHeight || window.innerHeight * 0.75;
            const flow3 = invLerp(0, 1, p);
            p3Els.forEach((el, idx) => {
              const spec = HERO_PHASE3[idx];
              if (!spec) return;
              const prevX = idx === 0 ? -14 : HERO_PHASE3[idx - 1].x;
              const prevY = idx === 0 ? -14 : HERO_PHASE3[idx - 1].y;

              const start = (idx / count) * 0.78;
              const end = start + 0.14;
              const rawT = invLerp(start, end, p);
              const glideP = easeOutCubic(rawT);
              const alphaP = easeOutCubic(invLerp(0, 0.25, rawT));

              const rawDx = ((prevX - spec.x) / 100) * trailW * 0.85;
              const rawDy = ((prevY - spec.y) / 100) * trailH * 0.72;
              const enterX = Math.max(-260, Math.min(260, rawDx)) * (1 - glideP);
              const enterY = Math.max(-200, Math.min(200, rawDy)) * (1 - glideP);

              const driftX = 40 * flow3;
              const driftY = 18 * flow3;
              const scale = 0.78 + 0.22 * glideP;

              el.style.transform = `translate3d(${(enterX + driftX).toFixed(1)}px, ${(enterY + driftY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
              el.style.opacity = alphaP.toFixed(3);
            });
          };
          applyP3(0);
          ScrollTrigger.create({
            trigger: p3Trail,
            start: "top 95%",
            end: "bottom 10%",
            scrub: true,
            onUpdate: (self) => applyP3(self.progress),
          });
        }

        // Post-unpin exit: scale (1 -> 0.75) & fade (1 -> 0) right above stem arrow + [01]
        const h1ExitWrap = heroPinWrap.querySelector<HTMLElement>(".wf-hero-h1-exit");
        if (h1ExitWrap) {
          gsap.fromTo(
            h1ExitWrap,
            { scale: 1, opacity: 1 },
            {
              scale: 0.75,
              opacity: 0,
              ease: "none",
              transformOrigin: "50% 50%",
              scrollTrigger: {
                trigger: heroPinWrap,
                start: "bottom bottom",
                end: "bottom 15%",
                scrub: 0.25,
              },
            }
          );
        }

        // Dynamic plumb-line stem stretch (56px -> 156px) directly below ROOT
        const stemBar = document.querySelector<HTMLElement>(".wf-stem-bar");
        if (stemBar) {
          gsap.fromTo(
            stemBar,
            { height: 56 },
            {
              height: 156,
              ease: "none",
              scrollTrigger: {
                trigger: stemBar,
                start: "top 92%",
                end: "top 48%",
                scrub: 0.25,
              },
            }
          );
        }

        let introDone = window.scrollY > 24;
        let introTween: gsap.core.Tween | null = null;

        if (!introDone) {
          // Hide Phase 1 images until WHERE / IDEAS / TAKE / ROOT finishes its CarveText entrance
          gsap.set(p1Els, { x: -24, y: 18, scale: 0, opacity: 0 });
          introTween = gsap.to(p1Els, {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.68,
            stagger: 0.075,
            delay: 0.96,
            ease: "power3.out",
            onComplete: () => {
              introDone = true;
            },
          });
        } else {
          applyHeroPin(0);
        }

        ScrollTrigger.create({
          trigger: heroPinWrap,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.08,
          onUpdate: (self) => {
            if (!introDone && self.progress > 0.004) {
              introTween?.kill();
              introDone = true;
            }
            if (introDone) {
              applyHeroPin(self.progress);
            }
          },
        });

        applyPhase2(0);
        const thesisSec = document.querySelector<HTMLElement>(".wf-thesis-sec");
        ScrollTrigger.create({
          trigger: heroPinWrap,
          start: "top top",
          endTrigger: thesisSec || heroPinWrap,
          end: thesisSec ? "top 15%" : "bottom bottom",
          scrub: 0.1,
          onUpdate: (self) => applyPhase2(self.progress),
        });
      }

      // 1B. Bridge + Manifesto floating parallax layers
      root.querySelectorAll<HTMLElement>("[data-speed-y]").forEach((el) => {
        const speed = Number(el.dataset.speedY || -40);
        gsap.fromTo(
          el,
          { y: -speed * 0.35 },
          {
            y: speed,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section, .wf-portal-bridge") || el,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });

      // 2. Botanical / Synaptic Plumb-Line Stem SVG draw
      root.querySelectorAll<SVGLineElement>(".wf-stem-line").forEach((line) => {
        const len = 160;
        gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(line, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: line,
            start: "top 82%",
            end: "bottom 48%",
            scrub: true,
          },
        });
      });

      // 3A. Chapter [02] Section A: Authentic Walton Circular-Trail Orbit (180° Spin + Counter-Rotation + 2.15× Radial Burst)
      const orbitalSec = orbitalSecRef.current;
      if (orbitalSec) {
        const ringEl = orbitalSec.querySelector<HTMLElement>(".wf-orbit-ring");
        const items = Array.from(orbitalSec.querySelectorAll<HTMLElement>(".wf-orbit-item"));
        const inner = orbitalSec.querySelector<HTMLElement>(".wf-orbital-stage");

        const applyOrbital = (p: number) => {
          const w = ringEl?.offsetWidth || window.innerWidth;
          const h = ringEl?.offsetHeight || window.innerHeight;
          const cx = w / 2;
          const cy = h / 2;
          const baseR = Math.min(w * 0.36, h * 0.34);

          // 0.00 -> 0.66: Entire ring container spins +180deg clockwise while items counter-rotate -180deg to stay upright
          const spinP = easeOutCubic(invLerp(0.0, 0.66, p));
          const ringDeg = 180 * spinP;
          if (ringEl) {
            ringEl.style.transform = `rotate(${ringDeg.toFixed(2)}deg)`;
          }

          // 0.72 -> 1.00: Radial outward expansion (1x -> 2.15x radius), scale (1 -> 1.38), and smooth dissolve
          const burstP = invLerp(0.72, 1.0, p);
          const burstEase = Math.pow(burstP, 2);
          const rMultiplier = 1 + 1.15 * burstEase;
          const burstAlpha = 1 - easeInOutCubic(invLerp(0.76, 0.99, p));

          if (inner) {
            inner.style.opacity = (1 - easeInOutCubic(invLerp(0.88, 1.0, p))).toFixed(3);
          }

          const count = Math.max(1, items.length);
          items.forEach((item, idx) => {
            const spec = ORBIT_TRAIL[idx];
            if (!spec) return;

            // Staggered clockwise arc spiral entrance (starts slightly behind angle - 0.35 rad)
            const start = (idx / count) * 0.44;
            const end = start + 0.16;
            const enterP = easeOutCubic(invLerp(start, end, p));

            const curAngle = spec.angle - 0.35 * (1 - enterP);
            const curRadius = baseR * spec.radiusMul * rMultiplier;
            const x = cx + Math.cos(curAngle) * curRadius;
            const y = cy + Math.sin(curAngle) * curRadius;

            const scale = enterP * (1 + 0.38 * burstEase);
            const alpha = Math.min(enterP, burstAlpha);

            item.style.opacity = alpha.toFixed(3);
            item.style.zIndex = String(count - idx);
            item.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(-ringDeg).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
          });
        };

        applyOrbital(0);
        ScrollTrigger.create({
          trigger: orbitalSec,
          start: "top 68%",
          end: "bottom bottom",
          scrub: 0.1,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyOrbital(self.progress),
        });
      }

      // 3B. Chapter [02] Section B: Single Unified Sticky Timeline
      // - Bridge text sits outside sticky inside .wf-cine-portal -> pure 1:1 natural scroll off top!
      // - Strictly monotonic Right -> Left Phase 2/3 chase (Slots 0..12, Slide 1 at Slot 6 after bridge clears)
      // - Slide 1 single continuous easeInOutQuad expansion -> fullscreen + subtle zoom (0.23 -> 0.43)
      // - Slide 2 & Slide 3 stationary wipes (0.53 -> 0.81) -> Center Parchment Box exit (0.85 -> 0.99)
      const cineEl = cinePortalRef.current;
      if (cineEl) {
        const chaseLayer = cineEl.querySelector<HTMLElement>(".wf-chase-layer");
        const chaseEls = Array.from(cineEl.querySelectorAll<HTMLElement>(".wf-chase-item"));
        const s1 = cineEl.querySelector<HTMLElement>(".wf-cine-slide.is-s1");
        const s1Photo = s1?.querySelector<HTMLElement>(".wf-cine-photo") ?? null;
        const s1Diagram = s1?.querySelector<HTMLElement>(".wf-cine-diagram-wrap") ?? null;
        const s1Foot = s1?.querySelector<HTMLElement>(".wf-cine-foot") ?? null;
        const s2 = cineEl.querySelector<HTMLElement>(".wf-cine-slide.is-s2");
        const s2Photo = s2?.querySelector<HTMLElement>(".wf-cine-photo") ?? null;
        const s2Diagram = s2?.querySelector<HTMLElement>(".wf-cine-diagram-wrap") ?? null;
        const s2Foot = s2?.querySelector<HTMLElement>(".wf-cine-foot") ?? null;
        const s3 = cineEl.querySelector<HTMLElement>(".wf-cine-slide.is-s3");
        const s3Photo = s3?.querySelector<HTMLElement>(".wf-cine-photo") ?? null;
        const s3Diagram = s3?.querySelector<HTMLElement>(".wf-cine-diagram-wrap") ?? null;
        const s3Foot = s3?.querySelector<HTMLElement>(".wf-cine-foot") ?? null;
        const shareBtn = cineEl.querySelector<HTMLElement>(".wf-cine-share");
        const exitCurtain = cineEl.querySelector<HTMLElement>(".wf-exit-curtain");
        const exitCopy = cineEl.querySelector<HTMLElement>(".wf-exit-whisper");
        const shutterSeam = cineEl.querySelector<HTMLElement>(".wf-shutter-seam");
        const shutterTopBlade = cineEl.querySelector<HTMLElement>(".wf-shutter-blade.is-top");
        const shutterBotBlade = cineEl.querySelector<HTMLElement>(".wf-shutter-blade.is-bot");

        const totalSlots = 12;

        const applySlideUi = (
          diagram: HTMLElement | null,
          foot: HTMLElement | null,
          alpha: number,
          yPx: number,
          draw: number
        ) => {
          const a = alpha.toFixed(3);
          const tr = `translate3d(0, ${yPx.toFixed(1)}px, 0)`;
          if (diagram) {
            diagram.style.opacity = a;
            diagram.style.transform = tr;
            diagram.style.setProperty("--draw", draw.toFixed(3));
          }
          if (foot) {
            foot.style.opacity = a;
            foot.style.transform = tr;
          }
        };

        const applyCine = (p: number) => {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const isMobile = vw < 768;

          // -----------------------------------------------------------------
          // 1. STRICT RIGHT -> LEFT PHASE 2/3 CHASE (exact same pixel pace across 960vh runway)
          // -----------------------------------------------------------------
          const chaseLayerAlpha = 1 - easeInOutCubic(invLerp(0.224, 0.264, p));
          const chaseVisible = chaseLayerAlpha > 0.01;
          if (chaseLayer) {
            chaseLayer.style.opacity = chaseLayerAlpha.toFixed(3);
            chaseLayer.style.visibility = chaseVisible ? "visible" : "hidden";
          }

          if (chaseVisible) {
            const chaseFlow = invLerp(0.013, 0.264, p);
            chaseEls.forEach((el, idx) => {
              const spec = BRIDGE_CHASE_ITEMS[idx];
              if (!spec) return;
              // Parent origin: Slot 0 glides in from right edge; Slot 7 glides out from behind Slide 1 center (50%, 66%)
              const prevX =
                idx === 0 ? 106 : spec.slot === 7 ? 50 : BRIDGE_CHASE_ITEMS[idx - 1].x;
              const prevY =
                idx === 0 ? 18 : spec.slot === 7 ? 66 : BRIDGE_CHASE_ITEMS[idx - 1].y;

              const slotStart = 0.013 + (spec.slot / totalSlots) * 0.185;
              const slotEnd = slotStart + 0.036;
              const rawT = invLerp(slotStart, slotEnd, p);
              const glideP = easeOutCubic(rawT);
              const alphaP = easeOutCubic(invLerp(0, 0.25, rawT));

              const rawDx = ((prevX - spec.x) / 100) * vw * 0.85;
              const rawDy = ((prevY - spec.y) / 100) * vh * 0.65;
              const enterX = Math.max(-240, Math.min(240, rawDx)) * (1 - glideP);
              const enterY = Math.max(-180, Math.min(180, rawDy)) * (1 - glideP);

              const driftX = -52 * chaseFlow;
              const upP = invLerp(slotStart, 0.264, p);
              const risePx = (-spec.upVh * upP * vh) / 100 + enterY;
              const scale = 0.78 + 0.22 * glideP;

              el.style.transform = `translate3d(${(enterX + driftX).toFixed(1)}px, ${risePx.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
              el.style.opacity = alphaP.toFixed(3);
            });
          }

          // -----------------------------------------------------------------
          // 2. SLIDE 1 (Slot 6) — Slides out from behind Slot 5 (56%, 82%) -> continuous expand -> unhurried hold
          // -----------------------------------------------------------------
          const s1SlotStart = 0.013 + (6 / totalSlots) * 0.185; // ~0.1055
          const s1SlotEnd = s1SlotStart + 0.04; // ~0.1455
          const s1RawT = invLerp(s1SlotStart, s1SlotEnd, p);
          const s1EnterP = easeOutCubic(s1RawT);
          const s1AlphaP = easeOutCubic(invLerp(0, 0.25, s1RawT));
          const s1ExpandP = easeInOutQuad(invLerp(0.152, 0.285, p));

          const s2WipeP = easeInOutCubic(invLerp(0.41, 0.51, p));
          const s3WipeP = easeInOutCubic(invLerp(0.62, 0.72, p));

          if (s1) {
            const s1Visible = s1AlphaP > 0.005 && s2WipeP < 0.999;
            s1.style.visibility = s1Visible ? "visible" : "hidden";
            if (s1Visible) {
              const startTop = isMobile ? 36 : 40;
              const startSide = isMobile ? 14 : 40.5;
              const startBot = isMobile ? 6 : 5;

              const s1Top = startTop * (1 - s1ExpandP);
              const s1Side = startSide * (1 - s1ExpandP);
              const s1Bot = startBot * (1 - s1ExpandP);
              const s1Zoom = 1.04 + 0.04 * s1ExpandP;
              const s1DriftY = 2.5 - 6.0 * invLerp(0.24, 0.51, p);

              const s1EntryX = 120 * (1 - s1EnterP);
              const s1EntryY = 48 * (1 - s1EnterP);
              const s1EntryScale = 0.8 + 0.2 * s1EnterP;

              s1.style.opacity = s1AlphaP.toFixed(3);
              s1.style.transform =
                s1EnterP >= 0.999
                  ? "translate3d(0, 0, 0)"
                  : `translate3d(${s1EntryX.toFixed(1)}px, ${s1EntryY.toFixed(1)}px, 0) scale(${s1EntryScale.toFixed(3)})`;
              s1.style.clipPath =
                s1ExpandP >= 0.999
                  ? "inset(0% 0% 0% 0%)"
                  : `inset(${s1Top.toFixed(2)}% ${s1Side.toFixed(2)}% ${s1Bot.toFixed(2)}% ${s1Side.toFixed(2)}%)`;

              if (s1Photo) {
                s1Photo.style.transform = `translate3d(0, ${s1DriftY.toFixed(3)}%, 0) scale(${s1Zoom.toFixed(4)})`;
              }

              const s1UiIn = easeOutCubic(invLerp(0.27, 0.315, p));
              const s1Draw = easeOutCubic(invLerp(0.28, 0.35, p));
              applySlideUi(s1Diagram, s1Foot, s1UiIn, (1 - s1UiIn) * 22, s1Draw);
            }
          }

          // Top-left Share button visible when portal is fullscreen (0.27 -> 0.83)
          const shareIn = easeOutCubic(invLerp(0.27, 0.31, p));
          const shareOut = 1 - easeInOutCubic(invLerp(0.81, 0.84, p));
          const shareAlpha = Math.min(shareIn, shareOut);
          if (shareBtn) {
            shareBtn.style.opacity = shareAlpha.toFixed(3);
            shareBtn.style.pointerEvents = shareAlpha > 0.2 ? "auto" : "none";
          }

          // -----------------------------------------------------------------
          // SLIDE 2: Unhurried Bottom-to-Top Wipe (0.41 -> 0.51) + generous hold (0.51 -> 0.62)
          // -----------------------------------------------------------------
          if (s2) {
            const s2Visible = s2WipeP > 0.001 && s3WipeP < 0.999;
            s2.style.visibility = s2Visible ? "visible" : "hidden";
            if (s2Visible) {
              const s2UiIn = easeOutCubic(invLerp(0.42, 0.48, p));
              const s2Draw = easeOutCubic(invLerp(0.44, 0.53, p));
              const s2DriftY = 2.5 - 6.0 * invLerp(0.41, 0.72, p);
              s2.style.clipPath = `inset(${((1 - s2WipeP) * 100).toFixed(2)}% 0% 0% 0%)`;
              if (s2Photo) {
                s2Photo.style.transform = `translate3d(0, ${s2DriftY.toFixed(3)}%, 0) scale(1.08)`;
              }
              applySlideUi(s2Diagram, s2Foot, s2UiIn, (1 - s2UiIn) * 18, s2Draw);
            }
          }

          // -----------------------------------------------------------------
          // SLIDE 3: Unhurried Wipe (0.62 -> 0.72) + generous hold (0.72 -> 0.83)
          // Stays full-bleed dark so the Editorial Split Shutter cleanly parts it top & bottom
          // -----------------------------------------------------------------
          if (s3) {
            const s3Visible = s3WipeP > 0.001;
            s3.style.visibility = s3Visible ? "visible" : "hidden";
            if (s3Visible) {
              const s3TopInset = p < 0.72 ? (1 - s3WipeP) * 100 : 0;
              const s3DriftY = 2.5 - 6.0 * invLerp(0.62, 0.97, p);

              const s3UiIn = easeOutCubic(invLerp(0.63, 0.69, p));
              const s3UiOut = 1 - easeInOutCubic(invLerp(0.81, 0.845, p));
              const s3UiAlpha = Math.min(s3UiIn, s3UiOut);
              const s3Draw = easeOutCubic(invLerp(0.65, 0.74, p));

              s3.style.clipPath =
                s3TopInset <= 0.01 ? "inset(0% 0% 0% 0%)" : `inset(${s3TopInset.toFixed(2)}% 0% 0% 0%)`;
              if (s3Photo) {
                s3Photo.style.transform = `translate3d(0, ${s3DriftY.toFixed(3)}%, 0) scale(1.08)`;
              }
              applySlideUi(s3Diagram, s3Foot, s3UiAlpha, (1 - s3UiIn) * 18, s3Draw);
            }
          }

          // -----------------------------------------------------------------
          // EDITORIAL SPLIT SHUTTER:
          // - 0.82 -> 0.865: 1px center horizon hairline draws symmetrically from center (scaleX 0 -> 1)
          // - 0.855 -> 0.985: #FFFCF8 shutter splits open vertically up & down from center seam
          // - 0.885 -> 0.945: Whisper line carves up cleanly out of baseline mask
          // -----------------------------------------------------------------
          const seamDrawP = easeOutCubic(invLerp(0.82, 0.865, p));
          const shutterOpenP = easeInOutQuad(invLerp(0.855, 0.985, p));
          const seamAlpha = seamDrawP * (1 - easeOutCubic(invLerp(0.855, 0.885, p)));

          if (shutterSeam) {
            const seamVis = seamAlpha > 0.01;
            shutterSeam.style.visibility = seamVis ? "visible" : "hidden";
            if (seamVis) {
              shutterSeam.style.opacity = seamAlpha.toFixed(3);
              shutterSeam.style.transform = `scaleX(${seamDrawP.toFixed(4)})`;
            }
          }

          const shutterVisible = shutterOpenP > 0.001;
          if (exitCurtain) {
            exitCurtain.style.visibility = shutterVisible ? "visible" : "hidden";
            if (shutterVisible) {
              const insetY = 50 * (1 - shutterOpenP);
              exitCurtain.style.clipPath =
                insetY <= 0.05 ? "inset(0% 0% 0% 0%)" : `inset(${insetY.toFixed(2)}% 0% ${insetY.toFixed(2)}% 0%)`;
            }
          }

          const bladeAlpha =
            easeOutCubic(invLerp(0.855, 0.875, p)) * (1 - easeInOutCubic(invLerp(0.955, 0.985, p)));
          const bladeVis = bladeAlpha > 0.01;
          const halfOpenPx = shutterOpenP * (vh * 0.5);
          if (shutterTopBlade && shutterBotBlade) {
            shutterTopBlade.style.visibility = bladeVis ? "visible" : "hidden";
            shutterBotBlade.style.visibility = bladeVis ? "visible" : "hidden";
            if (bladeVis) {
              const ba = bladeAlpha.toFixed(3);
              shutterTopBlade.style.opacity = ba;
              shutterBotBlade.style.opacity = ba;
              shutterTopBlade.style.transform = `translate3d(0, ${(-halfOpenPx).toFixed(1)}px, 0)`;
              shutterBotBlade.style.transform = `translate3d(0, ${halfOpenPx.toFixed(1)}px, 0)`;
            }
          }

          if (exitCopy && shutterVisible) {
            const whisperP = easeOutCubic(invLerp(0.885, 0.945, p));
            exitCopy.style.opacity = whisperP.toFixed(3);
            exitCopy.style.transform = `translate3d(0, ${((1 - whisperP) * 108).toFixed(1)}%, 0)`;
          }
        };

        applyCine(0);
        ScrollTrigger.create({
          trigger: cineEl,
          start: "top 80%",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyCine(self.progress),
        });
      }

      // 4. Chapter [03] Pinned 3-Column Center Portrait:
      // - Entry clip-path expand (28% -> 0%) + lens zoom settle (1.14 -> 1.08) synced to Left Stat reveal
      // - Stationary bottom-to-top split-wipe + subtle photo parallax + Right Stat reveal
      const splitEl = splitSecRef.current;
      if (splitEl) {
        const splitFrame = splitEl.querySelector<HTMLElement>(".wf-split-frame");
        const layer1 = splitEl.querySelector<HTMLElement>(".wf-split-layer.is-a");
        const img1 = layer1?.querySelector<HTMLElement>("img") ?? null;
        const diag1 = layer1?.querySelector<HTMLElement>(".wf-split-diagram") ?? null;
        const layer2 = splitEl.querySelector<HTMLElement>(".wf-split-layer.is-b");
        const img2 = layer2?.querySelector<HTMLElement>("img") ?? null;
        const diag2 = layer2?.querySelector<HTMLElement>(".wf-split-diagram") ?? null;
        const colLeft = splitEl.querySelector<HTMLElement>(".wf-split-col.is-left");
        const colRight = splitEl.querySelector<HTMLElement>(".wf-split-col.is-right");

        const applySplit = (p: number) => {
          // 0.00 -> 0.27: Symmetric portrait entry expand inset(28% -> 0%) + settle zoom 1.14 -> 1.08
          const expandP = easeInOutQuad(invLerp(0.0, 0.27, p));
          const frameInset = 28 * (1 - expandP);
          if (splitFrame) {
            splitFrame.style.clipPath =
              frameInset <= 0.05
                ? "inset(0% 0% 0% 0%)"
                : `inset(${frameInset.toFixed(2)}% ${frameInset.toFixed(2)}% ${frameInset.toFixed(2)}% ${frameInset.toFixed(2)}%)`;
          }

          // Photo A: zoom settle + gentle upward parallax during hold & outgoing wipe
          const img1Scale = 1.14 - 0.06 * expandP;
          const img1DriftY = 2.5 - 6.0 * invLerp(0.24, 0.78, p);
          if (img1) {
            img1.style.transform = `translate3d(0, ${img1DriftY.toFixed(3)}%, 0) scale(${img1Scale.toFixed(4)})`;
          }

          const draw1 = easeOutCubic(invLerp(0.18, 0.36, p));
          if (diag1) {
            diag1.style.setProperty("--draw", draw1.toFixed(3));
          }

          // 0.42 -> 0.78: Stationary bottom-to-top split-wipe
          const wipeP = easeInOutQuad(invLerp(0.42, 0.78, p));
          const wipeTopPct = (1 - wipeP) * 100;
          if (layer2) {
            const l2Vis = wipeP > 0.001;
            layer2.style.visibility = l2Vis ? "visible" : "hidden";
            if (l2Vis) {
              layer2.style.clipPath =
                wipeTopPct <= 0.05 ? "inset(0% 0% 0% 0%)" : `inset(${wipeTopPct.toFixed(2)}% 0% 0% 0%)`;
            }
          }

          if (img2 && wipeP > 0.001) {
            const img2DriftY = 2.5 - 6.0 * invLerp(0.42, 1.0, p);
            img2.style.transform = `translate3d(0, ${img2DriftY.toFixed(3)}%, 0) scale(1.08)`;
          }

          const draw2 = easeOutCubic(invLerp(0.54, 0.84, p));
          if (diag2) {
            diag2.style.setProperty("--draw", draw2.toFixed(3));
          }

          // Left Stat glides up with portrait expand (0.14 -> 0.30), then dims gently during wipe (0.54 -> 0.72)
          const leftIn = easeOutCubic(invLerp(0.14, 0.3, p));
          const leftDim = 1 - 0.72 * easeInOutCubic(invLerp(0.54, 0.72, p));
          if (colLeft) {
            colLeft.style.opacity = (leftIn * leftDim).toFixed(3);
            colLeft.style.transform = `translate3d(0, ${((1 - leftIn) * 26).toFixed(1)}px, 0)`;
          }

          // Right Stat glides up into focus as Photo B crosses center (0.56 -> 0.76)
          const rightIn = easeOutCubic(invLerp(0.56, 0.76, p));
          if (colRight) {
            colRight.style.opacity = rightIn.toFixed(3);
            colRight.style.transform = `translate3d(0, ${((1 - rightIn) * 26).toFixed(1)}px, 0)`;
          }
        };

        applySplit(0);
        ScrollTrigger.create({
          trigger: splitEl,
          start: "top 82%",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => applySplit(self.progress),
        });
      }

      // 5. Chapter [04] Left-Aligned Editorial Metric Blocks + Right-to-Left Diagonal Scatter Cascade
      root.querySelectorAll<HTMLElement>(".wf-proof-item").forEach((item) => {
        const rule = item.querySelector<HTMLElement>(".wf-proof-rule");
        const content = item.querySelector<HTMLElement>(".wf-proof-content");
        const applyItem = (p: number) => {
          const ruleP = easeOutCubic(invLerp(0.0, 0.72, p));
          const copyP = easeOutCubic(invLerp(0.15, 0.92, p));
          if (rule) {
            rule.style.transform = `scaleY(${ruleP.toFixed(3)})`;
          }
          if (content) {
            content.style.opacity = copyP.toFixed(3);
            content.style.transform = `translate3d(0, ${((1 - copyP) * 22).toFixed(1)}px, 0)`;
          }
        };

        applyItem(0);
        ScrollTrigger.create({
          trigger: item,
          start: "top 90%",
          end: "top 54%",
          scrub: true,
          onUpdate: (self) => applyItem(self.progress),
        });
      });

      const ch4Sec = document.getElementById("ch-proof");
      if (ch4Sec) {
        const ch4Els = Array.from(ch4Sec.querySelectorAll<HTMLElement>(".wf-ch4-item"));
        const count = Math.max(1, ch4Els.length);
        const applyCh4Trail = (p: number) => {
          const secW = ch4Sec.offsetWidth || window.innerWidth;
          const secH = ch4Sec.offsetHeight || window.innerHeight * 1.6;
          const flow = invLerp(0, 1, p);
          ch4Els.forEach((el, idx) => {
            const spec = CH4_TRAIL[idx];
            if (!spec) return;
            // Start physically behind the previous item (Item 0 starts behind bottom-left corner of [ 03 ] portrait)
            const prevX = idx === 0 ? 42 : CH4_TRAIL[idx - 1].x;
            const prevY = idx === 0 ? -7 : CH4_TRAIL[idx - 1].y;

            // 1-by-1 chasing slide: crisp early opacity so the directional glide dominates over scaling
            const start = (idx / count) * 0.78;
            const end = start + 0.14;
            const rawT = invLerp(start, end, p);
            const glideP = easeOutCubic(rawT);
            const alphaP = easeOutCubic(invLerp(0, 0.25, rawT));

            const rawDx = ((prevX - spec.x) / 100) * secW * 0.85;
            const rawDy = ((prevY - spec.y) / 100) * secH * 0.72;
            const enterX = Math.max(-280, Math.min(280, rawDx)) * (1 - glideP);
            const enterY = Math.max(-220, Math.min(220, rawDy)) * (1 - glideP);

            const driftX = spec.dir * 34 * flow;
            const driftY = 18 * flow;
            const scale = 0.78 + 0.22 * glideP;

            el.style.transform = `translate3d(${(enterX + driftX).toFixed(1)}px, ${(enterY + driftY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
            el.style.opacity = alphaP.toFixed(3);
          });
        };

        applyCh4Trail(0);
        ScrollTrigger.create({
          trigger: ch4Sec,
          start: "top 90%",
          end: "bottom 14%",
          scrub: true,
          onUpdate: (self) => applyCh4Trail(self.progress),
        });
      }

      // 6. Chapter [05] Pinned Horizontal Scroll Five-Room Showcase (right -> left track synced to Lenis)
      const vaultPin = vaultPinRef.current;
      if (vaultPin) {
        const viewport = vaultPin.querySelector<HTMLElement>(".wf-vault-viewport");
        const track = vaultPin.querySelector<HTMLElement>(".wf-vault-track");
        const progressFill = vaultPin.querySelector<HTMLElement>(".wf-vault-progress-fill");
        const panels = Array.from(vaultPin.querySelectorAll<HTMLElement>(".wf-vault-panel"));
        const roomCount = Math.max(1, c.vault.rooms.length);
        let lastRoomIdx = 0;

        const applyVault = (p: number) => {
          if (window.innerWidth < 960) {
            if (track) track.style.transform = "";
            panels.forEach((panel) => {
              panel.style.opacity = "1";
              panel.style.transform = "";
              const dossier = panel.querySelector<HTMLElement>(".wf-vault-dossier");
              if (dossier) dossier.style.transform = "";
              const studyImg = panel.querySelector<HTMLElement>(".wf-study-img-btn img");
              if (studyImg) studyImg.style.transform = "";
            });
            return;
          }

          const maxShift = Math.max(0, (track?.scrollWidth ?? 0) - (viewport?.clientWidth ?? 0));
          if (track) {
            track.style.transform = `translate3d(${(-maxShift * p).toFixed(1)}px, 0, 0)`;
          }
          if (progressFill) {
            progressFill.style.transform = `scaleX(${Math.max(0.03, p).toFixed(4)})`;
          }

          const roomProgress = p * (roomCount - 1);
          panels.forEach((panel, idx) => {
            const signed = Math.max(-1, Math.min(1, roomProgress - idx));
            const dist = Math.abs(signed);
            const panelAlpha = 1 - 0.52 * dist;
            const panelScale = 1 - 0.032 * dist;
            panel.style.opacity = panelAlpha.toFixed(3);
            panel.style.transform = `scale(${panelScale.toFixed(4)})`;

            const dossier = panel.querySelector<HTMLElement>(".wf-vault-dossier");
            if (dossier) {
              dossier.style.transform = `translate3d(${(signed * -18).toFixed(1)}px, 0, 0)`;
            }

            const studyImg = panel.querySelector<HTMLElement>(".wf-study-img-btn img");
            if (studyImg) {
              studyImg.style.transform = `translate3d(${(signed * 3.8).toFixed(2)}%, 0, 0) scale(1.08)`;
            }
          });

          const nextIdx = Math.min(roomCount - 1, Math.max(0, Math.round(roomProgress)));
          if (nextIdx !== lastRoomIdx) {
            lastRoomIdx = nextIdx;
            const nextRoom = c.vault.rooms[nextIdx];
            if (nextRoom) {
              setSelectedRoomId(nextRoom.id);
            }
          }
        };

        applyVault(0);
        ScrollTrigger.create({
          trigger: vaultPin,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyVault(self.progress),
        });
      }

      // 7. Chapter [06] Obsidian Filmstrip: Orientation-adaptive asynchronous X/Y clip-path expand + inner lens parallax
      // - Starts at ~60% visible width & height (inset 20% per side), finishes cleanly as frame reaches viewport center
      // - Portrait frames (01 & 03): Height expands fast first (0.00 -> 0.62), Width follows (0.18 -> 1.00)
      // - Landscape frame (02): Width expands fast first (0.00 -> 0.62), Height follows (0.18 -> 1.00)
      root.querySelectorAll<HTMLElement>(".wf-film-frame").forEach((frame) => {
        const wrap = frame.querySelector<HTMLElement>(".wf-film-img-wrap");
        const img = frame.querySelector<HTMLElement>("img");
        const isLandscape = frame.classList.contains("is-landscape");
        let rawReveal = 0;
        let parallaxP = 0;

        const syncFrame = () => {
          const leadAxis = easeOutCubic(invLerp(0.0, 0.62, rawReveal));
          const lagAxis = easeInOutCubic(invLerp(0.18, 1.0, rawReveal));

          const expandX = isLandscape ? leadAxis : lagAxis;
          const expandY = isLandscape ? lagAxis : leadAxis;

          const insetX = 20 * (1 - expandX);
          const insetY = 20 * (1 - expandY);

          if (wrap) {
            wrap.style.clipPath =
              insetX <= 0.05 && insetY <= 0.05
                ? "inset(0% 0% 0% 0%)"
                : `inset(${insetY.toFixed(2)}% ${insetX.toFixed(2)}% ${insetY.toFixed(2)}% ${insetX.toFixed(2)}%)`;
          }
          if (img) {
            const combinedReveal = (expandX + expandY) * 0.5;
            const scale = 1.12 - 0.08 * combinedReveal;
            const driftY = -4.5 + 9.0 * parallaxP;
            img.style.transform = `translate3d(0, ${driftY.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
          }
        };

        syncFrame();
        ScrollTrigger.create({
          trigger: frame,
          start: "top 92%",
          end: "top 42%",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            rawReveal = self.progress;
            syncFrame();
          },
        });
        ScrollTrigger.create({
          trigger: frame,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            parallaxP = self.progress;
            syncFrame();
          },
        });
      });
    }, root);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [locale, c.vault.rooms]);

  const jumpToChapter = (chapterId: string) => {
    scrollToTarget(`#${chapterId}`);
  };

  const scrollToVaultRoom = (targetIdx: number) => {
    const clamped = Math.min(c.vault.rooms.length - 1, Math.max(0, targetIdx));
    const targetRoom = c.vault.rooms[clamped];
    if (targetRoom) setSelectedRoomId(targetRoom.id);

    const vaultPin = vaultPinRef.current;
    if (vaultPin && window.innerWidth >= 960) {
      const startY = vaultPin.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, vaultPin.offsetHeight - window.innerHeight);
      const frac = c.vault.rooms.length > 1 ? clamped / (c.vault.rooms.length - 1) : 0;
      scrollToY(startY + frac * scrollable);
      return;
    }
    scrollToTarget(`#wf-vault-room-${clamped}`);
  };

  return (
    <div ref={rootRef} className="wf-page -mt-20 sm:-mt-24">
      <LiquidGooFilterDef />
      <a className="wf-skip" href="#wf-content">
        {c.hud.skip}
      </a>

      {/* Tactile Paper / Film Grain Overlay */}
      <div className="wf-grain-overlay" aria-hidden="true" />

      {/* Walton Signature HUD (01 / 08) */}
      <WaltonHud
        copy={c.hud}
        locale={locale}
        onToggleLocale={toggleLocale}
        activeChapterIdx={activeChapterIdx}
        isDarkSurface={isDarkSurface}
        pastHero={pastHero}
        showBottomHud={showBottomHud}
        onSelectChapter={jumpToChapter}
      />

      {/* =====================================================================
          MAIN PARCHMENT CURTAIN (--z-main: 20) — Lifts at end to unveil Footer
          ===================================================================== */}
      <div id="wf-content" ref={curtainRef} className="wf-main-curtain">
        {/* CHAPTER 01 — MULTI-PLANE Z-DEPTH TYPOGRAPHY SANDWICH HERO */}
        <section id="ch-hero" className="wf-hero" aria-labelledby="wf-hero-h1">
          <div className="wf-hero-pin-wrap">
            <div className="wf-hero-sticky">
              <div className="wf-hero-stage">
                <div className="wf-hero-plane is-back" aria-hidden="true">
                  <figure className="wf-float-frame hb-1">
                    <img src="/images/preview-notes.jpg" alt="" width={360} height={260} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame hb-2">
                    <img src="/images/hybrid-overview.jpg" alt="" width={320} height={220} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame hb-3">
                    <img src="/images/preview-dashboard.jpg" alt="" width={280} height={200} decoding="async" />
                  </figure>
                  <span className="wf-swatch-chip hc-1" />
                  <span className="wf-swatch-chip hc-2" />
                </div>

                <div className="wf-hero-h1-exit">
                  <h1 id="wf-hero-h1" className="wf-hero-h1">
                    {c.hero.lines.map((line, i) => (
                      <span key={`${line}-${i}`} className="wf-hero-line">
                        <CarveText
                          text={line}
                          active={heroReady}
                          delayMs={50 + i * 95}
                          stepMs={26}
                          durationMs={820}
                          slidePx={-80}
                        />
                        {i < c.hero.lines.length - 1 ? " " : ""}
                      </span>
                    ))}
                  </h1>
                </div>

                <div className="wf-hero-plane is-front" aria-hidden="true">
                  <figure className="wf-float-frame hf-1">
                    <img
                      src="/images/preview-capture.jpg"
                      alt=""
                      width={480}
                      height={340}
                      fetchPriority="high"
                      decoding="async"
                    />
                  </figure>
                  <figure className="wf-float-frame hf-2">
                    <img src="/images/preview-graph.jpg" alt="" width={340} height={240} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame hf-3">
                    <img src="/images/preview-flashcards.jpg" alt="" width={310} height={225} decoding="async" />
                  </figure>
                </div>

                {/* Phase 2 Back Plane (z-index 1: Walton exact 9-item percentage constellation blue -> lime) */}
                <div className="wf-hero-plane is-phase2-back" aria-hidden="true">
                  {HERO_PHASE2.map((item, idx) => (
                    <div
                      key={idx}
                      className={item.kind === "chip" ? "wf-swatch-chip wf-hero-p2-item" : "wf-float-frame wf-hero-p2-item"}
                      style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                        width: item.w,
                        aspectRatio: item.ratio,
                        zIndex: HERO_PHASE2.length - idx,
                        backgroundColor: item.kind === "chip" ? item.color : undefined,
                      }}
                    >
                      {item.kind === "photo" && (
                        <img src={item.src} alt="" width={320} height={240} decoding="async" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Clean Walton Sightline: ROOT -> Growing Stem (▼ | ●) -> [ 01 ] */}
          <div className="wf-container wf-hero-stem-bridge" aria-hidden="true">
            <div className="wf-stem-arrow">
              <span className="wf-stem-tri" />
              <span className="wf-stem-bar" />
              <span className="wf-stem-dot" />
            </div>
          </div>
        </section>

        {/* EDITORIAL THESIS BRIDGE [ 01 ] + Relocated Opening CTA */}
        <section className="wf-thesis-sec" aria-label="Editorial thesis">
          <div className="wf-container wf-thesis-inner">
            <span className="wf-coord">{c.thesis.index}</span>
            <h2 className="wf-serif-h2 wf-thesis-h2">
              {c.thesis.leadA}
              <em>{c.thesis.leadItalic}</em>
              {c.thesis.leadB}
            </h2>
            <p className="wf-body-max">{c.thesis.sub}</p>
            <div className="wf-thesis-cta">
              <p className="wf-serif-lead">{c.hero.lead}</p>
              <div className="wf-thesis-cta-actions">
                <ConjoinedLink href="/notes" label={c.hero.cta} variant="ink" />
                <Link href="/demo" className="wf-thesis-demo-link">
                  <span>{c.hero.demoCta}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Walton Phase 3 Flowing Trail (left-top -> center -> right-bottom between [ 01 ] and [ 02 ]) */}
          <div className="wf-phase3-trail" aria-hidden="true">
            {HERO_PHASE3.map((item, idx) => (
              <div
                key={idx}
                className={item.kind === "chip" ? "wf-swatch-chip wf-p3-item" : "wf-float-frame wf-p3-item"}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: item.w,
                  aspectRatio: item.ratio,
                  zIndex: HERO_PHASE3.length - idx,
                  backgroundColor: item.kind === "chip" ? item.color : undefined,
                }}
              >
                {item.kind === "photo" && (
                  <img src={item.src} alt="" width={360} height={270} decoding="async" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* =================================================================
            CHAPTER 02 — SEPARATED CLOCKWISE ORBITAL RING + BRIDGE +
            SINGLE-STAGE SYMMETRIC CENTER CLIP-PATH PORTAL & STATIONARY WIPES
            ================================================================= */}
        <section id="ch-portal" className="wf-portal-chapter" aria-label="Browser memory portal">
          {/* Section A: Pinned Clockwise Orbital Ring -> Gentle Fade-Out */}
          <div ref={orbitalSecRef} className="wf-orbital-sec">
            <div className="wf-orbital-sticky">
              <div className="wf-orbital-stage">
                <div className="wf-orbit-ring" aria-hidden="true">
                  {ORBIT_TRAIL.map((item, idx) => (
                    <div
                      key={idx}
                      className={`wf-orbit-item is-${item.kind}`}
                      style={{
                        width: `${item.w}px`,
                        height: `${item.h}px`,
                        backgroundColor: item.kind === "chip" ? item.color : undefined,
                      }}
                    >
                      {item.kind === "photo" && (
                        <img
                          src={item.src}
                          alt=""
                          width={item.w * 2}
                          height={item.h * 2}
                          decoding="async"
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="wf-orbital-question">
                  <span className="wf-coord">{c.portal.index}</span>
                  <h2 className="wf-serif-h2">
                    {c.portal.questionPre}
                    <em>{c.portal.questionItalic}</em>
                    {c.portal.questionPost}
                  </h2>
                </div>
              </div>
            </div>
          </div>

          {/* Section B: Single Sticky 100svh Stage + Natural 1:1 Non-Sticky Bridge Copy */}
          <div ref={cinePortalRef} className="wf-cine-portal">
            {/* Left-aligned editorial bridge copy outside sticky -> scrolls up at pure 1:1 natural page speed */}
            <div className="wf-portal-bridge-layer">
              <div className="wf-container wf-portal-bridge-inner">
                <p className="wf-serif-bridge">
                  {c.portal.bridgeLead}
                  <a
                    href="#ch-hybrid"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToTarget("#ch-hybrid");
                    }}
                    className="wf-bridge-action"
                  >
                    <span className="wf-bridge-pill">{c.portal.bridgeHighlight}</span>
                    <span className="wf-bridge-plus" aria-hidden="true">
                      <Plus size={13} strokeWidth={2.1} />
                    </span>
                  </a>
                  {c.portal.bridgeTail}
                  <em className="wf-bridge-coda">{c.portal.bridgeCoda}</em>
                </p>
              </div>
            </div>

            <div className="wf-cine-sticky">
              {/* Strictly monotonic Right -> Left Phase 2/3 chase constellation (Slots 0..5 right, 7..12 left) */}
              <div className="wf-chase-layer" aria-hidden="true">
                {BRIDGE_CHASE_ITEMS.map((item, idx) => (
                  <div
                    key={idx}
                    className={item.kind === "chip" ? "wf-swatch-chip wf-chase-item" : "wf-float-frame wf-chase-item"}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      width: item.w,
                      aspectRatio: item.ratio,
                      zIndex: BRIDGE_CHASE_ITEMS.length - idx,
                      backgroundColor: item.kind === "chip" ? item.color : undefined,
                    }}
                  >
                    {item.kind === "photo" && (
                      <img src={item.src} alt="" width={360} height={270} decoding="async" />
                    )}
                  </div>
                ))}
              </div>

              {/* Top-left functional Share control during fullscreen portal */}
              <button
                type="button"
                className="wf-cine-share"
                onClick={() => {
                  const url = typeof window !== "undefined" ? window.location.href : "";
                  if (navigator.share) {
                    void navigator.share({ title: "BrainDrop", url }).catch(() => undefined);
                    return;
                  }
                  if (navigator.clipboard && url) {
                    void navigator.clipboard.writeText(url).then(() => {
                      setShareCopied(true);
                      window.setTimeout(() => setShareCopied(false), 1800);
                    });
                  }
                }}
              >
                <span>{shareCopied ? c.portal.copiedLabel : c.portal.shareLabel}</span>
                <Share2 size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>

              {c.portal.curtains.map((slide, idx) => {
                const roleClass = idx === 0 ? "is-s1" : idx === 1 ? "is-s2" : "is-s3";
                return (
                  <article key={slide.id} className={`wf-cine-slide ${roleClass}`}>
                    {/* 100% Opaque Full-Bleed Photo (zero scale distortion, sharp 0px corners) */}
                    <img
                      src={slide.imageSrc}
                      alt={slide.imageAlt}
                      className="wf-cine-photo"
                      width={1600}
                      height={1000}
                      decoding="async"
                    />
                    <div className="wf-cine-scrim" aria-hidden="true" />

                    {/* Center 1px White Schematic Vector + Electric Acid-Lime Node */}
                    <div className="wf-cine-diagram-wrap">
                      <PortalSchematicDiagram kind={slide.id} badge={slide.badge} />
                    </div>

                    {/* Bottom-Left Walton Stat Lockup */}
                    <div className="wf-container wf-cine-foot">
                      <div className="wf-cine-copy">
                        <h3 className="wf-stat-display is-lime">
                          {slide.statPre} <i>{slide.statItalic}</i> {slide.statPost}
                        </h3>
                        <p className="wf-curtain-body">{slide.body}</p>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Editorial Split Shutter: center horizon seam -> symmetric vertical aperture -> carved whisper */}
              <div className="wf-shutter-seam" aria-hidden="true" />
              <div className="wf-shutter-blade is-top" aria-hidden="true" />
              <div className="wf-shutter-blade is-bot" aria-hidden="true" />
              <div className="wf-exit-curtain" aria-hidden="true">
                <div className="wf-exit-whisper-mask">
                  <p className="wf-serif-whisper wf-exit-whisper">{c.whisper.line}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WHISPER BREATHING STEM CONNECTOR INTO [ 03 ] */}
        <div className="wf-whisper" aria-hidden="true">
          <div className="wf-container wf-whisper-inner">
            <svg width="16" height="110" viewBox="0 0 16 110" fill="none">
              <line
                x1="8"
                y1="0"
                x2="8"
                y2="102"
                stroke="currentColor"
                strokeWidth="1.1"
                className="wf-stem-line"
              />
              <circle cx="8" cy="105" r="2.8" fill="currentColor" />
            </svg>
          </div>
        </div>

        {/* =================================================================
            CHAPTER 03 — PINNED 3-COLUMN CENTER PORTRAIT STATIONARY SPLIT-WIPE
            ================================================================= */}
        <section
          id="ch-split"
          ref={splitSecRef}
          className="wf-split-sec"
          aria-labelledby="wf-split-h2"
        >
          <div className="wf-split-sticky">
            <div className="wf-container wf-split-inner">
              <div className="wf-split-head">
                <span className="wf-coord">{c.splitPortrait.index}</span>
                <h2 id="wf-split-h2" className="wf-serif-h2">
                  <CarveText
                    text={c.splitPortrait.headingPre.trim()}
                    delayMs={40}
                    stepMs={16}
                    durationMs={700}
                    slidePx={-36}
                  />{" "}
                  <em>
                    <CarveText
                      text={c.splitPortrait.headingItalic}
                      delayMs={220}
                      stepMs={18}
                      durationMs={700}
                      slidePx={-36}
                    />
                  </em>{" "}
                  <CarveText
                    text={c.splitPortrait.headingPost}
                    delayMs={320}
                    stepMs={16}
                    durationMs={700}
                    slidePx={-36}
                  />
                </h2>
              </div>

              <div className="wf-split-grid">
                {/* Column 1 (Left): Stat A */}
                <div className="wf-split-col is-left">
                  <h3 className="wf-split-stat">
                    {c.splitPortrait.left.statPre}{" "}
                    <i>{c.splitPortrait.left.statItalic}</i>{" "}
                    {c.splitPortrait.left.statPost}
                  </h3>
                  <p className="wf-split-body">{c.splitPortrait.left.body}</p>
                </div>

                {/* Column 2 (Center): 392x556px Portrait Frame with Entry Expand + Stationary Split-Wipe */}
                <div className="wf-split-frame">
                  <div className="wf-split-layer is-a">
                    <img
                      src={c.splitPortrait.firstImg}
                      alt={c.splitPortrait.firstAlt}
                      width={784}
                      height={1112}
                      decoding="async"
                    />
                    <div className="wf-split-scrim" aria-hidden="true" />
                    <SplitPortraitDiagram variant="single" />
                  </div>

                  <div className="wf-split-layer is-b">
                    <img
                      src={c.splitPortrait.secondImg}
                      alt={c.splitPortrait.secondAlt}
                      width={784}
                      height={1112}
                      decoding="async"
                    />
                    <div className="wf-split-scrim" aria-hidden="true" />
                    <SplitPortraitDiagram variant="double" />
                  </div>
                </div>

                {/* Column 3 (Right): Stat B (fades in as split-wipe crosses 50%) */}
                <div className="wf-split-col is-right">
                  <h3 className="wf-split-stat">
                    {c.splitPortrait.right.statPre}{" "}
                    <i>{c.splitPortrait.right.statItalic}</i>{" "}
                    {c.splitPortrait.right.statPost}
                  </h3>
                  <p className="wf-split-body">{c.splitPortrait.right.body}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 04 — RIGHT-COLUMN EDITORIAL METRICS + LEFT-START DIAGONAL PHOTO CASCADE */}
        <section id="ch-proof" className="wf-cards-sec" aria-labelledby="wf-cards-h2">
          <div className="wf-container wf-proof-col-wrap">
            <div className="wf-proof-right-col">
              <div className="wf-sec-header wf-proof-head">
                <span className="wf-coord">{c.cards.index}</span>
                <h2 id="wf-cards-h2" className="wf-serif-h2">
                  <CarveText
                    text={c.cards.headingPre.trim()}
                    delayMs={40}
                    stepMs={16}
                    durationMs={700}
                    slidePx={-36}
                  />{" "}
                  <em>
                    <CarveText
                      text={c.cards.headingItalic}
                      delayMs={220}
                      stepMs={18}
                      durationMs={700}
                      slidePx={-36}
                    />
                  </em>
                  <CarveText
                    text={c.cards.headingPost}
                    delayMs={300}
                    stepMs={16}
                    durationMs={700}
                    slidePx={-36}
                  />
                </h2>
              </div>

              <div className="wf-proof-list">
                {c.cards.items.map((item) => (
                  <article key={item.id} className="wf-proof-item">
                    <span className="wf-proof-rule" aria-hidden="true" />
                    <div className="wf-proof-content">
                      <p className="wf-proof-label">{item.label}</p>
                      <h3 className="wf-proof-stat">
                        {item.statPre} <i>{item.statItalic}</i> {item.statPost}
                      </h3>
                      <p className="wf-proof-body">{item.body}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>

          {/* Open breathing runway for lower diagonal mosaic (Images 3-4) */}
          <div className="wf-ch4-runway" aria-hidden="true" />

          {/* Strictly monotonic Right-Top -> Center -> Left-Bottom behind-previous chase cascade */}
          <div className="wf-ch4-trail" aria-hidden="true">
            {CH4_TRAIL.map((item, idx) => (
              <div
                key={idx}
                className={item.kind === "chip" ? "wf-swatch-chip wf-ch4-item" : "wf-float-frame wf-ch4-item"}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: item.w,
                  aspectRatio: item.ratio,
                  zIndex: CH4_TRAIL.length - idx,
                  backgroundColor: item.kind === "chip" ? item.color : undefined,
                }}
              >
                {item.kind === "photo" && (
                  <img src={item.src} alt="" width={420} height={320} decoding="async" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* CHAPTER 05 — PINNED HORIZONTAL SCROLL FIVE-ROOM VAULT SHOWCASE */}
        <section id="ch-vault" className="wf-vault-sec" aria-labelledby="wf-vault-h2">
          <div className="wf-container wf-vault-intro">
            <div className="wf-sec-header">
              <span className="wf-coord">{c.vault.index}</span>
              <h2 id="wf-vault-h2" className="wf-serif-h2">
                <CarveText
                  text={c.vault.headingPre.trim()}
                  delayMs={40}
                  stepMs={16}
                  durationMs={700}
                  slidePx={-36}
                />{" "}
                <em>
                  <CarveText
                    text={c.vault.headingItalic}
                    delayMs={220}
                    stepMs={18}
                    durationMs={700}
                    slidePx={-36}
                  />
                </em>
                <CarveText
                  text={c.vault.headingPost}
                  delayMs={320}
                  stepMs={16}
                  durationMs={700}
                  slidePx={-36}
                />
              </h2>
            </div>
          </div>

          <div ref={vaultPinRef} className="wf-vault-pin">
            <div className="wf-vault-sticky">
              {/* Top Clickable Index Rail + Live/Study Switch + 1px Horizontal Progress Line */}
              <div className="wf-container wf-vault-rail-wrap">
                <div className="wf-vault-rail-bar">
                  <div className="wf-room-tabs" role="tablist" aria-label="BrainDrop rooms">
                    {c.vault.rooms.map((rm, idx) => {
                      const isSelected = rm.id === activeRoom.id;
                      return (
                        <button
                          key={rm.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          className={`wf-room-tab ${isSelected ? "is-active" : ""}`}
                          onClick={() => scrollToVaultRoom(idx)}
                        >
                          <span className="wf-mono">{rm.index}</span>
                          <span>{rm.label}</span>
                          {isSelected && (
                            <motion.span
                              layoutId="wf-room-underline"
                              className="wf-tab-ink-line"
                              transition={{ type: "spring", stiffness: 420, damping: 38 }}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="wf-mode-tabs" role="tablist" aria-label="Preview mode">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={vaultMode === "live"}
                      className={`wf-mode-tab ${vaultMode === "live" ? "is-active" : ""}`}
                      onClick={() => setVaultMode("live")}
                    >
                      <span>{c.vault.liveMode}</span>
                      {vaultMode === "live" && (
                        <motion.span
                          layoutId="wf-mode-underline"
                          className="wf-tab-ink-line"
                          transition={{ type: "spring", stiffness: 440, damping: 38 }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={vaultMode === "study"}
                      className={`wf-mode-tab ${vaultMode === "study" ? "is-active" : ""}`}
                      onClick={() => setVaultMode("study")}
                    >
                      <span>{c.vault.studyMode}</span>
                      {vaultMode === "study" && (
                        <motion.span
                          layoutId="wf-mode-underline"
                          className="wf-tab-ink-line"
                          transition={{ type: "spring", stiffness: 440, damping: 38 }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </div>

                <div className="wf-vault-progress-track" aria-hidden="true">
                  <span className="wf-vault-progress-fill" />
                </div>
              </div>

              {/* Horizontal Sliding Five-Room Track */}
              <div className="wf-vault-viewport">
                <div className="wf-vault-track">
                  {c.vault.rooms.map((rm, idx) => (
                    <article
                      key={rm.id}
                      id={`wf-vault-room-${idx}`}
                      className="wf-vault-panel"
                      aria-label={`${rm.index} ${rm.title}`}
                    >
                      <div className="wf-vault-workbench">
                        <div className="wf-vault-stage-col">
                          <AnimatePresence mode="wait" initial={false}>
                            {vaultMode === "live" ? (
                              <motion.div
                                key="live"
                                className="wf-stage-motion"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                              >
                                <VaultLivePreview
                                  roomId={rm.id}
                                  locale={locale}
                                  isActive={rm.id === activeRoom.id}
                                />
                              </motion.div>
                            ) : (
                              <motion.div
                                key="study"
                                className="wf-stage-motion"
                                initial={{ opacity: 0, scale: 1.02 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                              >
                                <div className="wf-study-frame">
                                  <button
                                    type="button"
                                    className="wf-study-img-btn"
                                    onClick={() => {
                                      setSelectedRoomId(rm.id);
                                      setLightboxOpen(true);
                                    }}
                                    aria-label={`${rm.title} — ${c.vault.expandLabel}`}
                                  >
                                    <img
                                      src={rm.imageSrc}
                                      alt={rm.imageAlt}
                                      width={1200}
                                      height={800}
                                      decoding="async"
                                    />
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        <div className="wf-vault-dossier">
                          <div className="wf-dossier-main">
                            <h3 className="wf-serif-h3">{rm.title}</h3>
                            <p className="wf-dossier-body">{rm.synopsis}</p>
                          </div>

                          <div className="wf-dossier-foot">
                            <ConjoinedLink
                              href={rm.route}
                              label={rm.cta}
                              variant="ink"
                              size="sm"
                            />
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 06 — HARD HORIZONTAL CUT TO #12110E GRAINED OBSIDIAN */}
        <section id="ch-hybrid" className="wf-obsidian-sec" aria-labelledby="wf-hybrid-h2">
          <div className="wf-container">
            <div className="wf-obsidian-split">
              <div className="wf-obsidian-sticky">
                <span className="wf-coord is-light">{c.hybrid.index}</span>
                <h2 id="wf-hybrid-h2" className="wf-serif-h2 is-light">
                  <CarveText
                    text={c.hybrid.leadPre.trim()}
                    delayMs={40}
                    stepMs={16}
                    durationMs={700}
                    slidePx={-36}
                  />{" "}
                  <em>
                    <CarveText
                      text={c.hybrid.leadItalic}
                      delayMs={200}
                      stepMs={18}
                      durationMs={700}
                      slidePx={-36}
                    />
                  </em>{" "}
                  <CarveText
                    text={c.hybrid.leadPost.trim()}
                    delayMs={300}
                    stepMs={16}
                    durationMs={700}
                    slidePx={-36}
                  />
                </h2>

                <div className="wf-obsidian-pillars">
                  {c.hybrid.pillars.map((p, idx) => {
                    const isLit = activePillarIdx === idx;
                    return (
                      <button
                        key={p.title}
                        type="button"
                        className={`wf-obsidian-pillar ${isLit ? "is-lit" : ""}`}
                        onClick={() => scrollToTarget(`#wf-film-${idx}`)}
                      >
                        <h3>{p.title}</h3>
                        <p>{p.body}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="wf-obsidian-cta">
                  <ConjoinedLink
                    href="/notes"
                    label={c.hybrid.cta}
                    variant="lime"
                  />
                </div>
              </div>

              <div className="wf-filmstrip">
                {[
                  { src: "/images/preview-capture.jpg", ratio: "is-portrait is-offset-left" },
                  { src: "/images/hybrid-overview.jpg", ratio: "is-landscape" },
                  { src: "/images/preview-graph.jpg", ratio: "is-portrait is-offset-right" },
                ].map((frame, idx) => (
                  <figure
                    key={frame.src}
                    id={`wf-film-${idx}`}
                    ref={(el) => {
                      pillarRefs.current[idx] = el;
                    }}
                    data-film-idx={idx}
                    className={`wf-film-frame ${frame.ratio}`}
                  >
                    <div className="wf-film-img-wrap">
                      <img
                        src={frame.src}
                        alt={c.hybrid.filmAlts[idx]}
                        width={960}
                        height={960}
                        decoding="async"
                      />
                    </div>
                  </figure>
                ))}
              </div>
            </div>

            <div className="wf-privacy-band">
              <div className="wf-privacy-head">
                <h3 className="wf-serif-h2 is-light">{c.hybrid.privacyHeading}</h3>
                <div className="wf-preset-tabs" role="tablist" aria-label="Redaction presets">
                  {c.hybrid.presets.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={presetIdx === idx}
                      className={`wf-preset-tab ${presetIdx === idx ? "is-active" : ""}`}
                      onClick={() => setPresetIdx(idx)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wf-privacy-split">
                <div className="wf-privacy-pane">
                  <label htmlFor="wf-pii-textarea" className="wf-privacy-col-label">
                    {c.hybrid.beforeLabel}
                  </label>
                  <textarea
                    id="wf-pii-textarea"
                    className="wf-dark-textarea"
                    value={currentDraft}
                    maxLength={320}
                    rows={4}
                    aria-label={c.hybrid.textareaLabel}
                    onChange={(e) =>
                      setDraftByLocale((prev) => ({
                        ...prev,
                        [presetKey]: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="wf-privacy-pane is-output" aria-live="polite">
                  <span className="wf-privacy-col-label">{c.hybrid.afterLabel}</span>
                  <div className="wf-dark-output">
                    {renderSanitized(liveRedaction.sanitized)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 07 — MONUMENTAL MANIFESTO PULL-QUOTE */}
        <section id="ch-manifesto" className="wf-manifesto-sec" aria-label="Retention manifesto">
          <div className="wf-container wf-manifesto-grid">
            <div className="wf-manifesto-quote-col">
              <span className="wf-coord">{c.manifesto.index}</span>
              <span className="wf-quote-mark" aria-hidden="true">
                “
              </span>
              <blockquote className="wf-monument-quote">
                {c.manifesto.quoteLines.map((ln, idx) => {
                  const trailing = idx < c.manifesto.quoteLines.length - 1 ? " " : "";
                  if (!ln.italicWord) {
                    return (
                      <span key={idx}>
                        {ln.text}
                        {trailing}
                      </span>
                    );
                  }
                  const parts = ln.text.split(ln.italicWord);
                  return (
                    <span key={idx}>
                      {parts[0]}
                      <em>{ln.italicWord}</em>
                      {parts[1]}
                      {trailing}
                    </span>
                  );
                })}
              </blockquote>
              <p className="wf-caption">{c.manifesto.attribution}</p>
            </div>

            <div className="wf-manifesto-trail" aria-hidden="true">
              <figure className="wf-trail-photo is-a" data-speed-y="-50">
                <img src="/images/preview-flashcards.jpg" alt="" width={680} height={500} decoding="async" />
              </figure>
              <span className="wf-swatch-chip is-trail-lime" data-speed-y="-30" />
              <figure className="wf-trail-photo is-b" data-speed-y="-85">
                <img src="/images/preview-notes.jpg" alt="" width={460} height={340} decoding="async" />
              </figure>
            </div>
          </div>
        </section>

        {/* CHAPTER 08 — QUIET EDITORIAL FAQ */}
        <section id="ch-faq" className="wf-faq-sec" aria-labelledby="wf-faq-h2">
          <div className="wf-container wf-faq-grid">
            <div className="wf-faq-aside">
              <span className="wf-coord">{c.manifesto.faqIndex}</span>
              <h2 id="wf-faq-h2" className="wf-serif-h2">
                {c.manifesto.faqHeading}
              </h2>
              <ConjoinedLink
                href="/braindrop-extension.zip"
                download
                label={c.manifesto.extensionCta}
                variant="ink"
                icon="download"
                size="sm"
              />
            </div>

            <div className="wf-faq-list">
              {c.manifesto.faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="wf-faq-item">
                    <button
                      type="button"
                      className="wf-faq-q"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      <span className="wf-faq-icon" aria-hidden="true">
                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          className="wf-faq-a-wrap"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <p className="wf-faq-a">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* THEATER CURTAIN-REVEAL STICKY OBSIDIAN FOOTER */}
      <footer id="wf-footer" className="wf-footer">
        {/* Full-Bleed Chiaroscuro Photographic Backdrop Synced to Hovered Workspace Room */}
        <div className="wf-footer-backdrop" aria-hidden="true">
          {FOOTER_PLATES.map((plate) => (
            <img
              key={plate.key}
              src={plate.src}
              alt=""
              width={1440}
              height={960}
              decoding="async"
              className={activeFooterPlate.key === plate.key ? "is-active" : ""}
            />
          ))}
        </div>

        <div className="wf-container wf-footer-inner">
          <div
            className="wf-footer-top"
            onMouseLeave={() => setFooterPlateHref(null)}
          >
            <div className="wf-footer-cta-block">
              <h2 className="wf-serif-h2 is-light">{c.footer.heading}</h2>
              <p className="wf-light-body">{c.footer.sub}</p>
              <div className="wf-footer-actions">
                <ConjoinedLink
                  href="/notes"
                  label={c.footer.primaryCta}
                  variant="lime"
                />
                <ConjoinedLink
                  href="/braindrop-extension.zip"
                  download
                  label={c.footer.secondaryCta}
                  variant="outline-light"
                  icon="download"
                />
              </div>
            </div>

            <div className="wf-footer-cols">
              <div className="wf-footer-col">
                <span className="wf-caption is-light">{c.footer.colWorkspace}</span>
                <ul>
                  {c.hud.workspaceLinks.map((lnk) => (
                    <li key={lnk.href}>
                      <Link
                        href={lnk.href}
                        className={footerPlateHref === lnk.href ? "is-active" : ""}
                        onMouseEnter={() => setFooterPlateHref(lnk.href)}
                        onFocus={() => setFooterPlateHref(lnk.href)}
                      >
                        {lnk.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="wf-footer-col">
                <span className="wf-caption is-light">{c.footer.colChapters}</span>
                <ul>
                  {c.hud.chapters.slice(0, 6).map((ch) => (
                    <li key={ch.id}>
                      <a
                        href={`#${ch.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          jumpToChapter(ch.id);
                        }}
                      >
                        {ch.num} · {ch.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="wf-footer-meta">
            <span className="wf-caption is-light">{c.footer.copyright}</span>
            <button type="button" className="wf-back-top" onClick={() => scrollToY(0)}>
              <span>{c.footer.backToTop}</span>
              <ArrowUp size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="wf-footer-monument" aria-hidden="true">
          <span>BRAINDROP</span>
          <i className="wf-footer-dot" />
        </div>
      </footer>

      {/* Vault Atelier Study Fullscreen Lightbox */}
      <AnimatePresence>
        {lightboxOpen && activeRoom && (
          <motion.div
            className="wf-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={activeRoom.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setLightboxOpen(false)}
          >
            <motion.div
              className="wf-lightbox-shell"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="wf-lightbox-bar">
                <span className="wf-mono is-light">
                  {activeRoom.index} / 0{c.vault.rooms.length} · {activeRoom.title}
                </span>
                <div className="wf-steppers">
                  <button
                    type="button"
                    className="wf-lightbox-btn"
                    aria-label={c.vault.prevLabel}
                    onClick={() => {
                      const prev =
                        (activeRoomIdx - 1 + c.vault.rooms.length) % c.vault.rooms.length;
                      setSelectedRoomId(c.vault.rooms[prev].id);
                    }}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="wf-lightbox-btn"
                    aria-label={c.vault.nextLabel}
                    onClick={() => {
                      const next = (activeRoomIdx + 1) % c.vault.rooms.length;
                      setSelectedRoomId(c.vault.rooms[next].id);
                    }}
                  >
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="wf-lightbox-btn"
                    aria-label={c.vault.closeLabel}
                    onClick={() => setLightboxOpen(false)}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="wf-lightbox-media">
                <img
                  src={activeRoom.imageSrc}
                  alt={activeRoom.imageAlt}
                  width={1280}
                  height={820}
                />
              </div>

              <div className="wf-lightbox-foot">
                <p className="wf-light-body">{activeRoom.studyCaption}</p>
                <ConjoinedLink
                  href={activeRoom.route}
                  label={activeRoom.cta}
                  variant="lime"
                  size="sm"
                  onClick={() => setLightboxOpen(false)}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
