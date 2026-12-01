import Link from 'next/link';
import { Button, Logo } from '@fallback/ui';

export default function NotFound() {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center text-ink no-underline" aria-label="Fallback home">
            <Logo className="text-lg" />
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-xl space-y-4 px-4 py-20 outline-none">
        <p className="text-sm font-medium text-muted">Error 404</p>
        <h1 className="text-3xl font-semibold sm:text-4xl">That page does not exist</h1>
        <p className="text-lg text-muted">The address may be mistyped, or the page has moved.</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button asChild>
            <Link href="/">Go to the product page</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/app">Operator dashboard</Link>
          </Button>
        </div>
      </main>
    </>
  );
}
