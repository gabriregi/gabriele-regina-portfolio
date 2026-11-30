"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/**
 * Both icons are always rendered and swapped with the `dark:` variant, so the
 * server markup never depends on the theme — no hydration mismatch, no flash.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle light and dark theme"
      title="Toggle theme"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-fg transition-colors hover:border-fg"
    >
      <Sun size={15} strokeWidth={1.75} aria-hidden="true" className="dark:hidden" />
      <Moon size={15} strokeWidth={1.75} aria-hidden="true" className="hidden dark:block" />
    </button>
  );
}
