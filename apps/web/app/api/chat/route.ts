import { createLimiter } from '../../../lib/chat/ratelimit';
import { handleChat, liveDeps, newAnthropic } from '../../../lib/chat/runner';

export const dynamic = 'force-dynamic';

const limiter = createLimiter(Date.now);

export const POST = (req: Request) =>
  handleChat(req, limiter, { ...liveDeps(), anthropic: newAnthropic() });
