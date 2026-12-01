import { notFound } from 'next/navigation';
import { getRelease, ServiceError } from '@/lib/service';

/** Existence check happens in the layout, before the page's Suspense boundary starts streaming, so a missing release returns a real HTTP 404. */
export const dynamic = 'force-dynamic';

export default async function ReleaseLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    getRelease(id);
  } catch (e) {
    if (e instanceof ServiceError && e.status === 404) notFound();
    throw e;
  }
  return children;
}
