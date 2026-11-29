import { handleConfirm, liveDeps, unauthorized } from '../../../../../lib/chat/runner';

export const dynamic = 'force-dynamic';

export const POST = async (req: Request, ctx: { params: Promise<{ id: string }> }) =>
  unauthorized(req) ?? handleConfirm(req, (await ctx.params).id, liveDeps());
