import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import Header from '../../components/Header';
import SignIn from '../../components/console/chat/SignIn';
import { short } from '../../components/console/chat/wallet';
import { requireOperator } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const cookie = (await cookies()).toString();
  const expected = process.env.OPERATOR_CONSOLE_ADDRESS ?? '';
  try {
    requireOperator(new Request('http://session.check', { headers: { cookie } }));
  } catch {
    return (
      <>
        <Header />
        <SignIn expected={expected} />
      </>
    );
  }
  return (
    <>
      <Header operator={expected ? short(expected) : true} />
      {children}
    </>
  );
}
