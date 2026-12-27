"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useTourStore } from "@/stores/tour-store";
import { useNotesStore } from "@/stores/notes-store";
import { useLocale } from "@/components/layout/LocaleProvider";
import {
  DEMO_TOUR_STEPS,
  DEMO_TOUR_UI_COPY,
  type TourPlacement,
} from "@/lib/demo-tour-steps";

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const CARD_WIDTH_DESKTOP = 376;
const CARD_DEFAULT_HEIGHT = 368;
const VIEWPORT_MARGIN = 16;
const TOP_SAFE_CLEARANCE = 108; // 64px Navbar + 36px DemoModeBanner + 8px breathing room
const GAP_FROM_SPOTLIGHT = 18;

function computeCardPosition(
  rect: SpotlightRect | null,
  preferred: TourPlacement,
  vw: number,
  vh: number,
  cardHeight: number
): { left: number; top: number; width: number; isDockedBottom: boolean } {
  const effectiveHeight = Math.max(260, cardHeight || CARD_DEFAULT_HEIGHT);

  // Mobile or unmeasurable target -> anchored editorial bottom sheet
  if (!rect || vw < 768) {
    const mobileWidth = Math.min(440, vw - VIEWPORT_MARGIN * 2);
    return {
      left: Math.round((vw - mobileWidth) / 2),
      top: Math.max(TOP_SAFE_CLEARANCE, vh - effectiveHeight - 20),
      width: mobileWidth,
      isDockedBottom: true,
    };
  }

  const cardW = Math.min(CARD_WIDTH_DESKTOP, vw - VIEWPORT_MARGIN * 2);
  const spaceRight = vw - (rect.left + rect.width) - VIEWPORT_MARGIN;
  const spaceLeft = rect.left - VIEWPORT_MARGIN;
  const spaceBottom = vh - (rect.top + rect.height) - VIEWPORT_MARGIN;
  const spaceTop = rect.top - TOP_SAFE_CLEARANCE;

  const fits = (place: TourPlacement): boolean => {
    if (place === "right") return spaceRight >= cardW + GAP_FROM_SPOTLIGHT;
    if (place === "left") return spaceLeft >= cardW + GAP_FROM_SPOTLIGHT;
    if (place === "bottom") return spaceBottom >= effectiveHeight + GAP_FROM_SPOTLIGHT;
    return spaceTop >= effectiveHeight + GAP_FROM_SPOTLIGHT;
  };

  const candidates: TourPlacement[] = [
    preferred,
    ...(["right", "left", "bottom", "top"] as const).filter(
      (p) => p !== preferred
    ),
  ];

  const chosen = candidates.find(fits);

  const clampX = (x: number) =>
    Math.max(VIEWPORT_MARGIN, Math.min(vw - cardW - VIEWPORT_MARGIN, x));
  const clampY = (y: number) =>
    Math.max(TOP_SAFE_CLEARANCE, Math.min(vh - effectiveHeight - VIEWPORT_MARGIN, y));

  if (chosen === "right") {
    return {
      left: Math.round(rect.left + rect.width + GAP_FROM_SPOTLIGHT),
      top: Math.round(clampY(rect.top)),
      width: cardW,
      isDockedBottom: false,
    };
  }

  if (chosen === "left") {
    return {
      left: Math.round(rect.left - cardW - GAP_FROM_SPOTLIGHT),
      top: Math.round(clampY(rect.top)),
      width: cardW,
      isDockedBottom: false,
    };
  }

  if (chosen === "bottom") {
    return {
      left: Math.round(clampX(rect.left + rect.width / 2 - cardW / 2)),
      top: Math.round(rect.top + rect.height + GAP_FROM_SPOTLIGHT),
      width: cardW,
      isDockedBottom: false,
    };
  }

  if (chosen === "top") {
    return {
      left: Math.round(clampX(rect.left + rect.width / 2 - cardW / 2)),
      top: Math.round(
        Math.max(TOP_SAFE_CLEARANCE, rect.top - effectiveHeight - GAP_FROM_SPOTLIGHT)
      ),
      width: cardW,
      isDockedBottom: false,
    };
  }

  // Target fills most of viewport (e.g., Graph Canvas or Manuscript Editor):
  // Park card cleanly in bottom-right corner without hiding center stage.
  return {
    left: Math.round(vw - cardW - 24),
    top: Math.round(Math.max(TOP_SAFE_CLEARANCE, vh - effectiveHeight - 24)),
    width: cardW,
    isDockedBottom: true,
  };
}

export function DemoGuidedTour() {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { locale, toggleLocale } = useLocale();

  const isDemoMode = useNotesStore((s) => s.isDemoMode);
  const isOpen = useTourStore((s) => s.isOpen);
  const stepIndex = useTourStore((s) => s.stepIndex);
  const nextStep = useTourStore((s) => s.nextStep);
  const prevStep = useTourStore((s) => s.prevStep);
  const closeTour = useTourStore((s) => s.closeTour);

  const [mounted, setMounted] = useState(false);
  const [viewport, setViewport] = useState({ vw: 1440, vh: 900 });
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(
    null
  );
  const [cardHeight, setCardHeight] = useState(CARD_DEFAULT_HEIGHT);

  const hasScrolledStepRef = useRef<string>("");
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    const syncViewport = () => {
      setViewport({ vw: window.innerWidth, vh: window.innerHeight });
    };
    syncViewport();
    window.addEventListener("resize", syncViewport, { passive: true });
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  const isSuppressedRoute = pathname === "/" || pathname === "/demo";
  const isActive = mounted && isOpen && isDemoMode && !isSuppressedRoute;
  const activeStep = DEMO_TOUR_STEPS[stepIndex] ?? DEMO_TOUR_STEPS[0];

  // Auto-navigate when current step belongs to another workspace room
  useEffect(() => {
    if (!isActive || !activeStep) return;
    if (pathname !== activeStep.route) {
      setSpotlightRect(null);
      router.push(activeStep.route);
    }
  }, [isActive, activeStep, pathname, router]);

  // Measure target element rect & scroll into view once per step
  const measureTarget = useCallback(() => {
    if (!isActive || !activeStep || pathname !== activeStep.route) {
      return false;
    }

    const el = document.querySelector<HTMLElement>(activeStep.selector);
    if (!el) return false;

    const raw = el.getBoundingClientRect();
    if (raw.width < 6 || raw.height < 6) return false;

    const stepKey = `${activeStep.id}-${pathname}`;
    if (hasScrolledStepRef.current !== stepKey) {
      hasScrolledStepRef.current = stepKey;
      const isOutsideVertically =
        raw.top < TOP_SAFE_CLEARANCE || raw.bottom > window.innerHeight - 24;
      if (isOutsideVertically) {
        el.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: activeStep.scrollBlock || "center",
          inline: "nearest",
        });
      }
    }

    const pad = activeStep.padding;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const left = Math.max(4, raw.left - pad);
    const top = Math.max(4, raw.top - pad);
    const right = Math.min(vw - 4, raw.right + pad);
    const bottom = Math.min(vh - 4, raw.bottom + pad);

    setSpotlightRect({
      left,
      top,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    });

    return true;
  }, [isActive, activeStep, pathname, reducedMotion]);

  useEffect(() => {
    if (!isActive || !activeStep) return;
    if (pathname !== activeStep.route) return;

    hasScrolledStepRef.current = "";

    let cancelled = false;
    let attempts = 0;
    let rafId = 0;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const attachObserver = () => {
      const targetEl = document.querySelector<HTMLElement>(activeStep.selector);
      if (targetEl && typeof ResizeObserver !== "undefined") {
        resizeObserver?.disconnect();
        resizeObserver = new ResizeObserver(() => {
          measureTarget();
        });
        resizeObserver.observe(targetEl);
      }
    };

    const tryLocate = () => {
      if (cancelled) return;
      const found = measureTarget();
      if (found) {
        attachObserver();
        // Re-measure after smooth scroll finishes settling
        pollTimer = setTimeout(() => {
          if (!cancelled) measureTarget();
        }, 360);
        return;
      }

      attempts += 1;
      if (attempts < 28) {
        pollTimer = setTimeout(tryLocate, 60);
      } else {
        setSpotlightRect(null);
      }
    };

    rafId = requestAnimationFrame(tryLocate);

    const onScrollOrResize = () => {
      measureTarget();
    };

    window.addEventListener("scroll", onScrollOrResize, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (pollTimer) clearTimeout(pollTimer);
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [isActive, activeStep, pathname, measureTarget]);

  // Measure actual rendered coachmark card height whenever step/locale/viewport changes
  useEffect(() => {
    if (!isActive) return;
    const measureCard = () => {
      const h = cardRef.current?.getBoundingClientRect().height;
      if (h && h > 100) {
        setCardHeight(Math.ceil(h));
      }
    };
    const raf = requestAnimationFrame(measureCard);
    return () => cancelAnimationFrame(raf);
  }, [isActive, stepIndex, locale, viewport.vw]);

  // Keyboard navigation: ArrowRight / Enter -> Next, ArrowLeft -> Back, Escape -> Close
  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeTour(true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nextStep();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevStep();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isActive, nextStep, prevStep, closeTour]);

  if (!isActive || !activeStep) return null;

  const ui = DEMO_TOUR_UI_COPY[locale === "id" ? "id" : "en"];
  const stepCopy = activeStep.copy[locale === "id" ? "id" : "en"];
  const totalSteps = DEMO_TOUR_STEPS.length;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const progressPct = ((stepIndex + 1) / totalSteps) * 100;

  const cardPos = computeCardPosition(
    spotlightRect,
    activeStep.preferredPlacement,
    viewport.vw,
    viewport.vh,
    cardHeight
  );

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={`${ui.tourLabel} ${stepIndex + 1} / ${totalSteps}: ${stepCopy.title}`}
    >
      {/* 1. Archival Full-Viewport SVG Cutout Backdrop */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-auto"
        width={viewport.vw}
        height={viewport.vh}
        aria-hidden="true"
        onClick={() => closeTour(true)}
      >
        <defs>
          <mask id="wf-demo-tour-cutout-mask">
            <rect
              x="0"
              y="0"
              width={viewport.vw}
              height={viewport.vh}
              fill="white"
            />
            {spotlightRect && viewport.vw >= 768 && (
              <rect
                x={spotlightRect.left}
                y={spotlightRect.top}
                width={spotlightRect.width}
                height={spotlightRect.height}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.vw}
          height={viewport.vh}
          fill="rgba(18, 17, 14, 0.58)"
          mask="url(#wf-demo-tour-cutout-mask)"
        />
      </svg>

      {/* 2. Sharp 0px Acid-Lime Hairline Frame Highlighting Active Target */}
      {spotlightRect && viewport.vw >= 768 && (
        <motion.div
          aria-hidden="true"
          className="fixed pointer-events-none border-[1.5px] border-[var(--accent-lime)]"
          initial={false}
          animate={{
            left: spotlightRect.left,
            top: spotlightRect.top,
            width: spotlightRect.width,
            height: spotlightRect.height,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
          }
          style={{
            boxShadow: "0 0 0 1px rgba(18, 17, 14, 0.45)",
          }}
        >
          {/* Crisp 6px corner architectural ticks */}
          <span className="absolute -top-[1.5px] -left-[1.5px] w-2 h-2 border-t-2 border-l-2 border-[var(--accent-lime)]" />
          <span className="absolute -top-[1.5px] -right-[1.5px] w-2 h-2 border-t-2 border-r-2 border-[var(--accent-lime)]" />
          <span className="absolute -bottom-[1.5px] -left-[1.5px] w-2 h-2 border-b-2 border-l-2 border-[var(--accent-lime)]" />
          <span className="absolute -bottom-[1.5px] -right-[1.5px] w-2 h-2 border-b-2 border-r-2 border-[var(--accent-lime)]" />
        </motion.div>
      )}

      {/* 3. Sharp 0px Editorial Coachmark Card */}
      <AnimatePresence mode="wait">
        <motion.div
          ref={cardRef}
          key={activeStep.id}
          initial={
            reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
          }
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
          }
          onClick={(e) => e.stopPropagation()}
          className="fixed z-[75] bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--text-primary)] dark:border-[var(--accent-lime)] shadow-[var(--preview-shadow)] flex flex-col"
          style={{
            left: cardPos.left,
            top: cardPos.isDockedBottom ? undefined : cardPos.top,
            bottom: cardPos.isDockedBottom ? 20 : undefined,
            width: cardPos.width,
          }}
        >
          {/* Top 2px Editorial Progress Track */}
          <div className="w-full h-[2px] bg-[var(--border)] overflow-hidden">
            <motion.div
              className="h-full bg-[var(--text-primary)] dark:bg-[var(--accent-lime)] origin-left"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
              }
            />
          </div>

          {/* Card Header: Step Coordinate + Room Label + EN/ID Toggle + Close */}
          <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 font-mono text-[11px] text-[var(--text-muted)]">
              <span className="text-[var(--text-primary)] font-medium shrink-0">
                {String(stepIndex + 1).padStart(2, "0")} /{" "}
                {String(totalSteps).padStart(2, "0")}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{stepCopy.roomLabel}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleLocale}
                className="h-6 px-2 border border-[var(--border)] hover:border-[var(--text-primary)] font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title={
                  locale === "id"
                    ? "Switch tour to English"
                    : "Ganti panduan ke Bahasa Indonesia"
                }
              >
                {locale === "id" ? "ID / EN" : "EN / ID"}
              </button>

              <button
                type="button"
                onClick={() => closeTour(true)}
                aria-label={ui.closeAria}
                className="h-6 w-6 border border-[var(--border)] hover:border-[var(--text-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-4 sm:p-5 space-y-3">
            <h3 className="font-serif text-xl font-normal leading-snug tracking-tight text-[var(--text-primary)]">
              {stepCopy.title}
            </h3>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {stepCopy.body}
            </p>

            <div className="pt-2.5 border-t border-[var(--border)]/80 text-xs text-[var(--text-muted)] leading-relaxed border-l-2 border-l-[var(--accent-lime)] pl-2.5">
              {stepCopy.tip}
            </div>
          </div>

          {/* Card Footer: Skip + Back / Next Controls */}
          <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--bg-secondary)]/55 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => closeTour(true)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-hover)] transition-colors cursor-pointer"
            >
              {ui.skip}
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="h-8 px-3 border border-[var(--border)] hover:border-[var(--text-primary)] bg-[var(--bg-primary)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{ui.back}</span>
                </button>
              )}

              <button
                type="button"
                onClick={nextStep}
                className="h-8 px-3.5 bg-[var(--button-bg)] text-[var(--button-text)] hover:bg-[var(--button-hover)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isLast ? ui.finish : ui.next}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Subtle Keyboard Hint Line (Desktop) */}
          <div className="hidden sm:flex px-4 py-1.5 border-t border-[var(--border)]/60 bg-[var(--bg-primary)] items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
            <span>{ui.kbdHint}</span>
            <span>Demo Sandbox</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
