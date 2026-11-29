import type { StepCtx } from '../loop';
import { step as arb } from './arb';
import { step as params } from './params';

/** Run in order before the recentre decision; each may change `ctx.params` or send its own tx. */
export const steps: ((ctx: StepCtx) => Promise<void>)[] = [params, arb];
