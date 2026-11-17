import type { TravelRoute, TravelStop } from "@/data/portfolio";
import { r2 } from "@/lib/math";

/**
 * 2D route diagram (equirectangular) shown when WebGL is unavailable — the
 * same stops and arcs as the globe, drawn as a static SVG blueprint.
 */
const BOUNDS = { lon: [-13, 22], lat: [33, 57] } as const;
const W = 700;
const H = 620;

const project = (lat: number, lon: number): [number, number] => [
  r2(((lon - BOUNDS.lon[0]) / (BOUNDS.lon[1] - BOUNDS.lon[0])) * W),
  r2(H - ((lat - BOUNDS.lat[0]) / (BOUNDS.lat[1] - BOUNDS.lat[0])) * H),
];

export function RouteFallback({
  stops,
  routes,
  selectedId,
}: {
  stops: ReadonlyArray<TravelStop>;
  routes: ReadonlyArray<TravelRoute>;
  selectedId: string | null;
}) {
  const byId = new Map(stops.map((stop) => [stop.id, stop]));
  const meridians = [-10, -5, 0, 5, 10, 15, 20];
  const parallels = [35, 40, 45, 50, 55];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-full w-full"
      fill="none"
      role="img"
      aria-label="Route map connecting Puglia, Cherasco and Eindhoven with stops across Europe"
    >
      <g stroke="#E4E4E7" strokeOpacity="0.1">
        {meridians.map((lon) => {
          const [x] = project(BOUNDS.lat[0], lon);
          return <path key={lon} d={`M${x} 0V${H}`} />;
        })}
        {parallels.map((lat) => {
          const [, y] = project(lat, BOUNDS.lon[0]);
          return <path key={lat} d={`M0 ${y}H${W}`} />;
        })}
      </g>
      {routes.map((route) => {
        const from = byId.get(route.from);
        const to = byId.get(route.to);
        if (!from || !to) return null;
        const [x0, y0] = project(from.lat, from.lon);
        const [x1, y1] = project(to.lat, to.lon);
        const lift = Math.hypot(x1 - x0, y1 - y0) * 0.22;
        const trajectory = route.kind === "trajectory";
        return (
          <path
            key={`${route.from}-${route.to}`}
            d={`M${x0} ${y0}Q${r2((x0 + x1) / 2)} ${r2((y0 + y1) / 2 - lift)} ${x1} ${y1}`}
            stroke={trajectory ? "#F59E0B" : "#EBD2A4"}
            strokeOpacity={trajectory ? 1 : 0.55}
            strokeWidth={trajectory ? 2.2 : 1.2}
            strokeDasharray={trajectory ? undefined : "5 5"}
          />
        );
      })}
      {stops.map((stop) => {
        const [x, y] = project(stop.lat, stop.lon);
        const core = stop.role !== "STOP";
        const active = stop.id === selectedId;
        return (
          <g key={stop.id}>
            {(core || active) && <circle cx={x} cy={y} r={active ? 13 : 9} stroke="#F59E0B" strokeOpacity="0.6" />}
            <circle cx={x} cy={y} r={core ? 4.5 : 3} fill={core || active ? "#F59E0B" : "#E4E4E7"} />
            {(core || active) && (
              <text
                x={x + 14}
                y={y + 3}
                fill="#E4E4E7"
                fontFamily="var(--font-mono)"
                fontSize="10"
                letterSpacing="1.4"
              >
                {stop.name.toUpperCase()}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
