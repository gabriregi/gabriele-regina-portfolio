import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col justify-center px-5 md:px-8">
      <p className="label">Error 404</p>
      <h1 className="mt-6 text-[clamp(4rem,16vw,11rem)] font-semibold leading-[0.85] tracking-[-0.06em]">404</h1>
      <p className="mt-6 text-lg text-muted">This page does not exist.</p>
      <Link
        href="/"
        className="mt-10 inline-flex h-12 w-fit items-center rounded-full bg-fg px-6 text-sm font-medium text-bg transition-opacity hover:opacity-85"
      >
        Back to the homepage
      </Link>
    </main>
  );
}
