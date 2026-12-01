import Link from 'next/link';

export interface TocItem {
  id: string;
  label: string;
}

/** Shared layout for the long-form public pages, in the site's dark style: a large title, an "on this page" rail, readable prose. */
export function ProsePage({ title, intro, toc, children }: { title: string; intro: string; toc?: TocItem[]; children: React.ReactNode }) {
  return (
    <div className="on-night bg-void text-on-night">
      <div className="relative isolate border-b border-hair">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-hair)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-hair)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_60%_80%_at_20%_0%,#000_20%,transparent_70%)]"
        />
        <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <p className="font-mono text-[0.875rem] uppercase tracking-[0.2em] text-accent-night" data-reveal>
            Fallback
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl font-semibold leading-[1] tracking-[-0.04em] sm:text-7xl" data-split="now">
            {title}
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-relaxed text-on-night-muted sm:text-xl sm:leading-relaxed" data-reveal>
            {intro}
          </p>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[15rem_1fr] lg:py-24">
        {toc ? (
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="font-mono text-[0.875rem] font-medium uppercase tracking-[0.18em] text-dim">On this page</h2>
            <ul className="mt-4 space-y-1 border-l border-hair">
              {toc.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`#${t.id}`}
                    className="-ml-px inline-flex min-h-9 items-center border-l-2 border-transparent pl-4 text-[0.95rem] text-on-night-muted no-underline hover:border-accent-night hover:text-on-night"
                  >
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <div />
        )}
        <div className="max-w-3xl space-y-16 text-[1.0625rem] leading-relaxed text-on-night-muted [&_a]:text-accent-night [&_code]:rounded [&_code]:bg-void-3 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-on-night [&_h2]:scroll-mt-28 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-on-night [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-on-night [&_li]:mt-2 [&_li::marker]:text-dim [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p+p]:mt-4 [&_section>h2+*]:mt-5 [&_strong]:font-semibold [&_strong]:text-on-night [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
          {children}
        </div>
      </div>
    </div>
  );
}
