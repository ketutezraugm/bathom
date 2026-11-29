import { COOKIE } from '../../../../lib/auth';

export const POST = () =>
  new Response(null, {
    status: 204,
    headers: { 'set-cookie': `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0` },
  });
