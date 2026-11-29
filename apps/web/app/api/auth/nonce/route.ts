import { issueNonce } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export const GET = () => {
  const { nonce, message } = issueNonce();
  return Response.json({ nonce, message });
};
