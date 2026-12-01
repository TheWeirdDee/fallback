// Public, build-time configuration of the recovery portal. There are no secrets here and no server state.
export type Env = 'mainnet' | 'fork';
export const RECOVERY_ENV: Env = process.env.NEXT_PUBLIC_FALLBACK_ENV === 'fork' ? 'fork' : 'mainnet';
const raw = process.env.NEXT_PUBLIC_RPC_URLS;
export const RPC_URLS: string[] | undefined = raw
  ? raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : undefined;
/** Optional allow-list of approver addresses this portal recognises. When set, any other approver is reported as "Publisher identity not recognized". */
const trusted = process.env.NEXT_PUBLIC_TRUSTED_APPROVERS;
export const KNOWN_APPROVERS: string[] | null = trusted
  ? trusted
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  : null;
/** Where the public product pages live. Plain links only: the portal never shares cookies, storage or wallet state with that origin. */
const product = process.env.NEXT_PUBLIC_PRODUCT_URL?.trim();
export const PRODUCT_URL: string | null = product || (RECOVERY_ENV === 'fork' ? 'http://localhost:3000' : null);
