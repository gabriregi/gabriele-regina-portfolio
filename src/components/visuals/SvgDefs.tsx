/**
 * Shared SVG definitions (arrowheads, hatches) referenced by every procedural
 * blueprint on the page via `url(#gr-…)`. Rendered once in the root layout.
 * Kept in the layout flow at 0×0 instead of `display:none`, which would make
 * the referenced paint servers unusable in some browsers.
 */
export function SvgDefs() {
  return (
    <svg
      width="0"
      height="0"
      className="pointer-events-none absolute overflow-hidden"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <marker id="gr-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1.6 9 5 0 8.4z" fill="#E4E4E7" />
        </marker>
        <marker id="gr-arrow-amber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1.6 9 5 0 8.4z" fill="#F59E0B" />
        </marker>
        <marker id="gr-tick-amber" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto">
          <path d="M5 0V10" stroke="#F59E0B" strokeWidth="1.4" />
        </marker>
        <pattern id="gr-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#E4E4E7" strokeOpacity="0.28" strokeWidth="1" />
        </pattern>
        <pattern id="gr-hatch-amber" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#F59E0B" strokeOpacity="0.5" strokeWidth="1" />
        </pattern>
        <pattern id="gr-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#E4E4E7" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
        <radialGradient id="gr-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}
