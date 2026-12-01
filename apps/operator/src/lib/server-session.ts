import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { devLoginEnabled, SESSION_COOKIE, sessionFromToken, sessionInfoFromToken, type SessionInfo } from './auth.ts';
import { appConfig } from './config.ts';

export async function getOperator(): Promise<`0x${string}` | null> {
  const jar = await cookies();
  return sessionFromToken(jar.get(SESSION_COOKIE)?.value);
}

export async function getSessionInfo(): Promise<SessionInfo | null> {
  const jar = await cookies();
  return sessionInfoFromToken(jar.get(SESSION_COOKIE)?.value);
}

/** Server-component guard: unauthenticated visitors are sent to the sign-in page. */
export async function requireOperatorPage(): Promise<`0x${string}`> {
  const a = await getOperator();
  if (!a) redirect('/login');
  return a;
}

export function publicConfig() {
  const c = appConfig();
  return {
    environment: c.chain.environment,
    operatorConfigured: !!c.operatorAddress,
    operator: c.operatorAddress,
    recoveryOrigin: c.recoveryOrigin,
    chainName: c.chain.name,
    devLogin: devLoginEnabled(),
  };
}
