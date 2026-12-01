'use client';
import * as React from 'react';
import { AlertCircle, FileArchive, FolderUp, Upload } from 'lucide-react';
import { cn } from './cn.ts';
import { Button } from './button.tsx';

const control =
  'min-h-11 w-full rounded-md border border-control bg-surface px-3 text-base text-ink placeholder:text-muted aria-[invalid=true]:border-danger-line aria-[invalid=true]:bg-danger-bg disabled:bg-raised';

export interface FieldProps {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  required?: boolean;
  children: (a: { id: string; 'aria-describedby': string | undefined; 'aria-invalid': boolean | undefined; required: boolean | undefined }) => React.ReactNode;
}
/** Persistent visible label, programmatically associated hint and error. Placeholder is never the label. */
export function Field({ id, label, hint, error, required, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {required ? (
          <span className="ml-1 text-muted" aria-hidden>
            (required)
          </span>
        ) : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required: required || undefined })}
      {error ? (
        <p id={errId} className="flex items-start gap-1.5 text-sm font-medium text-danger">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(control, className)} {...p} />;
});
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(control, 'min-h-24 py-2', className)} {...p} />;
});

export interface PickedFile {
  path: string;
  file: File;
}

/** Drag-and-drop zone with a real, labelled file picker (keyboard operable) and a folder picker. */
export function FileDropzone({
  onPick,
  disabled,
  accept = '.zip,application/zip',
  busy,
}: {
  onPick: (files: PickedFile[], kind: 'zip' | 'folder') => void;
  disabled?: boolean;
  accept?: string;
  busy?: boolean;
}) {
  const [drag, setDrag] = React.useState(false);
  const zipRef = React.useRef<HTMLInputElement>(null);
  const dirRef = React.useRef<HTMLInputElement>(null);
  const zipId = React.useId();
  const dirId = React.useId();

  function fromInput(list: FileList | null, kind: 'zip' | 'folder') {
    if (!list || list.length === 0) return;
    const files = Array.from(list).map((f) => ({ path: kind === 'folder' ? (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name : f.name, file: f }));
    onPick(files, kind);
  }
  async function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDrag(false);
    if (disabled) return;
    const items = Array.from(e.dataTransfer.items ?? []);
    const entries = items.map((i) => (i as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[];
    if (entries.some((en) => en.isDirectory)) {
      const out: PickedFile[] = [];
      const walk = async (en: FileSystemEntry, prefix: string): Promise<void> => {
        if (en.isFile) {
          const f = await new Promise<File>((res, rej) => (en as FileSystemFileEntry).file(res, rej));
          out.push({ path: prefix + en.name, file: f });
        } else {
          const r = (en as FileSystemDirectoryEntry).createReader();
          for (;;) {
            const batch = await new Promise<FileSystemEntry[]>((res, rej) => r.readEntries(res, rej));
            if (!batch.length) break;
            for (const c of batch) await walk(c, prefix + en.name + '/');
          }
        }
      };
      for (const en of entries) await walk(en, '');
      onPick(out, 'folder');
    } else if (e.dataTransfer.files.length) {
      fromInput(e.dataTransfer.files, 'zip');
    }
  }
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={cn('rounded-lg border-2 border-dashed p-6 text-center transition-colors', drag ? 'border-primary bg-raised' : 'border-control bg-surface', disabled && 'opacity-60')}
      data-testid="dropzone"
    >
      <Upload aria-hidden className="mx-auto size-8 text-muted" />
      <p className="mt-3 text-base font-medium">Drop a static build here</p>
      <p className="mt-1 text-sm text-muted">
        A .zip archive or a folder such as <span className="mono">dist/</span>. Nothing is uploaded to the chain yet.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <input
          ref={zipRef}
          id={zipId}
          aria-label="Choose a .zip archive of the static build"
          type="file"
          accept={accept}
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            fromInput(e.target.files, 'zip');
            e.target.value = '';
          }}
          data-testid="zip-input"
        />
        <input
          ref={dirRef}
          id={dirId}
          aria-label="Choose a folder containing the static build"
          type="file"
          className="sr-only"
          disabled={disabled}
          multiple
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
          onChange={(e) => {
            fromInput(e.target.files, 'folder');
            e.target.value = '';
          }}
          data-testid="folder-input"
        />
        <Button variant="secondary" disabled={disabled} loading={busy} onClick={() => zipRef.current?.click()}>
          <FileArchive aria-hidden className="size-4" />
          Choose .zip file
        </Button>
        <Button variant="secondary" disabled={disabled || busy} onClick={() => dirRef.current?.click()}>
          <FolderUp aria-hidden className="size-4" />
          Choose folder
        </Button>
      </div>
    </div>
  );
}
