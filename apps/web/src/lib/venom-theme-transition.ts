/**
 * Live-Reveal Dense Venom / Symbiote Tendril-Web Theme Transition (~780ms)
 *
 * Uses a single native ViewTransition started immediately on click (zero Stage-1 pause)
 * masked live by an inline SVG <mask id="wf-venom-mask"> on ::view-transition-new(root):
 * - 32 sinuous branching Venom tendrils + ~72 forked sub-veins + ~160 curved cross-web
 *   strands shoot rapidly outward from the toggle button (x, y), IMMEDIATELY revealing
 *   the live new Dark/Light UI & flipped typography inside every vein and web strand.
 * - Behind the dense web, a smooth 48-point Bezier organic fluid wave continuously
 *   swells to swallow the full viewport into the new theme with zero blackout blanket.
 */

export type VenomTheme = "light" | "dark";

const SVG_NS = "http://www.w3.org/2000/svg";

interface Pt {
  x: number;
  y: number;
}

interface PrimaryRay {
  angle: number;
  spikeAmp: number;
  d: string;
  width: number;
  delay: number;
  points: Pt[];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeInQuad(t: number): number {
  return t * t;
}

function makeRng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Converts control points into a smooth midpoint-quadratic SVG path string. */
function pointsToSmoothSvgPath(pts: Pt[]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `${d} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/** Smooth closed 48-point quadratic-Bezier organic fluid wave SVG path. */
function buildFluidWaveSvgPath(
  ox: number,
  oy: number,
  baseRadius: number,
  rayAngles: number[],
  raySpikes: number[],
  lobeStrength: number,
  timePhase: number
): string {
  const count = 48;
  const pts: Pt[] = [];

  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    let lobe = 0;
    for (let r = 0; r < rayAngles.length; r++) {
      let diff = Math.abs(theta - rayAngles[r]);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 0.24) {
        const u = 1 - diff / 0.24;
        const smooth = u * u * (3 - 2 * u);
        lobe = Math.max(lobe, smooth * raySpikes[r]);
      }
    }

    const ripple =
      Math.sin(theta * 6 + timePhase) * 0.05 +
      Math.cos(theta * 11 - timePhase * 1.25) * 0.03;

    const radius = Math.max(0, baseRadius * (1 + (lobe + ripple) * lobeStrength));
    pts.push({
      x: ox + Math.cos(theta) * radius,
      y: oy + Math.sin(theta) * radius,
    });
  }

  const last = pts[count - 1];
  const first = pts[0];
  let d = `M ${((last.x + first.x) * 0.5).toFixed(1)} ${((last.y + first.y) * 0.5).toFixed(1)}`;
  for (let i = 0; i < count; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % count];
    const mx = (cur.x + next.x) * 0.5;
    const my = (cur.y + next.y) * 0.5;
    d += ` Q ${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `${d} Z`;
}

function buildDenseSymbioteSvg(ox: number, oy: number, maxR: number, w: number, h: number, seed: number) {
  const rand = makeRng(seed);
  const rayCount = 32;
  const segments = 10;

  const rays: PrimaryRay[] = [];
  const rayAngles: number[] = [];
  const raySpikes: number[] = [];

  // 1. Generate 32 sinuous primary tendrils
  for (let i = 0; i < rayCount; i++) {
    const baseAngle = (i / rayCount) * Math.PI * 2;
    const angle = baseAngle + (rand() - 0.5) * ((Math.PI * 2) / rayCount) * 0.44;
    const reach = maxR * (0.86 + rand() * 0.34);
    const width = 3.2 + rand() * 4.8;
    const spikeAmp = 0.24 + rand() * 0.24;
    const delay = rand() * 0.09;

    rayAngles.push(angle);
    raySpikes.push(spikeAmp);

    const pts: Pt[] = [{ x: ox, y: oy }];
    const waveFreq = 1.6 + rand() * 1.8;
    const wavePhase = rand() * Math.PI * 2;
    const waveAmp = 0.075 + rand() * 0.075;
    const stepLen = reach / segments;

    let px = ox;
    let py = oy;
    for (let s = 1; s <= segments; s++) {
      const frac = s / segments;
      const a = angle + Math.sin(frac * Math.PI * waveFreq + wavePhase) * waveAmp * (0.35 + frac);
      px += Math.cos(a) * stepLen;
      py += Math.sin(a) * stepLen;
      pts.push({ x: px, y: py });
    }

    rays.push({
      angle,
      spikeAmp,
      d: pointsToSmoothSvgPath(pts),
      width,
      delay,
      points: pts,
    });
  }

  // 2. Generate ~76 forked secondary & tertiary veins grouped into 5 radial bands
  const branchBands: { appearAt: number; width: number; paths: string[] }[] = [
    { appearAt: 0.14, width: 3.2, paths: [] },
    { appearAt: 0.26, width: 2.6, paths: [] },
    { appearAt: 0.4, width: 2.2, paths: [] },
    { appearAt: 0.54, width: 1.8, paths: [] },
    { appearAt: 0.68, width: 1.5, paths: [] },
  ];

  for (const ray of rays) {
    const numBranches = 2 + (rand() > 0.55 ? 1 : 0);
    for (let b = 0; b < numBranches; b++) {
      const bandIdx = Math.min(
        branchBands.length - 1,
        Math.floor(((b + rand() * 0.85) / numBranches) * branchBands.length)
      );
      const anchorIdx = Math.min(segments - 2, Math.max(1, 2 + bandIdx * 2 - (rand() > 0.5 ? 1 : 0)));
      const anchor = ray.points[anchorIdx];
      const side = (b % 2 === 0 ? 1 : -1) * (0.28 + rand() * 0.34);
      const bLen = maxR * (0.14 + rand() * 0.14);
      const bSteps = 4;
      const bStep = bLen / bSteps;
      let ba = ray.angle + side;
      const curve = (rand() - 0.5) * 0.18;

      const bPts: Pt[] = [anchor];
      let bx = anchor.x;
      let by = anchor.y;
      for (let k = 1; k <= bSteps; k++) {
        ba += curve;
        bx += Math.cos(ba) * bStep;
        by += Math.sin(ba) * bStep;
        bPts.push({ x: bx, y: by });
      }
      branchBands[bandIdx].paths.push(pointsToSmoothSvgPath(bPts));
    }
  }

  // 3. Generate ~175 curved sticky web strands across 7 concentric organic rings
  const sorted = [...rays].sort((a, b) => a.angle - b.angle);
  const ringSpecs = [
    { idx: 1, appearAt: 0.08, width: 2.6 },
    { idx: 2, appearAt: 0.16, width: 2.3 },
    { idx: 3, appearAt: 0.25, width: 2.1 },
    { idx: 4, appearAt: 0.35, width: 1.9 },
    { idx: 5, appearAt: 0.46, width: 1.75 },
    { idx: 7, appearAt: 0.58, width: 1.6 },
    { idx: 8, appearAt: 0.7, width: 1.45 },
  ];

  const webRings = ringSpecs.map((spec) => {
    const parts: string[] = [];
    for (let i = 0; i < sorted.length; i++) {
      // Dense web (~84% coverage + occasional double-span bridge!)
      if (rand() > 0.84) continue;
      const rA = sorted[i];
      const rB = sorted[(i + 1) % sorted.length];
      const idxB = Math.min(
        segments,
        Math.max(1, spec.idx + (rand() > 0.65 ? 0 : rand() > 0.5 ? 1 : -1))
      );
      const pA = rA.points[Math.min(segments, spec.idx)];
      const pB = rB.points[idxB];

      // Inward concave tension pull like sticky symbiote webbing
      const midX = (pA.x + pB.x) * 0.5;
      const midY = (pA.y + pB.y) * 0.5;
      const pull = 0.14 + rand() * 0.14;
      const cx = midX + (ox - midX) * pull;
      const cy = midY + (oy - midY) * pull;

      parts.push(
        `M ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}`
      );

      // Add occasional diagonal secondary silk strand for extra web richness
      if (rand() > 0.68 && spec.idx < segments - 1) {
        const pC = rB.points[Math.min(segments, spec.idx + 1)];
        const mx2 = (pA.x + pC.x) * 0.5;
        const my2 = (pA.y + pC.y) * 0.5;
        parts.push(
          `M ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} Q ${(mx2 + (ox - mx2) * 0.12).toFixed(1)} ${(my2 + (oy - my2) * 0.12).toFixed(1)} ${pC.x.toFixed(1)} ${pC.y.toFixed(1)}`
        );
      }
    }
    return { appearAt: spec.appearAt, width: spec.width, d: parts.join(" ") };
  });

  // Build inline SVG DOM holding <mask id="wf-venom-mask">
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("id", "wf-venom-svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", String(w));
  svg.setAttribute("height", String(h));
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  Object.assign(svg.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "0px",
    height: "0px",
    overflow: "visible",
    pointerEvents: "none",
  });

  const defs = document.createElementNS(SVG_NS, "defs");
  const mask = document.createElementNS(SVG_NS, "mask");
  mask.setAttribute("id", "wf-venom-mask");
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  mask.setAttribute("maskContentUnits", "userSpaceOnUse");
  mask.setAttribute("x", "0");
  mask.setAttribute("y", "0");
  mask.setAttribute("width", String(w));
  mask.setAttribute("height", String(h));

  // Base black rect (hidden = shows old theme)
  const bgRect = document.createElementNS(SVG_NS, "rect");
  bgRect.setAttribute("x", "0");
  bgRect.setAttribute("y", "0");
  bgRect.setAttribute("width", String(w));
  bgRect.setAttribute("height", String(h));
  bgRect.setAttribute("fill", "black");
  mask.appendChild(bgRect);

  // Web ring paths (white strokes = reveals LIVE new theme inside every web strand!)
  const ringEls = webRings.map((ring) => {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", ring.d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "white");
    p.setAttribute("stroke-width", ring.width.toFixed(2));
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("opacity", "0");
    mask.appendChild(p);
    return { el: p, appearAt: ring.appearAt };
  });

  // Branch band paths
  const branchEls = branchBands.map((band) => {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", band.paths.join(" "));
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "white");
    p.setAttribute("stroke-width", band.width.toFixed(2));
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("opacity", "0");
    mask.appendChild(p);
    return { el: p, appearAt: band.appearAt };
  });

  // 32 primary creeping tendrils animated via stroke-dashoffset
  const rayEls = rays.map((ray) => {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", ray.d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "white");
    p.setAttribute("stroke-width", ray.width.toFixed(2));
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("pathLength", "1");
    p.setAttribute("stroke-dasharray", "1");
    p.setAttribute("stroke-dashoffset", "1");
    mask.appendChild(p);
    return { el: p, delay: ray.delay };
  });

  // Smooth organic fluid wave revealing the full new theme right behind the web
  const waveEl = document.createElementNS(SVG_NS, "path");
  waveEl.setAttribute("fill", "white");
  waveEl.setAttribute("d", `M ${ox} ${oy} Z`);
  mask.appendChild(waveEl);

  defs.appendChild(mask);
  svg.appendChild(defs);

  return { svg, rayEls, branchEls, ringEls, waveEl, rayAngles, raySpikes };
}

export interface VenomTransitionOptions {
  x: number;
  y: number;
  nextTheme: VenomTheme;
  commit: () => void;
  onComplete: () => void;
}

export function runVenomThemeTransition({
  x,
  y,
  commit,
  onComplete,
}: VenomTransitionOptions): () => void {
  const root = document.documentElement;
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const ox = Math.max(0, Math.min(w, x));
  const oy = Math.max(0, Math.min(h, y));
  const maxR = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) + 36;

  // Fallback if browser lacks ViewTransition API
  if (
    typeof document.startViewTransition !== "function" ||
    typeof root.animate !== "function" ||
    !CSS.supports("selector(::view-transition-new(root))")
  ) {
    commit();
    onComplete();
    return () => {};
  }

  // Remove any leftover mask SVG from an interrupted transition
  document.getElementById("wf-venom-svg")?.remove();

  const seed = (Date.now() ^ Math.round(ox * 23 + oy * 41)) >>> 0;
  const { svg, rayEls, branchEls, ringEls, waveEl, rayAngles, raySpikes } =
    buildDenseSymbioteSvg(ox, oy, maxR, w, h, seed);

  document.body.appendChild(svg);
  root.setAttribute("data-theme-transition", "venom");

  let rafId = 0;
  let transition: ViewTransition | undefined;
  let holdAnim: Animation | undefined;
  let finished = false;
  let cancelled = false;

  const cleanup = () => {
    if (finished) return;
    finished = true;
    if (rafId) cancelAnimationFrame(rafId);
    holdAnim?.cancel();
    svg.remove();
    root.removeAttribute("data-theme-transition");
    onComplete();
  };

  const cancel = () => {
    if (finished) return;
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
    commit();
    transition?.skipTransition();
    holdAnim?.cancel();
    cleanup();
  };

  const TOTAL_MS = 780;

  try {
    transition = document.startViewTransition(() => {
      if (!cancelled) commit();
    });

    void transition.finished.then(cleanup, cancel);
    void transition.ready
      .then(() => {
        if (cancelled || finished) return;

        // Keep ViewTransition pseudo-elements alive for the exact duration of our live SVG mask crawl
        holdAnim = root.animate(
          { opacity: [1, 1] },
          {
            duration: TOTAL_MS + 24,
            pseudoElement: "::view-transition-new(root)",
          }
        );

        const startTime = performance.now();

        const tick = (now: number) => {
          if (cancelled || finished) return;
          const t = clamp01((now - startTime) / TOTAL_MS);

          // 1. Dense primary tendrils shoot ahead rapidly (0.00 -> 0.72)
          for (const ray of rayEls) {
            const rt = clamp01((t - ray.delay) / 0.66);
            const dash = 1 - easeOutCubic(rt);
            ray.el.setAttribute("stroke-dashoffset", dash.toFixed(4));
          }

          // 2. Forked sub-vein bands bloom smoothly behind primary tips
          const webFront = easeOutCubic(clamp01(t / 0.78));
          for (const band of branchEls) {
            const alpha = clamp01((webFront - band.appearAt) / 0.16);
            band.el.setAttribute("opacity", alpha.toFixed(3));
          }

          // 3. 7 concentric sticky web rings weave in as the front passes
          for (const ring of ringEls) {
            const alpha = clamp01((webFront - ring.appearAt) / 0.15);
            ring.el.setAttribute("opacity", alpha.toFixed(3));
          }

          // 4. Smooth Bezier-lobed fluid wave sweeps continuously behind the dense web
          const waveRaw = clamp01((t - 0.04) / 0.96);
          const waveP = 0.35 * easeInOutQuad(waveRaw) + 0.65 * easeInQuad(waveRaw);
          const radius = maxR * 1.38 * waveP;
          const lobeStrength = 1.28 * (1 - 0.62 * Math.pow(waveP, 2));

          waveEl.setAttribute(
            "d",
            radius < 1
              ? `M ${ox} ${oy} Z`
              : buildFluidWaveSvgPath(ox, oy, radius, rayAngles, raySpikes, lobeStrength, t * 3.4)
          );

          if (t < 1) {
            rafId = requestAnimationFrame(tick);
          }
        };

        rafId = requestAnimationFrame(tick);
      })
      .catch(cancel);
  } catch {
    cancel();
  }

  return cancel;
}
