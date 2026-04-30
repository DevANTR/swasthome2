import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="text-center">
        <div className="mb-3 text-xs uppercase tracking-[0.3em] text-ink-faint">
          A system that remembers.
        </div>
        <h1 className="mb-12 text-5xl font-medium tracking-tight md:text-6xl">
          Swasthomeo
        </h1>
        <Link
          href="/login"
          className="inline-flex h-11 items-center justify-center rounded bg-accent px-8 text-sm font-medium text-canvas transition-colors hover:bg-accent/90"
        >
          Login
        </Link>
      </div>
    </main>
  );
}
