import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import SignIn from '../../components/console/chat/SignIn';
import { requireOperator } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const cookie = (await cookies()).toString();
  try {
    requireOperator(new Request('http://session.check', { headers: { cookie } }));
  } catch {
    return <SignIn />;
  }
  return children;
}
