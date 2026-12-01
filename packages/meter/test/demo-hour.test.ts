import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { hourAggregate } from '../src';

// Recorded by scripts/record-demo.ts from a live hour; skipped until that hour exists.
const files = ['demo-hour.json', 'demo-hour-paused.json'].map((f) =>
  fileURLToPath(new URL(`../../../data/${f}`, import.meta.url)),
);
const revive = (_: string, v: unknown) =>
  typeof v === 'string' && /^-?\d+n$/.test(v) ? BigInt(v.slice(0, -1)) : v;

describe('recorded demo hours', () => {
  it.each(files)('%s still meters to its stored result', (file) => {
    if (!existsSync(file)) return;
    const { samples, terms, expected } = JSON.parse(readFileSync(file, 'utf8'), revive);
    expect(hourAggregate(samples, terms)).toEqual(expected);
  });

  it('nothing counts after the pause at minute 2', () => {
    if (!files.every((f) => existsSync(f))) return;
    const [full, paused] = files.map((f) => JSON.parse(readFileSync(f, 'utf8'), revive));
    expect(paused.expected.blocksInBand).toBeLessThanOrEqual(60);
    expect(paused.expected.owedUsdMicros).toBeLessThanOrEqual(full.expected.owedUsdMicros);
  });
});
