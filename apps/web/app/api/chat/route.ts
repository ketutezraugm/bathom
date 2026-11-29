import { createLimiter } from '../../../lib/chat/ratelimit';
import { handleChat, liveDeps, newAnthropic, unauthorized } from '../../../lib/chat/runner';

export const dynamic = 'force-dynamic';

const limiter = createLimiter(Date.now);

// Auth first, so an unauthenticated call never touches server env.
export const POST = (req: Request) =>
  unauthorized(req) ?? handleChat(req, limiter, { ...liveDeps(), anthropic: newAnthropic() });
