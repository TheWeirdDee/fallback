import Link from 'next/link';
import { Button } from '@fallback/ui';

/** Inside the operator area: keeps the dashboard chrome (header, banner) around the message. */
export default function AppNotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-12">
      <p className="text-sm font-medium text-muted">Error 404</p>
      <h1 className="text-2xl font-semibold sm:text-3xl">That page does not exist</h1>
      <p className="text-base text-muted">The address may be mistyped, or the release was never created in this instance.</p>
      <Button asChild>
        <Link href="/app">Back to releases</Link>
      </Button>
    </div>
  );
}
