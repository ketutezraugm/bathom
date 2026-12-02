import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadMarket = vi.hoisted(() => vi.fn());
vi.mock('../lib/market', () => ({ loadMarket }));
const { GET } = await import('../app/api/market/route');

describe('GET /api/market', () => {
  beforeEach(() => {
    loadMarket.mockReset();
  });

  it('serves the makers, bigint-safe', async () => {
    loadMarket.mockResolvedValue({ value: [{ termsHash: '0xab', n: 5n }] });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([{ termsHash: '0xab', n: '5' }]);
  });

  it('answers 503 with the reason when the chain read fails', async () => {
    loadMarket.mockImplementation(async () => {
      throw new Error('rpc down');
    });
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'market unavailable: rpc down' });
  });
});
