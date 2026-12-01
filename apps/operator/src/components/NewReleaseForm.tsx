'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, X } from 'lucide-react';
import { validateAppVersion, validateSourceCommit } from '@fallback/core';
import { Button, Callout, Field, FileDropzone, Input, LiveRegion, type PickedFile } from '@fallback/ui';

type Picked = { kind: 'zip' | 'folder'; files: PickedFile[] };
const fmt = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);

export function NewReleaseForm({ defaultPublisher }: { defaultPublisher: string }) {
  const router = useRouter();
  const [publisher, setPublisher] = React.useState(defaultPublisher);
  const [version, setVersion] = React.useState('');
  const [commit, setCommit] = React.useState('');
  const [picked, setPicked] = React.useState<Picked | null>(null);
  const [touched, setTouched] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const xhr = React.useRef<XMLHttpRequest | null>(null);

  const errors = {
    publisher: publisher.trim().length < 1 ? 'Enter the name visitors will see as the publisher.' : publisher.trim().length > 80 ? 'Use 80 characters or fewer.' : null,
    version: version.trim() === '' ? 'Enter a version for this release, for example 1.0.0.' : validateAppVersion(version.trim()),
    commit: commit.trim() === '' ? null : validateSourceCommit(commit.trim()),
    build: picked ? null : 'Choose a .zip archive or a folder.',
  };
  const invalid = Object.values(errors).some(Boolean);
  const uploading = progress !== null;
  const total = picked?.files.reduce((s, f) => s + f.file.size, 0) ?? 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (invalid || !picked) return;
    const fd = new FormData();
    fd.set('publisher', publisher.trim());
    fd.set('version', version.trim());
    if (commit.trim()) fd.set('sourceCommit', commit.trim());
    if (picked.kind === 'zip') fd.set('archive', picked.files[0]!.file, picked.files[0]!.file.name);
    else
      for (const f of picked.files) {
        fd.append('file', f.file, f.file.name);
        fd.append('path', f.path);
      }
    const req = new XMLHttpRequest();
    xhr.current = req;
    req.open('POST', '/api/uploads');
    req.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    req.onload = () => {
      xhr.current = null;
      setProgress(null);
      try {
        const body = JSON.parse(req.responseText) as { id?: string; error?: { message: string } };
        if (req.status === 201 && body.id) {
          router.push(`/app/releases/${body.id}`);
          return;
        }
        setError(body.error?.message ?? 'The build could not be checked.');
      } catch {
        setError('The server sent an unexpected response. Nothing was published.');
      }
    };
    req.onerror = () => {
      xhr.current = null;
      setProgress(null);
      setError('The upload failed: the network connection was lost. Nothing was stored. Try again.');
    };
    req.onabort = () => {
      xhr.current = null;
      setProgress(null);
    };
    setProgress(0);
    req.send(fd);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-8" aria-describedby={error ? 'form-error' : undefined}>
      <fieldset className="space-y-3" disabled={uploading}>
        <legend className="text-lg font-semibold">1. Select the build</legend>
        <FileDropzone
          onPick={(files, kind) => {
            setPicked({ kind, files });
            setError(null);
          }}
          disabled={uploading}
        />
        {picked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm" data-testid="picked-summary">
            <p className="flex items-center gap-2">
              <Check aria-hidden className="size-4 text-success" />
              <span>
                <strong className="font-semibold">{picked.kind === 'zip' ? picked.files[0]!.file.name : `${picked.files.length} files from a folder`}</strong> ·{' '}
                <span className="tnum">{fmt(total)}</span>
              </span>
            </p>
            <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>
              <X aria-hidden className="size-4" />
              Remove<span className="sr-only"> selected build</span>
            </Button>
          </div>
        ) : touched && errors.build ? (
          <p className="text-sm font-medium text-danger" role="alert">
            {errors.build}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="grid gap-5 sm:grid-cols-2" disabled={uploading}>
        <legend className="mb-3 text-lg font-semibold">2. Describe the release</legend>
        <Field id="publisher" label="Publisher name" hint="Shown to visitors on the recovery page." error={touched ? errors.publisher : null} required>
          {(a) => <Input {...a} value={publisher} onChange={(e) => setPublisher(e.target.value)} autoComplete="organization" />}
        </Field>
        <Field id="version" label="Release version" hint="Recorded in the manifest and approval, for example 1.0.0." error={touched ? errors.version : null} required>
          {(a) => <Input {...a} value={version} onChange={(e) => setVersion(e.target.value)} className="mono" spellCheck={false} />}
        </Field>
        <div className="sm:col-span-2">
          <Field
            id="commit"
            label="Source commit (optional)"
            hint="A 7–64 character hex commit id. Recorded as operator-supplied metadata; it is not checked against any repository."
            error={touched ? errors.commit : null}
          >
            {(a) => <Input {...a} value={commit} onChange={(e) => setCommit(e.target.value.toLowerCase())} className="mono" spellCheck={false} />}
          </Field>
        </div>
      </fieldset>

      <div className="space-y-3">
        {error ? (
          <div id="form-error">
            <Callout tone="danger" role="alert" title="The build was not accepted">
              {error}
            </Callout>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" loading={uploading}>
            {uploading ? `Checking… ${progress}%` : 'Check build'}
          </Button>
          {uploading ? (
            <Button variant="secondary" size="lg" onClick={() => xhr.current?.abort()}>
              Cancel upload
            </Button>
          ) : null}
        </div>
        <LiveRegion className="text-sm text-muted">{uploading ? `Uploading ${progress}%` : ''}</LiveRegion>
        {uploading ? (
          <div
            className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-raised"
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress ?? 0}
          >
            <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        ) : null}
        <p className="max-w-prose text-sm text-muted">Checking validates paths, sizes and file types and builds the manifest. It does not publish anything or spend any funds.</p>
      </div>
    </form>
  );
}
