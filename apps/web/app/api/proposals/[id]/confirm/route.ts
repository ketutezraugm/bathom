import { handleConfirm, liveDeps } from '../../../../../lib/chat/runner';

export const dynamic = 'force-dynamic';

export const POST = async (req: Request, ctx: { params: Promise<{ id: string }> }) =>
  handleConfirm(req, (await ctx.params).id, liveDeps());
