"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight, Download } from "lucide-react";

type Variant = "ink" | "lime" | "light" | "outline-light";
type IconKind = "arrow" | "download" | "down";

interface BaseProps {
  label: string;
  variant?: Variant;
  icon?: IconKind;
  size?: "sm" | "md";
  className?: string;
}

function SlotLabel({ text }: { text: string }) {
  const chars = Array.from(text);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="wf-slot-text" aria-hidden="true">
        {chars.map((ch, idx) => (
          <span
            key={idx}
            className="wf-slot-char"
            style={{ ["--ci" as string]: idx }}
          >
            <span>{ch === " " ? "\u00A0" : ch}</span>
            <span>{ch === " " ? "\u00A0" : ch}</span>
          </span>
        ))}
      </span>
    </>
  );
}

function CircleBadge({ icon = "arrow", size = "md" }: { icon?: IconKind; size?: "sm" | "md" }) {
  const px = size === "sm" ? 13 : 15;
  return (
    <span className="wf-conjoined-circle" aria-hidden="true">
      {icon === "download" ? (
        <Download size={px} />
      ) : icon === "down" ? (
        <ArrowDown size={px} />
      ) : (
        <ArrowUpRight size={px} />
      )}
    </span>
  );
}

/**
 * Global SVG gooey metaball filter definition — render once per page.
 * Keeps liquid background shapes fluid while foreground typography & icons stay razor-sharp.
 */
export function LiquidGooFilterDef() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position: "fixed", width: 0, height: 0, pointerEvents: "none" }}
    >
      <defs>
        <filter
          id="wf-liquid-goo"
          x="-25%"
          y="-45%"
          width="150%"
          height="190%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 21 -9"
            result="goo"
          />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Walton-inspired conjoined [ STADIUM PILL ](↗) Link with SVG metaball liquid
 * separation, elastic surface-tension wobble, and slot-flap hover ripple.
 */
export function ConjoinedLink({
  href,
  label,
  variant = "ink",
  icon = "arrow",
  size = "md",
  download,
  onClick,
  className = "",
}: BaseProps & {
  href: string;
  download?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const isLiquid = variant !== "outline-light";
  const cls = `wf-conjoined is-${variant} is-${size} ${isLiquid ? "is-liquid" : ""} ${className}`.trim();

  const inner = (
    <>
      {isLiquid && (
        <span className="wf-conjoined-goo" aria-hidden="true">
          <span className="wf-goo-pill" />
          <span className="wf-goo-drop" />
          <span className="wf-goo-circle-wrap">
            <span className="wf-goo-circle" />
          </span>
        </span>
      )}
      <span className="wf-conjoined-pill">
        <SlotLabel text={label} />
      </span>
      <CircleBadge icon={icon} size={size} />
    </>
  );

  if (download || href.startsWith("#")) {
    return (
      <a href={href} download={download} onClick={onClick} className={cls}>
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} onClick={onClick} className={cls}>
      {inner}
    </Link>
  );
}
