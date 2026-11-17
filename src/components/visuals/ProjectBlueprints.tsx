import type { ReactNode } from "react";

import type { BlueprintKind } from "@/data/portfolio";
import { gearPath, springPath } from "@/lib/gear2d";
import { cn, r2 } from "@/lib/math";

/**
 * Bespoke engineering-drawing placeholders for the five lab projects.
 * Schematic by design: they illustrate the *principle* of each build using
 * only what the project description states — no invented dimensions or data.
 * A real photo dropped into /public/media/engineering replaces them.
 */

const TITANIUM = "#E4E4E7";
const AMBER = "#F59E0B";
const LABEL = {
  fill: "#A1A1AA",
  stroke: "none",
  fontFamily: "var(--font-mono)",
  fontSize: 8.5,
  letterSpacing: 1.3,
} as const;

function Frame({ children, code }: { children: ReactNode; code: string }) {
  return (
    <>
      <rect width="480" height="300" fill="#0B0B0E" stroke="none" />
      <rect width="480" height="300" fill="url(#gr-grid)" stroke="none" />
      <g stroke={TITANIUM} strokeOpacity="0.3">
        <path d="M22 36V22H36M444 22H458V36M22 264V278H36M444 278H458V264" />
      </g>
      {children}
      <g {...LABEL} fontSize="7">
        <text x="452" y="274" textAnchor="end" fill="#71717A">
          {code} · SCHEMATIC · NOT TO SCALE
        </text>
      </g>
    </>
  );
}

/* PRJ-01 — six-stage benchtop cleaning line inside a lined housing */
function Pipette() {
  const stations = Array.from({ length: 6 }, (_, i) => 88 + i * 61);
  return (
    <>
      {/* housing: outer wall + plastic liner */}
      <rect x="44" y="96" width="392" height="132" rx="6" strokeOpacity="0.9" />
      <rect x="52" y="104" width="376" height="116" rx="3" stroke={AMBER} strokeOpacity="0.75" />
      <path d="M44 96h392v8H52v116h-8z" fill="url(#gr-hatch)" stroke="none" />
      {/* rack of pipette tips entering the line */}
      <rect x="132" y="66" width="34" height="18" rx="2" stroke={AMBER} />
      <path d="M137 84v16l3 9 3-9V84M146 84v16l3 9 3-9V84M155 84v16l3 9 3-9V84" stroke={AMBER} strokeOpacity="0.9" />
      <path d="M176 75H214" stroke={AMBER} markerEnd="url(#gr-arrow-amber)" />
      {/* stations */}
      {stations.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="166" r="23" strokeOpacity="0.85" />
          <circle cx={x} cy="166" r="15" strokeOpacity="0.35" strokeDasharray="2 3" />
          <text x={x} y="169" textAnchor="middle" {...LABEL} fill={i === 1 ? AMBER : "#E4E4E7"}>
            S{i + 1}
          </text>
          {i < 5 && <path d={`M${x + 25} 166H${x + 35}`} markerEnd="url(#gr-arrow)" strokeOpacity="0.7" />}
        </g>
      ))}
      {/* wall call-out */}
      <path d="M436 100H452M428 108H452" stroke={AMBER} strokeWidth="0.75" />
      <path d="M446 96V100M446 108V118" stroke={AMBER} strokeWidth="0.75" />
      <g {...LABEL}>
        <text x="60" y="56">6-STAGE BATCH CYCLE</text>
        <text x="60" y="248">LINED HOUSING — PLASTIC ON 9 mm WOOD</text>
        <text x="448" y="92" textAnchor="end" fill={AMBER}>
          9 mm
        </text>
      </g>
    </>
  );
}

/* PRJ-02 — lumped mass–spring–damper + qualitative ground-reaction trace */
function Jump() {
  return (
    <>
      {/* ground */}
      <path d="M40 246H196" strokeOpacity="0.9" />
      <rect x="40" y="246" width="156" height="10" fill="url(#gr-hatch)" stroke="none" />
      {/* spring + damper in parallel */}
      <path d={springPath(84, 130, 246, 6, 13)} stroke={AMBER} />
      <path d="M152 130V170M140 170H164M138 162V214H166V162M152 214V246" strokeOpacity="0.9" />
      {/* mass */}
      <rect x="62" y="78" width="112" height="52" rx="3" strokeOpacity="0.95" />
      <path d="M118 70V36" stroke={AMBER} markerEnd="url(#gr-arrow-amber)" />
      <path d="M198 130V86" strokeOpacity="0.6" markerEnd="url(#gr-arrow)" />
      {/* plot */}
      <path d="M240 60V236H452" strokeOpacity="0.75" />
      <path d="M240 168H452" strokeOpacity="0.3" strokeDasharray="4 4" />
      <path
        d="M240 168H268C282 168 284 200 296 200S312 92 334 82S352 150 366 236H400C404 236 406 110 412 96S424 168 452 168"
        stroke={AMBER}
        strokeWidth="1.6"
      />
      <path d="M366 236V60" strokeOpacity="0.35" strokeDasharray="2 4" />
      <g {...LABEL}>
        <text x="118" y="108" textAnchor="middle" fill="#E4E4E7">
          m
        </text>
        <text x="64" y="192" textAnchor="end" fill={AMBER}>
          k
        </text>
        <text x="174" y="192">c</text>
        <text x="126" y="44">F(t)</text>
        <text x="204" y="104">x</text>
        <text x="246" y="52">GROUND REACTION</text>
        <text x="448" y="250" textAnchor="end">
          t
        </text>
        <text x="246" y="182">BODY WEIGHT</text>
        <text x="372" y="72" fill={AMBER}>
          TAKEOFF
        </text>
      </g>
    </>
  );
}

/* PRJ-03 — closed-loop block diagram + state machine */
function Hydration() {
  const states = [
    { x: 118, y: 214 },
    { x: 198, y: 190 },
    { x: 282, y: 190 },
    { x: 362, y: 214 },
  ];
  return (
    <>
      {/* forward path */}
      <circle cx="74" cy="92" r="11" strokeOpacity="0.9" />
      <path d="M68 92H80M74 86V98" strokeOpacity="0.7" />
      <path d="M36 92H61" markerEnd="url(#gr-arrow)" strokeOpacity="0.8" />
      <path d="M85 92H112" markerEnd="url(#gr-arrow)" strokeOpacity="0.8" />
      <rect x="114" y="72" width="104" height="40" rx="3" stroke={AMBER} />
      <path d="M218 92H246" markerEnd="url(#gr-arrow)" strokeOpacity="0.8" />
      <rect x="248" y="72" width="78" height="40" rx="3" strokeOpacity="0.9" />
      <path d="M326 92H354" markerEnd="url(#gr-arrow)" strokeOpacity="0.8" />
      <rect x="356" y="72" width="64" height="40" rx="3" strokeOpacity="0.9" />
      <path d="M420 92H452" markerEnd="url(#gr-arrow)" strokeOpacity="0.8" />
      {/* feedback */}
      <path d="M436 92V142H300" strokeOpacity="0.6" markerEnd="url(#gr-arrow)" />
      <rect x="236" y="128" width="62" height="28" rx="3" strokeOpacity="0.9" />
      <path d="M236 142H74V105" strokeOpacity="0.6" markerEnd="url(#gr-arrow)" />
      {/* state machine */}
      {states.map((s, i) => {
        const next = states[i + 1];
        return (
          <g key={s.x}>
            <circle cx={s.x} cy={s.y} r="17" stroke={i === 1 ? AMBER : TITANIUM} strokeOpacity={i === 1 ? 1 : 0.85} />
            {next && (
              <path
                d={`M${s.x + 18} ${s.y - 4}Q${r2((s.x + next.x) / 2)} ${r2(Math.min(s.y, next.y) - 22)} ${next.x - 19} ${next.y - 5}`}
                strokeOpacity="0.7"
                markerEnd="url(#gr-arrow)"
              />
            )}
            <text x={s.x} y={s.y + 3} textAnchor="middle" {...LABEL} fill={i === 1 ? AMBER : "#E4E4E7"}>
              S{i}
            </text>
          </g>
        );
      })}
      <path d="M362 232Q240 286 118 232" strokeOpacity="0.45" strokeDasharray="3 4" markerEnd="url(#gr-arrow)" />
      <g {...LABEL}>
        <text x="166" y="89" textAnchor="middle" fill={AMBER}>
          CONTROLLER
        </text>
        <text x="166" y="102" textAnchor="middle">
          ARDUINO
        </text>
        <text x="287" y="96" textAnchor="middle">
          ACTUATOR
        </text>
        <text x="388" y="96" textAnchor="middle">
          PLANT
        </text>
        <text x="267" y="146" textAnchor="middle">
          SENSOR
        </text>
        <text x="60" y="118" textAnchor="end">
          −
        </text>
        <text x="36" y="56">CLOSED LOOP · STATE MACHINE</text>
      </g>
    </>
  );
}

/* PRJ-04 — elevated reservoir feeding a planter under gravity */
function GreenLift() {
  return (
    <>
      {/* stand + reservoir */}
      <path d="M70 250V118M150 250V118M70 190L150 150M70 150L150 190" strokeOpacity="0.5" />
      <rect x="56" y="52" width="108" height="66" rx="4" strokeOpacity="0.95" />
      <path d="M56 74H164" stroke={AMBER} />
      <path d="M62 84h14M86 84h10M108 92h16M70 100h10M132 100h14" stroke={AMBER} strokeOpacity="0.55" />
      {/* feed line */}
      <path d="M164 104H214V196H316" strokeOpacity="0.9" />
      <path d="M316 196V208" strokeOpacity="0.9" />
      <path d="M316 214v6M310 220v6M322 222v6" stroke={AMBER} strokeLinecap="round" />
      {/* planter */}
      <path d="M270 232H366L354 262H282Z" strokeOpacity="0.95" />
      <path d="M318 232V206C318 190 334 182 348 184C348 198 336 208 318 208M318 216C318 202 304 194 290 196C290 208 302 218 318 218" stroke={AMBER} strokeOpacity="0.9" />
      <path d="M40 262H440" strokeOpacity="0.5" />
      <rect x="40" y="262" width="400" height="8" fill="url(#gr-hatch)" stroke="none" />
      {/* head */}
      <path d="M404 74V196" stroke={AMBER} strokeWidth="0.75" markerStart="url(#gr-arrow-amber)" markerEnd="url(#gr-arrow-amber)" />
      <path d="M170 74H412M324 196H412" stroke={AMBER} strokeWidth="0.75" strokeOpacity="0.5" strokeDasharray="3 4" />
      <path d="M252 88V124" strokeOpacity="0.8" markerEnd="url(#gr-arrow)" />
      <g {...LABEL}>
        <text x="110" y="44" textAnchor="middle">
          RESERVOIR
        </text>
        <text x="412" y="140" fill={AMBER}>
          Δh
        </text>
        <text x="262" y="110">g</text>
        <text x="300" y="44" textAnchor="middle">
          GRAVITY-FED WATERING
        </text>
      </g>
    </>
  );
}

/* PRJ-05 — hovercraft plan view: lift fan, skirt, thrust duct */
function Hovercraft() {
  const blades = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3);
  return (
    <>
      <path d="M30 150H456" stroke={AMBER} strokeOpacity="0.45" strokeDasharray="14 4 2 4" strokeWidth="0.75" />
      {/* skirt + hull */}
      <path d="M150 62H322C378 62 408 102 408 150S378 238 322 238H150C112 238 84 204 84 150S112 62 150 62Z" strokeOpacity="0.4" strokeDasharray="5 4" />
      <path d="M156 78H318C364 78 390 110 390 150S364 222 318 222H156C124 222 102 194 102 150S124 78 156 78Z" strokeOpacity="0.95" />
      {/* lift fan */}
      <circle cx="286" cy="150" r="46" strokeOpacity="0.9" />
      <circle cx="286" cy="150" r="9" stroke={AMBER} />
      {blades.map((a) => (
        <path
          key={a}
          d={`M${r2(286 + 9 * Math.cos(a))} ${r2(150 + 9 * Math.sin(a))}Q${r2(286 + 30 * Math.cos(a + 0.5))} ${r2(150 + 30 * Math.sin(a + 0.5))} ${r2(286 + 43 * Math.cos(a + 0.25))} ${r2(150 + 43 * Math.sin(a + 0.25))}`}
          stroke={AMBER}
          strokeOpacity="0.85"
        />
      ))}
      {/* thrust duct + rudders */}
      <rect x="118" y="112" width="52" height="76" rx="4" strokeOpacity="0.9" />
      <path d="M132 112V188M156 112V188" strokeOpacity="0.4" />
      <path d="M112 128H94M112 150H90M112 172H94" strokeOpacity="0.8" />
      <path d="M84 150H40" stroke={AMBER} markerEnd="url(#gr-arrow-amber)" />
      {/* cushion airflow */}
      <path d="M286 100V44M340 118L384 78M340 182L384 222M286 200V256" strokeOpacity="0.55" markerEnd="url(#gr-arrow)" />
      <path d="M424 150H452" strokeOpacity="0.8" markerEnd="url(#gr-arrow)" />
      <g {...LABEL}>
        <text x="286" y="34" textAnchor="middle">
          AIR CUSHION
        </text>
        <text x="342" y="154">LIFT FAN</text>
        <text x="40" y="138" fill={AMBER}>
          THRUST
        </text>
        <text x="412" y="140">V</text>
        <text x="150" y="258">SKIRT</text>
      </g>
    </>
  );
}

/* Decorative toolchain glyph: meshing gear pair for the lab intro panel */
export function GearPairGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className} fill="none" stroke={TITANIUM} strokeWidth="1" aria-hidden="true">
      <path d={gearPath(42, 40, 26, 16)} strokeOpacity="0.85" />
      <circle cx="42" cy="40" r="6" stroke={AMBER} />
      <path d={gearPath(84.25, 40, 16.25, 10, { phase: Math.PI + Math.PI / 10 })} stroke={AMBER} />
      <circle cx="84.25" cy="40" r="4" strokeOpacity="0.85" />
    </svg>
  );
}

const DRAWINGS: Record<BlueprintKind, () => ReactNode> = {
  pipette: Pipette,
  jump: Jump,
  hydration: Hydration,
  greenlift: GreenLift,
  hovercraft: Hovercraft,
};

export function ProjectBlueprint({
  kind,
  code,
  title,
  className,
}: {
  kind: BlueprintKind;
  code: string;
  title: string;
  className?: string;
}) {
  const Drawing = DRAWINGS[kind];
  return (
    <svg
      viewBox="0 0 480 300"
      className={cn("h-full w-full", className)}
      fill="none"
      stroke={TITANIUM}
      strokeWidth="1"
      strokeLinejoin="round"
      strokeLinecap="round"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Schematic blueprint — ${title}`}
    >
      <Frame code={code}>
        <Drawing />
      </Frame>
    </svg>
  );
}
