import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

interface SectionProps {
  id: string;
  index: string;
  title: string;
  intro?: string | null;
  /** Optional element aligned right of the title (e.g. a link). */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Swiss grid section: a narrow label column (index) and a wide content column,
 * separated from the previous section by a single 1px rule.
 */
export function Section({ id, index, title, intro, aside, children, className }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("border-t border-line", className)}>
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-5 py-20 md:grid-cols-12 md:px-8 md:py-28">
        <div className="md:col-span-3">
          <p className="label">{index}</p>
        </div>
        <div className="md:col-span-9">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id={`${id}-title`} className="text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              {title}
            </h2>
            {aside}
          </div>
          {intro ? <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">{intro}</p> : null}
          <div className="mt-12">{children}</div>
        </div>
      </div>
    </section>
  );
}
