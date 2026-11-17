import { SECTIONS, SITE, sectionById } from "@/data/portfolio";
import { cn } from "@/lib/math";

interface TitleBlockProps {
  /** Section id from SECTIONS. */
  section: string;
  className?: string;
  /** Hide the secondary drawing cells (compact contexts). */
  compact?: boolean;
}

/**
 * Engineering-drawing title block: `SEC // 02 — MECHATRONICS & SYSTEMS`
 * followed by drawing number, sheet index and revision cells.
 */
export function TitleBlock({ section, className, compact = false }: TitleBlockProps) {
  const meta = sectionById(section);
  const total = String(SECTIONS.length).padStart(2, "0");

  return (
    <div className={cn("title-block telemetry text-fog", className)} data-title-block>
      <span className="text-amber">SEC // {meta.code}</span>
      <span className="text-titanium">{meta.title}</span>
      {!compact && (
        <>
          <span className="hidden sm:block">DWG GR-{meta.code}</span>
          <span className="hidden md:block">
            SHEET {meta.code} / {total}
          </span>
          <span className="hidden lg:block">{SITE.revision}</span>
        </>
      )}
    </div>
  );
}
