import type { Tool } from '@anthropic-ai/sdk/resources/messages';
import { POOL_NAMES, PROPOSAL_PARAMS } from '@bathom/shared';

const none = { type: 'object', properties: {}, additionalProperties: false } as const;

// Read tools plus one proposer. Nothing here signs or moves funds; handlers live in the route.
export const TOOLS: Tool[] = [
  {
    name: 'get_position',
    description: 'Band ticks, USD split, in-range flag, fees, impermanent loss.',
    input_schema: none,
  },
  {
    name: 'get_pnl',
    description: 'Value change, fees, impermanent loss and gas over a window. There is no APY.',
    input_schema: {
      type: 'object',
      properties: { window: { type: 'string', enum: ['1h', '24h', 'all'] } },
      required: ['window'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_mandate',
    description:
      'The on-chain mandate limits; USD fields are in dollars. For headroom used, compare with get_position.',
    input_schema: none,
  },
  {
    name: 'get_recent_actions',
    description: 'Recent agent actions with their reasons.',
    input_schema: {
      type: 'object',
      properties: { limit: { type: 'integer', minimum: 1, maximum: 20 } },
      required: ['limit'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_hour_report',
    description: 'Blocks held, amount owed and payment status for one hour.',
    input_schema: {
      type: 'object',
      properties: { hour_start: { type: 'string', description: 'ISO 8601 hour start' } },
      required: ['hour_start'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_market',
    description: 'Pool price, reference, APRO price, divergence, volatility.',
    input_schema: none,
  },
  {
    name: 'propose_change',
    description:
      'Propose a strategy change. Nothing is applied: the server clamps it to the mandate and the operator confirms. Numeric params take value; param pool takes pool instead.',
    input_schema: {
      type: 'object',
      properties: {
        param: { type: 'string', enum: [...PROPOSAL_PARAMS] },
        value: { type: 'number' },
        pool: { type: 'string', enum: [...POOL_NAMES] },
        rationale: { type: 'string', maxLength: 500 },
      },
      required: ['param', 'rationale'],
      additionalProperties: false,
    },
  },
];

export const TOOL_NAMES = TOOLS.map((t) => t.name);
