'use client';
import * as React from 'react';
import { Button, Field, Input } from '@fallback/ui';

/** Lets a visitor paste a full recovery link. Navigation stays on this origin; the payload remains in the URL fragment. */
export function LinkEntry() {
  const [value, setValue] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const hash = value.includes('#') ? value.slice(value.indexOf('#') + 1) : value.trim();
    if (!/^[A-Za-z0-9_-]{20,4096}$/.test(hash)) {
      setError('That does not look like a recovery link. Paste the whole link, including everything after the # sign.');
      return;
    }
    setError(null);
    window.location.assign(`/r#${hash}`);
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <Field id="link" label="Recovery link" hint="Paste the link the publisher gave you." error={error}>
        {(a) => <Input {...a} value={value} onChange={(e) => setValue(e.target.value)} className="mono" spellCheck={false} autoComplete="off" />}
      </Field>
      <Button type="submit" size="lg">
        Check this link
      </Button>
    </form>
  );
}
