import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-20 sm:px-8">
      <p className="font-mono text-sm uppercase tracking-[0.18em] text-dim">Error 404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-on-night sm:text-5xl">That page does not exist</h1>
      <p className="mt-4 max-w-xl text-lg text-on-night-muted">This site only has one job: checking a recovery link. If you have a link, paste it on the first page.</p>
      <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-accent-night px-6 font-semibold text-void no-underline hover:bg-accent-night-hover">
        Open a recovery link
      </Link>
    </div>
  );
}
