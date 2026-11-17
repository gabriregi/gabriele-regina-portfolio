import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-obsidian px-6 text-center text-titanium">
      <p className="telemetry text-amber">ERR // 404 — COORDINATES OUT OF RANGE</p>
      <h1 className="font-display text-[clamp(4rem,18vw,13rem)] font-extrabold leading-[0.8] tracking-[-0.05em]">
        4<span className="text-outline-amber">0</span>4
      </h1>
      <p className="max-w-[40ch] text-fog">This sheet is not part of the drawing set.</p>
      <Link
        href="/"
        className="telemetry inline-flex h-12 items-center rounded-full bg-amber px-7 font-semibold text-obsidian"
      >
        RETURN TO BASE
      </Link>
    </main>
  );
}
