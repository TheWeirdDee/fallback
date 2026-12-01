import Link from 'next/link';

export interface TocItem {
  id: string;
  label: string;
}

/** Shared layout for the long-form public pages: a clear title, an "on this page" list, and readable 18px prose. */
export function ProsePage({ title, intro, toc, children }: { title: string; intro: string; toc?: TocItem[]; children: React.ReactNode }) {
  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Fallback</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl sm:leading-relaxed">{intro}</p>
        </div>
      </div>
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[14rem_1fr] lg:py-20">
        {toc ? (
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">On this page</h2>
            <ul className="mt-3 space-y-1 border-l border-line">
              {toc.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`#${t.id}`}
                    className="-ml-px inline-flex min-h-9 items-center border-l-2 border-transparent pl-4 text-[0.9375rem] text-muted no-underline hover:border-primary hover:text-ink"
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
        <div className="max-w-3xl space-y-14 text-[1.0625rem] leading-relaxed text-ink [&_h2]:scroll-mt-24 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_li]:mt-2 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p+p]:mt-4 [&_section>h2+*]:mt-4 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
          {children}
        </div>
      </div>
    </>
  );
}
