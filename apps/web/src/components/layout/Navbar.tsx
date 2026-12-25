"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search } from "lucide-react";
import { initAppCheck } from "@/lib/firebase";
import { ThemeToggle } from "./ThemeProvider";
import { DemoModeBanner, DemoModeSpacer } from "./DemoModeBanner";

const workspaceLinks = [
  { href: "/capture", label: "Capture" },
  { href: "/notes", label: "Notes" },
  { href: "/graph", label: "Graph" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    initAppCheck();
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    const media = matchMedia("(min-width: 960px)");
    const resize = () => {
      if (media.matches) setOpen(false);
    };
    document.addEventListener("keydown", close);
    media.addEventListener("change", resize);
    return () => {
      document.removeEventListener("keydown", close);
      media.removeEventListener("change", resize);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Canonical landing page ("/") renders its own editorial WaltonHud
  if (pathname === "/") return null;

  const headerClass = ["site-header", scrolled ? "scrolled" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <header className={headerClass}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <nav className="site-nav" aria-label="Workspace navigation">
        <Link href="/" className="brand" aria-label="BrainDrop home">
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-mark-letter">B</span>
            <span className="brand-mark-bars">
              <i />
              <i />
              <i />
            </span>
          </span>
          <span className="brand-name">BrainDrop</span>
        </Link>

        <div className="desktop-nav">
          {workspaceLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="nav-actions">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("open-command-palette"))
            }
            className="hidden sm:inline-flex items-center gap-2.5 h-[38px] px-3 border border-[var(--border)] bg-transparent text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            title="Open Command Palette (Cmd+K)"
          >
            <Search size={14} aria-hidden="true" />
            <span>Search</span>
            <kbd className="pl-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle />

          <button
            ref={menuButton}
            type="button"
            className="mobile-menu-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {open && (
          <div className="mobile-nav" id="mobile-navigation">
            {workspaceLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </nav>
      <DemoModeBanner />
    </header>
    <DemoModeSpacer />
    </>
  );
}
