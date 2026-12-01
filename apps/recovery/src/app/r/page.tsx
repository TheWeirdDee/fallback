import { RecoveryClient } from '@/components/RecoveryClient';

export const metadata = { title: 'Release check' };

/** The recovery payload lives in the URL fragment (#…), which browsers never send to any server, including this one. */
export default function RecoveryPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
      <RecoveryClient />
    </div>
  );
}
