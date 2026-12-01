import { ArrowDown, CheckCircle2, Link2, Server, ShieldCheck, User, XCircle } from 'lucide-react';

/**
 * The failure scenario in one picture: the normal route fails, the recovery route does not.
 * Plain HTML (not an image) so every word is real text that can be read, zoomed and translated.
 */
export function FailureDiagram() {
  return (
    <figure aria-labelledby="diagram-caption" className="rounded-2xl border border-line-night bg-night-2 p-5 sm:p-6">
      <figcaption id="diagram-caption" className="mb-5 text-sm font-semibold uppercase tracking-wide text-on-night-muted">
        When your website fails
      </figcaption>

      <ol className="space-y-5">
        <li>
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-on-night-muted">
            <User aria-hidden className="size-4" /> A visitor goes to your website
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-xl border border-line-night bg-night p-4">
            <Server aria-hidden className="size-6 shrink-0 text-on-night-muted" />
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-semibold text-on-night">Your normal website</p>
              <p className="text-sm text-on-night-muted">yourproject.example</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-danger-night/60 px-2.5 py-1 text-sm font-medium text-danger-night">
              <XCircle aria-hidden className="size-4" /> Down, or the wrong files
            </span>
          </div>
        </li>

        <li aria-hidden className="flex justify-center text-on-night-muted">
          <ArrowDown className="size-5" />
        </li>

        <li>
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-on-night-muted">
            <Link2 aria-hidden className="size-4" /> Instead, they open the recovery link you shared in advance
          </p>
          <div className="space-y-3 rounded-xl border border-accent-night/50 bg-night p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck aria-hidden className="mt-0.5 size-6 shrink-0 text-accent-night" />
              <div className="min-w-0">
                <p className="font-semibold text-on-night">Recovery page, on its own address</p>
                <p className="text-sm text-on-night-muted">Reads your approved release from the blockchain and checks every file’s hash in the visitor’s own browser.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-night-2 px-3 py-2.5 text-sm font-medium text-success-night">
              <CheckCircle2 aria-hidden className="size-4 shrink-0" />
              Files match the recorded manifest. The static copy opens.
            </div>
          </div>
        </li>
      </ol>

      <p className="mt-5 text-sm leading-relaxed text-on-night-muted">
        The recovery page does not depend on your website, your hosting account or the Fallback dashboard. It needs no wallet and no account.
      </p>
    </figure>
  );
}
