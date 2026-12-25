"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export function FluidCursor() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Workspace-only: canonical landing page ("/") keeps native OS cursor
    if (pathname === "/") return;

    if (
      typeof window === "undefined" ||
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });

    const state = {
      targetX: -120,
      targetY: -120,
      ringX: -120,
      ringY: -120,
      dotX: -120,
      dotY: -120,
      radius: 13,
      targetRadius: 13,
      opacity: 0,
      targetOpacity: 0,
      hoverMix: 0,
      pressMix: 0,
      visible: false,
      isInteractive: false,
      isTextZone: false,
      isPressed: false,
    };

    const ripples: ClickRipple[] = [];

    const classifyTarget = (target: HTMLElement | null) => {
      if (!target) {
        state.isInteractive = false;
        state.isTextZone = false;
        return;
      }

      const textEl = target.closest(
        'textarea, input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), .ProseMirror, [contenteditable="true"]'
      );
      if (textEl) {
        state.isTextZone = true;
        state.isInteractive = false;
        return;
      }

      state.isTextZone = false;
      state.isInteractive = Boolean(
        target.closest(
          'button, a, select, summary, [role="button"], [role="tab"], .interactive-target'
        )
      );
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!state.visible) {
        state.ringX = e.clientX;
        state.ringY = e.clientY;
        state.dotX = e.clientX;
        state.dotY = e.clientY;
      }
      state.targetX = e.clientX;
      state.targetY = e.clientY;
      state.visible = true;
      classifyTarget(e.target as HTMLElement | null);
    };

    const onMouseDown = (e: MouseEvent) => {
      state.isPressed = true;
      if (ripples.length < 6) {
        ripples.push({
          x: e.clientX,
          y: e.clientY,
          radius: state.isInteractive ? 14 : 9,
          maxRadius: state.isInteractive ? 36 : 28,
          alpha: 0.62,
        });
      }
    };

    const onMouseUp = () => {
      state.isPressed = false;
    };

    const onMouseLeave = () => {
      state.visible = false;
      state.isPressed = false;
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);

    let animationId = 0;

    const render = () => {
      animationId = requestAnimationFrame(render);

      const transitionMode = document.documentElement.getAttribute(
        "data-theme-transition"
      );
      if (transitionMode === "venom" || transitionMode === "iris") {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Weighted archival inertia for outer reticle, near-instant core dot
      state.ringX += (state.targetX - state.ringX) * 0.19;
      state.ringY += (state.targetY - state.ringY) * 0.19;
      state.dotX += (state.targetX - state.dotX) * 0.58;
      state.dotY += (state.targetY - state.dotY) * 0.58;

      state.targetRadius = state.isInteractive
        ? 21
        : state.isTextZone
          ? 7.5
          : 13;
      state.targetOpacity = !state.visible
        ? 0
        : state.isTextZone
          ? 0.24
          : 1;

      state.radius += (state.targetRadius - state.radius) * 0.22;
      state.opacity += (state.targetOpacity - state.opacity) * 0.2;
      state.hoverMix += ((state.isInteractive ? 1 : 0) - state.hoverMix) * 0.2;
      state.pressMix += ((state.isPressed ? 1 : 0) - state.pressMix) * 0.3;

      const isDark = document.documentElement.dataset.theme === "dark";

      // 1. Sharp 1px Click Ripples (Zero blur, 60-30-10 compliant)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.17 + 0.45;
        r.alpha -= 0.036;

        if (r.alpha <= 0.01) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.strokeStyle = isDark
          ? `rgba(231, 231, 43, ${r.alpha.toFixed(3)})`
          : `rgba(18, 17, 14, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (state.opacity <= 0.01) return;

      const activeRadius = state.radius * (1 - state.pressMix * 0.16);
      const h = state.hoverMix;

      ctx.save();
      ctx.globalAlpha = state.opacity;

      // 2. Subtle Acid-Lime flat tint inside ring strictly on interactive hover (no blur/glow)
      if (h > 0.03) {
        ctx.fillStyle = isDark
          ? `rgba(231, 231, 43, ${(0.11 * h).toFixed(3)})`
          : `rgba(231, 231, 43, ${(0.24 * h).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(state.ringX, state.ringY, activeRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Crisp 1px Archival Reticle Ring
      if (isDark) {
        ctx.strokeStyle =
          h > 0.45
            ? `rgba(231, 231, 43, ${(0.72 + 0.24 * h).toFixed(3)})`
            : `rgba(255, 252, 248, ${(0.38 + 0.34 * h).toFixed(3)})`;
      } else {
        ctx.strokeStyle = `rgba(18, 17, 14, ${(0.38 + 0.5 * h).toFixed(3)})`;
      }
      ctx.lineWidth = 1 + 0.25 * h;
      ctx.beginPath();
      ctx.arc(state.ringX, state.ringY, activeRadius, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Precision cardinal ticks emerge on interactive hover
      if (h > 0.12) {
        const tickLen = 3.2 * h;
        const innerR = activeRadius - 1;
        const outerR = activeRadius + tickLen;
        ctx.strokeStyle = isDark
          ? `rgba(231, 231, 43, ${(0.9 * h).toFixed(3)})`
          : `rgba(18, 17, 14, ${(0.82 * h).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Top, Right, Bottom, Left micro-ticks
        ctx.moveTo(state.ringX, state.ringY - innerR);
        ctx.lineTo(state.ringX, state.ringY - outerR);
        ctx.moveTo(state.ringX + innerR, state.ringY);
        ctx.lineTo(state.ringX + outerR, state.ringY);
        ctx.moveTo(state.ringX, state.ringY + innerR);
        ctx.lineTo(state.ringX, state.ringY + outerR);
        ctx.moveTo(state.ringX - innerR, state.ringY);
        ctx.lineTo(state.ringX - outerR, state.ringY);
        ctx.stroke();
      }

      // 5. Sharp Core Dot (Obsidian ink on Parchment; Acid-Lime / Parchment on Obsidian)
      const dotRadius = (2.1 + 0.65 * h) * (1 - state.pressMix * 0.2);
      ctx.fillStyle = isDark
        ? h > 0.45
          ? "#E7E72B"
          : "#FFFCF8"
        : "#12110E";
      ctx.beginPath();
      ctx.arc(state.dotX, state.dotY, dotRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [pathname]);

  if (pathname === "/") return null;

  return (
    <canvas
      ref={canvasRef}
      className="fluid-cursor-canvas fixed inset-0 w-screen h-screen pointer-events-none z-[99999]"
      aria-hidden="true"
    />
  );
}
