'use client';
import { Button, Callout } from '@fallback/ui';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-12 sm:px-6">
      <Callout tone="danger" role="alert" title="This page hit an unexpected error">
        <p>Nothing was confirmed. No recovery copy was opened. You can try again or ask the publisher for their link.</p>
      </Callout>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
