import Link from 'next/link';
import { Button } from '@fallback/ui';

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-12 sm:px-6">
      <p className="text-sm font-medium text-muted">Error 404</p>
      <h1 className="text-2xl font-semibold sm:text-3xl">That page does not exist</h1>
      <p className="text-base text-muted">This site only has one job: checking a recovery link. If you have a link, paste it on the first page.</p>
      <Button asChild>
        <Link href="/">Open a recovery link</Link>
      </Button>
    </div>
  );
}
