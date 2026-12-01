import { RecoveryClient } from '@/components/RecoveryClient';

export const metadata = { title: 'Release check' };

/** The recovery payload lives in the URL fragment (#…), which browsers never send to any server, including this one. */
export default function RecoveryPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <RecoveryClient />
    </div>
  );
}
