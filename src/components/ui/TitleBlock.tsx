import { sectionById } from "@/data/portfolio";
import { cn } from "@/lib/math";

interface TitleBlockProps {
  /** Section id from SECTIONS. */
  section: string;
  className?: string;
}

/**
 * Engineering-drawing title block: `SEC // 02 — MECHATRONICS & SYSTEMS`
 * (kept to two cells — the drawing-number / sheet / revision cells were noise).
 */
export function TitleBlock({ section, className }: TitleBlockProps) {
  const meta = sectionById(section);

  return (
    <div className={cn("title-block telemetry text-fog", className)} data-title-block>
      <span className="text-amber">SEC // {meta.code}</span>
      <span className="text-titanium">{meta.title}</span>
    </div>
  );
}
