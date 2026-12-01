'use client';
import * as React from 'react';
import { Button, Callout } from '@fallback/ui';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error('[ui] unexpected error', error.digest ?? '');
  }, [error]);
  return (
    <main id="main" className="mx-auto max-w-xl space-y-4 px-4 py-16">
      <Callout tone="danger" role="alert" title="Something went wrong">
        <p>
          The page could not be shown. Nothing on chain was changed by this error.{' '}
          {error.digest ? (
            <>
              Reference <span className="mono">{error.digest}</span>.
            </>
          ) : null}
        </p>
      </Callout>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="secondary" asChild>
          <a href="/">Go to the product page</a>
        </Button>
      </div>
    </main>
  );
}
