"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUp, Maximize2, Minus, Plus, X } from "lucide-react";
import { sanitize } from "@braindrop/core";
import { useLocale } from "@/components/layout/LocaleProvider";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { scrollToTarget, scrollToY } from "@/lib/smooth-scroll";
import { WALTON_COPY } from "@/lib/landing-walton-copy";
import type { VaultRoomItem } from "@/lib/landing-walton-copy";
import { CarveText } from "./CarveText";
import { ConjoinedLink } from "./ConjoinedControl";
import {
  CardSchematicDiagram,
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

export function ExperimentLanding() {
  useSmoothScroll();
  const { locale, toggleLocale } = useLocale();
  const c = WALTON_COPY[locale];

  const rootRef = useRef<HTMLDivElement>(null);
  const orbitalSecRef = useRef<HTMLDivElement>(null);
  const cinePortalRef = useRef<HTMLDivElement>(null);
  const splitSecRef = useRef<HTMLElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);

  // HUD & Hero state
  const [heroReady, setHeroReady] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isDarkSurface, setIsDarkSurface] = useState(false);
  const [showBottomHud, setShowBottomHud] = useState(false);

  // Chapter [05] Interactive Five-Room Vault state
  const [selectedRoomId, setSelectedRoomId] = useState<VaultRoomItem["id"]>("capture");
  const [vaultMode, setVaultMode] = useState<"live" | "study">("live");
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Chapter [06] Obsidian Hybrid Stage + Live Redaction state
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [presetIdx, setPresetIdx] = useState(0);
  const [draftByLocale, setDraftByLocale] = useState<Record<string, string>>({});
  const pillarRefs = useRef<(HTMLElement | null)[]>([]);

  // Chapter [08] FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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
        const scrollable = Math.max(1, cr.height - vh);
        const cineProg = -cr.top / scrollable;
        // Once Slide 1 clip-path expands past ~80% (progress >= 0.20) through end of Slide 3
        if (cineProg >= 0.2 && cr.bottom >= 64) {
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
      const pastHero = heroEl ? heroEl.getBoundingClientRect().bottom < vh * 0.45 : false;
      const footerExposed = mainCurtain
        ? mainCurtain.getBoundingClientRect().bottom < vh - 80
        : false;
      const shouldShow = pastHero && !footerExposed;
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
      // 1A. Chapter [01] Hero Scroll Choreography (Locked during Phase 1 -> Text rises during Phase 2 diagonal cluster)
      const heroPinWrap = document.querySelector<HTMLElement>(".wf-hero-pin-wrap");
      if (heroPinWrap) {
        const heroH1 = heroPinWrap.querySelector<HTMLElement>(".wf-hero-h1");
        // Phase 1: Left sweeps far rightward (+190..+280px), Right holds longer then nudges left-up
        const p1Config = [
          { sel: ".hb-3", start: 0.0, end: 0.24, tx: 280, ty: -85 },
          { sel: ".hf-2", start: 0.04, end: 0.28, tx: 230, ty: -75 },
          { sel: ".hc-1", start: 0.08, end: 0.32, tx: 190, ty: -65 },
          { sel: ".hb-1", start: 0.12, end: 0.36, tx: 210, ty: -55 },
          { sel: ".hf-1", start: 0.2, end: 0.44, tx: -32, ty: -65 },
          { sel: ".hf-3", start: 0.26, end: 0.49, tx: -48, ty: -75 },
          { sel: ".hc-2", start: 0.31, end: 0.53, tx: -36, ty: -55 },
          { sel: ".hb-2", start: 0.35, end: 0.56, tx: -58, ty: -60 },
        ];
        const p1Items = p1Config
          .map((cfg) => ({ ...cfg, el: heroPinWrap.querySelector<HTMLElement>(cfg.sel) }))
          .filter((item): item is typeof item & { el: HTMLElement } => Boolean(item.el));
        const p1Els = p1Items.map((i) => i.el);
        const p2Els = Array.from(heroPinWrap.querySelectorAll<HTMLElement>(".wf-hero-p2-item"));

        const applyHero = (p: number) => {
          // Gentle rise during Phase 2 while staying sharp (scale/fade runs ONLY after unpin!)
          const riseP = invLerp(0.42, 1.0, p);
          if (heroH1) {
            heroH1.style.transform = `translate3d(0, ${(-60 * riseP).toFixed(1)}px, 0)`;
          }

          // Phase 1 (0.00 -> 0.54): Collective curve flow + staggered 1-by-1 shrink
          const flow1 = invLerp(0, 0.54, p);
          p1Items.forEach(({ el, start, end, tx, ty }) => {
            const arcX = tx * Math.pow(flow1, tx > 0 ? 1.08 : 0.95);
            const arcY = ty * flow1;
            const shrinkP = easeInOutCubic(invLerp(start, end, p));
            const scale = 1 - shrinkP;
            const alpha = Math.max(0, 1 - invLerp(0.45, 1.0, shrinkP));

            el.style.transform = `translate3d(${arcX.toFixed(1)}px, ${arcY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
            el.style.opacity = alpha.toFixed(3);
          });

          // Phase 2 (0.42 -> 0.98): Blooms behind WHERE and scrolls gently alongside headline
          const p2Config = [
            { start: 0.42, end: 0.56 },
            { start: 0.47, end: 0.62 },
            { start: 0.53, end: 0.68 },
            { start: 0.59, end: 0.74 },
            { start: 0.65, end: 0.8 },
            { start: 0.71, end: 0.86 },
            { start: 0.77, end: 0.92 },
            { start: 0.83, end: 0.98 },
          ];
          p2Els.forEach((el, idx) => {
            const cfg = p2Config[idx];
            if (!cfg) return;
            const bloomP = easeOutCubic(invLerp(cfg.start, cfg.end, p));
            const driftX = 24 * (1 - bloomP);
            const driftY = -55 * riseP;
            el.style.transform = `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0) scale(${bloomP.toFixed(3)})`;
            el.style.opacity = bloomP.toFixed(3);
          });
        };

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
          applyHero(0);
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
              applyHero(self.progress);
            }
          },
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

      // 3B. Chapter [02] Section B: Single-Sticky Fullscreen Portal
      // - Slide 1 expands symmetrically from center portrait -> 100% fullscreen.
      // - Slide 2 & Slide 3 transition via stationary bottom-to-top wipe
      //   clip-path: inset(var(--wipe) 0% 0% 0%) (matching Chapter [03]), with
      //   outgoing UI faded out prior to the wipe and incoming UI revealed only at 100%.
      const cineEl = cinePortalRef.current;
      if (cineEl) {
        const s1 = cineEl.querySelector<HTMLElement>(".wf-cine-slide.is-s1");
        const s2 = cineEl.querySelector<HTMLElement>(".wf-cine-slide.is-s2");
        const s3 = cineEl.querySelector<HTMLElement>(".wf-cine-slide.is-s3");

        const applyCine = (p: number) => {
          const isMobile = window.innerWidth < 768;
          const startCy = isMobile ? 25.0 : 31.3;
          const startCx = isMobile ? 16.5 : 40.5;

          // -----------------------------------------------------------------
          // SLIDE 1: Center Portrait Expand -> Fullscreen Hold -> UI Fade Out
          // -----------------------------------------------------------------
          const s1ExpandP = easeInOutCubic(invLerp(0.0, 0.2, p));
          const s1Cy = startCy * (1 - s1ExpandP);
          const s1Cx = startCx * (1 - s1ExpandP);

          const s1UiIn = easeOutCubic(invLerp(0.2, 0.3, p));
          const s1UiOut = 1 - easeInOutCubic(invLerp(0.36, 0.42, p));
          const s1UiAlpha = Math.min(s1UiIn, s1UiOut);

          if (s1) {
            s1.style.setProperty("--cy", `${s1Cy.toFixed(3)}%`);
            s1.style.setProperty("--cx", `${s1Cx.toFixed(3)}%`);
            s1.style.setProperty("--ui-alpha", s1UiAlpha.toFixed(3));
            s1.style.setProperty("--ui-y", `${((1 - s1UiIn) * 26).toFixed(1)}px`);
            s1.style.setProperty("--draw", s1UiIn.toFixed(3));
          }

          // -----------------------------------------------------------------
          // SLIDE 2: Stationary Bottom-to-Top Wipe (over stationary Slide 1)
          // -----------------------------------------------------------------
          const s2WipeP = easeInOutCubic(invLerp(0.42, 0.58, p));
          const s2UiIn = easeOutCubic(invLerp(0.58, 0.67, p));
          const s2UiOut = 1 - easeInOutCubic(invLerp(0.72, 0.78, p));
          const s2UiAlpha = Math.min(s2UiIn, s2UiOut);

          if (s2) {
            s2.style.setProperty("--wipe", `${((1 - s2WipeP) * 100).toFixed(3)}%`);
            s2.style.setProperty("--ui-alpha", s2UiAlpha.toFixed(3));
            s2.style.setProperty("--ui-y", `${((1 - s2UiIn) * 26).toFixed(1)}px`);
            s2.style.setProperty("--draw", s2UiIn.toFixed(3));
          }

          // -----------------------------------------------------------------
          // SLIDE 3: Stationary Bottom-to-Top Wipe (over stationary Slide 2)
          // -----------------------------------------------------------------
          const s3WipeP = easeInOutCubic(invLerp(0.78, 0.92, p));
          const s3UiIn = easeOutCubic(invLerp(0.92, 1.0, p));

          if (s3) {
            s3.style.setProperty("--wipe", `${((1 - s3WipeP) * 100).toFixed(3)}%`);
            s3.style.setProperty("--ui-alpha", s3UiIn.toFixed(3));
            s3.style.setProperty("--ui-y", `${((1 - s3UiIn) * 26).toFixed(1)}px`);
            s3.style.setProperty("--draw", s3UiIn.toFixed(3));
          }
        };

        applyCine(0);
        ScrollTrigger.create({
          trigger: cineEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.35,
          onUpdate: (self) => applyCine(self.progress),
        });
      }

      // 4. Chapter [03] Pinned 3-Column Center Portrait Stationary Split-Wipe
      const splitEl = splitSecRef.current;
      if (splitEl) {
        const layer1 = splitEl.querySelector<HTMLElement>(".wf-split-layer.is-a");
        const layer2 = splitEl.querySelector<HTMLElement>(".wf-split-layer.is-b");
        const colLeft = splitEl.querySelector<HTMLElement>(".wf-split-col.is-left");
        const colRight = splitEl.querySelector<HTMLElement>(".wf-split-col.is-right");

        const applySplit = (p: number) => {
          const draw1 = easeOutCubic(invLerp(0.0, 0.22, p));
          const wipeP = easeInOutCubic(invLerp(0.24, 0.76, p));
          const draw2 = easeOutCubic(invLerp(0.38, 0.82, p));

          const leftFade = 1 - 0.72 * easeInOutCubic(invLerp(0.45, 0.66, p));
          const rightIn = easeOutCubic(invLerp(0.48, 0.74, p));

          if (layer1) {
            layer1.style.setProperty("--draw", Math.max(0.25, draw1).toFixed(3));
          }
          if (layer2) {
            layer2.style.setProperty("--split-wipe", `${((1 - wipeP) * 100).toFixed(3)}%`);
            layer2.style.setProperty("--draw", draw2.toFixed(3));
          }
          if (colLeft) {
            colLeft.style.opacity = leftFade.toFixed(3);
          }
          if (colRight) {
            colRight.style.opacity = rightIn.toFixed(3);
            colRight.style.transform = `translateY(${((1 - rightIn) * 20).toFixed(1)}px)`;
          }
        };

        applySplit(0);
        ScrollTrigger.create({
          trigger: splitEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.35,
          onUpdate: (self) => applySplit(self.progress),
        });
      }

      // 5. Chapter [04] Staggered 1:1 Square Data Cards — Walton clip-path inset(25% -> 0%) Reveal + SVG Draw
      root.querySelectorAll<HTMLElement>(".wf-square-card").forEach((card) => {
        const applyCard = (p: number) => {
          const revealP = easeInOutCubic(invLerp(0.0, 0.55, p));
          const insetPct = (1 - revealP) * 25;
          const uiP = easeOutCubic(invLerp(0.45, 0.92, p));
          const drawP = easeOutCubic(invLerp(0.5, 1.0, p));

          card.style.setProperty("--clip", `${insetPct.toFixed(2)}%`);
          card.style.setProperty("--card-ui", uiP.toFixed(3));
          card.style.setProperty("--card-y", `${((1 - uiP) * 18).toFixed(1)}px`);
          card.style.setProperty("--draw", drawP.toFixed(3));
        };

        applyCard(0);
        ScrollTrigger.create({
          trigger: card,
          start: "top 95%",
          end: "top 38%",
          scrub: 0.15,
          onUpdate: (self) => applyCard(self.progress),
        });
      });
    }, root);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [locale]);

  const jumpToChapter = (chapterId: string) => {
    scrollToTarget(`#${chapterId}`);
  };

  return (
    <div ref={rootRef} className="wf-page -mt-20 sm:-mt-24">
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

                {/* Phase 2 Back Plane (z-index 1: all Phase 2 elements behind rising headline, spread high at top) */}
                <div className="wf-hero-plane is-phase2-back" aria-hidden="true">
                  <span className="wf-swatch-chip wf-hero-p2-item hp2-c1" />
                  <figure className="wf-float-frame wf-hero-p2-item hp2-1">
                    <img src="/images/preview-notes.jpg" alt="" width={180} height={135} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame wf-hero-p2-item hp2-2">
                    <img src="/images/preview-graph.jpg" alt="" width={320} height={240} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame wf-hero-p2-item hp2-3">
                    <img src="/images/hybrid-overview.jpg" alt="" width={600} height={375} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame wf-hero-p2-item hp2-4">
                    <img src="/images/preview-flashcards.jpg" alt="" width={340} height={212} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame wf-hero-p2-item hp2-5">
                    <img src="/images/preview-dashboard.jpg" alt="" width={350} height={220} decoding="async" />
                  </figure>
                  <figure className="wf-float-frame wf-hero-p2-item hp2-6">
                    <img src="/images/preview-capture.jpg" alt="" width={180} height={135} decoding="async" />
                  </figure>
                  <span className="wf-swatch-chip wf-hero-p2-item hp2-c2" />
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
              <ConjoinedLink href="/notes" label={c.hero.cta} variant="ink" />
            </div>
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

          {/* Editorial Bridge Paragraph + Floating Scatter Chips */}
          <div className="wf-portal-bridge">
            <span className="wf-bridge-chip is-left" data-speed-y="-36" aria-hidden="true" />
            <div className="wf-container wf-portal-bridge-inner">
              <p className="wf-serif-bridge">
                {c.portal.bridgeLead}
                <span className="wf-bridge-pill">{c.portal.bridgeHighlight}</span>
                {c.portal.bridgeTail}
              </p>
            </div>
            <span className="wf-bridge-chip is-right" data-speed-y="-52" aria-hidden="true" />
          </div>

          {/* Section B: ONE Single Sticky 100svh Stage Containing All 3 Stationary Slides */}
          <div ref={cinePortalRef} className="wf-cine-portal">
            <div className="wf-cine-sticky">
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
            </div>
          </div>
        </section>

        {/* WHISPER BREATHING INTERLUDE */}
        <div className="wf-whisper" aria-hidden="true">
          <div className="wf-container wf-whisper-inner">
            <p className="wf-serif-whisper">{c.whisper.line}</p>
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
                  {c.splitPortrait.headingPre}
                  <em>{c.splitPortrait.headingItalic}</em>{" "}
                  {c.splitPortrait.headingPost}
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

                {/* Column 2 (Center): 392x556px Portrait Frame with Stationary clip-path Split-Wipe */}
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

        {/* CHAPTER 04 — STAGGERED CHESSBOARD 1:1 SQUARE DATA CARDS */}
        <section id="ch-proof" className="wf-cards-sec" aria-labelledby="wf-cards-h2">
          <div className="wf-container">
            <div className="wf-sec-header is-centered">
              <span className="wf-coord">{c.cards.index}</span>
              <h2 id="wf-cards-h2" className="wf-serif-h2">
                {c.cards.headingPre}
                <em>{c.cards.headingItalic}</em>
                {c.cards.headingPost}
              </h2>
            </div>

            <div className="wf-square-stack">
              {c.cards.items.map((card) => (
                <div key={card.id} className={`wf-square-row is-${card.align}`}>
                  <article className="wf-square-card">
                    <img
                      src={card.imageSrc}
                      alt={card.imageAlt}
                      className="wf-square-bg"
                      width={960}
                      height={960}
                      decoding="async"
                    />
                    <div className="wf-square-scrim" aria-hidden="true" />

                    <CardSchematicDiagram kind={card.id} badge={card.badge} />

                    <div className="wf-square-copy">
                      <h3 className="wf-square-stat">
                        {card.statPre} <i>{card.statItalic}</i> {card.statPost}
                      </h3>
                      <p className="wf-square-body">{card.body}</p>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CHAPTER 05 — INTERACTIVE FIVE-ROOM VAULT ATELIER */}
        <section id="ch-vault" className="wf-vault-sec" aria-labelledby="wf-vault-h2">
          <div className="wf-container">
            <div className="wf-sec-header">
              <span className="wf-coord">{c.vault.index}</span>
              <h2 id="wf-vault-h2" className="wf-serif-h2">
                {c.vault.headingPre}
                <em>{c.vault.headingItalic}</em>
                {c.vault.headingPost}
              </h2>
              <p className="wf-body-max">{c.vault.sub}</p>
            </div>

            <div className="wf-room-tabs" role="tablist" aria-label="BrainDrop rooms">
              {c.vault.rooms.map((rm) => {
                const isSelected = rm.id === activeRoom.id;
                return (
                  <button
                    key={rm.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`wf-room-tab ${isSelected ? "is-active" : ""}`}
                    onClick={() => setSelectedRoomId(rm.id)}
                  >
                    <span className="wf-mono">{rm.index}</span>
                    <span>{rm.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="wf-vault-workbench">
              <div className="wf-vault-stage-col">
                <div className="wf-vault-toolbar">
                  <div className="wf-mode-pills" role="tablist" aria-label="Preview mode">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={vaultMode === "live"}
                      className={`wf-mode-pill ${vaultMode === "live" ? "is-active" : ""}`}
                      onClick={() => setVaultMode("live")}
                    >
                      {c.vault.liveMode}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={vaultMode === "study"}
                      className={`wf-mode-pill ${vaultMode === "study" ? "is-active" : ""}`}
                      onClick={() => setVaultMode("study")}
                    >
                      {c.vault.studyMode}
                    </button>
                  </div>

                  {vaultMode === "study" && (
                    <button
                      type="button"
                      className="wf-expand-btn"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`${c.vault.expandLabel} ${activeRoom.title}`}
                    >
                      <Maximize2 size={13} aria-hidden="true" />
                      <span>{c.vault.expandLabel}</span>
                    </button>
                  )}
                </div>

                {vaultMode === "live" ? (
                  <VaultLivePreview roomId={activeRoom.id} locale={locale} />
                ) : (
                  <div className="wf-study-frame">
                    <button
                      type="button"
                      className="wf-study-img-btn"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`${activeRoom.studyCaption} — ${c.vault.expandLabel}`}
                    >
                      <img
                        src={activeRoom.imageSrc}
                        alt={activeRoom.imageAlt}
                        width={1200}
                        height={800}
                        decoding="async"
                      />
                    </button>
                    <div className="wf-study-cap">
                      <span className="wf-caption">{activeRoom.studyCaption}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="wf-vault-dossier">
                <div className="wf-dossier-top">
                  <span className="wf-mono">
                    {activeRoom.index} / 0{c.vault.rooms.length}
                  </span>
                  <span className="wf-lime-chip">{activeRoom.tierLabel}</span>
                </div>

                <div className="wf-dossier-main">
                  <h3 className="wf-serif-h3">{activeRoom.title}</h3>
                  <span className="wf-mono wf-muted">{activeRoom.locationLine}</span>
                  <p className="wf-dossier-body">{activeRoom.synopsis}</p>
                </div>

                <dl className="wf-dossier-specs">
                  <div>
                    <dt className="wf-caption">{activeRoom.specALabel}</dt>
                    <dd>{activeRoom.specAValue}</dd>
                  </div>
                  <div>
                    <dt className="wf-caption">{activeRoom.specBLabel}</dt>
                    <dd>{activeRoom.specBValue}</dd>
                  </div>
                </dl>

                <div className="wf-dossier-foot">
                  <ConjoinedLink
                    href={activeRoom.route}
                    label={activeRoom.cta}
                    variant="ink"
                    size="sm"
                  />

                  <div className="wf-steppers">
                    <button
                      type="button"
                      className="wf-step-btn"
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
                      className="wf-step-btn"
                      aria-label={c.vault.nextLabel}
                      onClick={() => {
                        const next = (activeRoomIdx + 1) % c.vault.rooms.length;
                        setSelectedRoomId(c.vault.rooms[next].id);
                      }}
                    >
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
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
                  {c.hybrid.lead}
                </h2>

                <div className="wf-obsidian-pillars">
                  {c.hybrid.pillars.map((p, idx) => {
                    const isLit = activePillarIdx === idx;
                    return (
                      <div
                        key={p.title}
                        className={`wf-obsidian-pillar ${isLit ? "is-lit" : ""}`}
                      >
                        <h3>{p.title}</h3>
                        <p>{p.body}</p>
                      </div>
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
                  { src: "/images/preview-capture.jpg", ratio: "is-portrait" },
                  { src: "/images/preview-notes.jpg", ratio: "is-landscape" },
                  { src: "/images/preview-graph.jpg", ratio: "is-portrait" },
                  { src: "/images/hybrid-overview.jpg", ratio: "is-landscape" },
                ].map((frame, idx) => (
                  <figure
                    key={frame.src}
                    ref={(el) => {
                      pillarRefs.current[idx] = el;
                    }}
                    data-film-idx={idx}
                    className={`wf-film-frame ${frame.ratio}`}
                  >
                    <div className="wf-film-img-wrap">
                      <img
                        src={frame.src}
                        alt={c.hybrid.filmCaptions[idx]}
                        width={900}
                        height={900}
                        decoding="async"
                      />
                    </div>
                    <figcaption className="wf-mono is-light">
                      {c.hybrid.filmCaptions[idx]}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <div className="wf-privacy-band">
              <div className="wf-privacy-head">
                <h3 className="wf-serif-h2 is-light">{c.hybrid.privacyHeading}</h3>
                <p className="wf-light-body">{c.hybrid.privacySub}</p>
              </div>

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

              <div className="wf-privacy-grid">
                <div className="wf-dark-box">
                  <div className="wf-dark-box-head">
                    <label htmlFor="wf-pii-textarea" className="wf-caption is-light">
                      {c.hybrid.beforeLabel}
                    </label>
                    <span className="wf-mono is-light">{currentDraft.length} chars</span>
                  </div>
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

                <div className="wf-dark-box" aria-live="polite">
                  <div className="wf-dark-box-head">
                    <span className="wf-caption is-light">{c.hybrid.afterLabel}</span>
                    <span className="wf-lime-chip">
                      {liveRedaction.redactions.length > 0
                        ? `${liveRedaction.redactions.length} ${c.hybrid.maskedSuffix}`
                        : c.hybrid.clearLabel}
                    </span>
                  </div>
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
        <div className="wf-container">
          <div className="wf-footer-top">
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
                      <a href={lnk.href}>{lnk.label}</a>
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
