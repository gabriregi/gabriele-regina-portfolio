import type { SVGProps } from "react";

/**
 * Brand glyphs (lucide-react no longer ships brand icons).
 * Stroke style matches lucide: 24×24 grid, 2px round strokes.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 18, children, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function LinkedinIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </Base>
  );
}

export function GithubIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </Base>
  );
}

export function InstagramIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </Base>
  );
}

/** "GR" monogram inside a gear-toothed ring — the site mark. */
export function Monogram({ size = 34, ...props }: IconProps) {
  const teeth = 12;
  const marks = Array.from({ length: teeth }, (_, i) => (i * 360) / teeth);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="24" r="19.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      {marks.map((deg) => (
        <rect
          key={deg}
          x="23"
          y="1.5"
          width="2"
          height="4"
          fill="#F59E0B"
          transform={`rotate(${deg} 24 24)`}
        />
      ))}
      <path
        d="M22 18.5c-1.1-1.2-2.6-1.9-4.4-1.9-3.6 0-6.1 2.9-6.1 7.4s2.5 7.4 6.1 7.4c3.2 0 5.3-2.1 5.5-5.6h-5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="square"
      />
      <path
        d="M27.5 31V17h4.6c2.7 0 4.4 1.6 4.4 4.1 0 2.6-1.7 4.2-4.4 4.2h-4.6M32.2 25.3 36.8 31"
        stroke="#F59E0B"
        strokeWidth="2.4"
        strokeLinecap="square"
      />
    </svg>
  );
}
