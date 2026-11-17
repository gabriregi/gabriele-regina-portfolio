import { gearPath, springPath } from "@/lib/gear2d";
import { cn, r2 } from "@/lib/math";
import { PLANET_COUNT, Z_PLANET, Z_RING, Z_SUN } from "@/three/mech/spec";

/**
 * Static SVG blueprint of the hero mechanism. Rendered on the server so the
 * hero has a visual from the very first paint; it stays as the permanent
 * fallback when WebGL is unavailable and cross-fades out once the 3D
 * assembly has drawn its first frame.
 */
export function HeroFallback({ className }: { className?: string }) {
  const m = 5; // drawing module (px)
  const cx = 300;
  const cy = 430;
  const rSun = (m * Z_SUN) / 2;
  const rPlanet = (m * Z_PLANET) / 2;
  const rRing = (m * Z_RING) / 2;
  const centreDistance = rSun + rPlanet;

  const planets = Array.from({ length: PLANET_COUNT }, (_, i) => {
    const theta = (i * Math.PI * 2) / PLANET_COUNT - Math.PI / 2;
    return {
      x: r2(cx + centreDistance * Math.cos(theta)),
      y: r2(cy + centreDistance * Math.sin(theta)),
      phase: theta + Math.PI + (theta * Z_SUN) / Z_PLANET - Math.PI / Z_PLANET,
    };
  });

  return (
    <svg
      viewBox="0 0 600 640"
      className={cn("h-full w-full", className)}
      fill="none"
      stroke="#E4E4E7"
      strokeWidth="1"
      strokeLinejoin="round"
      role="img"
      aria-label="Blueprint of a planetary gear stage carrying a spring-mass-damper"
      preserveAspectRatio="xMidYMid meet"
    >
      {/* centre lines */}
      <g stroke="#F59E0B" strokeOpacity="0.5" strokeDasharray="14 4 2 4" strokeWidth="0.75">
        <line x1={cx} y1="24" x2={cx} y2="616" />
        <line x1="120" y1={cy} x2="480" y2={cy} />
      </g>

      {/* planetary stage — face view */}
      <g strokeOpacity="0.8">
        <circle cx={cx} cy={cy} r={rRing + 22} />
        <path d={gearPath(cx, cy, rRing, Z_RING, { internal: true })} />
        <path d={gearPath(cx, cy, rSun, Z_SUN)} stroke="#F59E0B" />
        <circle cx={cx} cy={cy} r="9" stroke="#F59E0B" />
        {planets.map((p) => (
          <g key={`${p.x}-${p.y}`}>
            <path d={gearPath(p.x, p.y, rPlanet, Z_PLANET, { phase: p.phase })} />
            <circle cx={p.x} cy={p.y} r="11" />
          </g>
        ))}
        <circle cx={cx} cy={cy} r={centreDistance} strokeOpacity="0.3" strokeDasharray="3 5" />
      </g>

      {/* spring–mass–damper — schematic elevation */}
      <g strokeOpacity="0.85">
        <rect x="236" y="40" width="128" height="52" rx="3" />
        <line x1="222" y1="214" x2="378" y2="214" />
        <path d={springPath(268, 92, 214, 6, 15)} stroke="#F59E0B" />
        {/* damper */}
        <path d="M332 92V136M318 136H346M316 128V176H348V128M332 176V214" />
      </g>

      {/* dimensions + labels */}
      <g stroke="#F59E0B" strokeOpacity="0.7" strokeWidth="0.75">
        <path d={`M${cx - rRing - 22} 596H${cx + rRing + 22}M${cx - rRing - 22} 588V604M${cx + rRing + 22} 588V604`} />
        <path d="M410 40V214M402 40H418M402 214H418" />
      </g>
      <g fill="#A1A1AA" stroke="none" fontFamily="var(--font-mono)" fontSize="9" letterSpacing="1.2">
        <text x="300" y="71" textAnchor="middle" fill="#E4E4E7">
          m
        </text>
        <text x="236" y="158" textAnchor="end" fill="#F59E0B">
          k
        </text>
        <text x="358" y="158">c</text>
        <text x="424" y="131">x(t)</text>
        <text x="300" y="612" textAnchor="middle">
          Z {Z_SUN} / {Z_PLANET} / {Z_RING}
        </text>
      </g>
    </svg>
  );
}
