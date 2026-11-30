"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/**
 * HUD-style theme switch. Both glyphs are always rendered and swapped with the
 * `dark:` variant, so server markup never depends on the theme (no flash,
 * no hydration mismatch).
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}
      aria-label="Switch between dark and light theme"
      title="Toggle theme"
      data-magnetic
      data-cursor="THEME"
      className="telemetry inline-flex h-9 items-center gap-2 rounded-full border border-titanium/15 bg-titanium/[0.04] px-3 text-titanium transition-colors duration-300 hover:border-amber/70 hover:text-amber"
    >
      <Moon size={13} strokeWidth={2} aria-hidden="true" className="hidden dark:block" />
      <Sun size={13} strokeWidth={2} aria-hidden="true" className="dark:hidden" />
      <span className="hidden sm:inline">
        <span className="hidden dark:inline">DARK</span>
        <span className="dark:hidden">LIGHT</span>
      </span>
    </button>
  );
}
