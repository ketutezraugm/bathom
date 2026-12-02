import { readSnapshot } from '@bathom/shared';
import { setTimeout as sleep } from 'node:timers/promises';
import { config } from './config';
import { createDb } from './db';
import { newRun, runBlock, type Ctx } from './loop';
import { createVaultClient } from './vault';

const BLOCK_MS = 2000;
const ctx: Ctx = {
  vault: createVaultClient(config),
  db: createDb(config, process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'dev'),
  pool: config.POOL_NAME,
  snapshot: () => readSnapshot({ vault: config.VAULT_ADDRESS, pool: config.POOL_NAME }),
  enabled: config.MM_ENABLED,
  run: newRun(),
};

let stopping = false;
process.on('SIGTERM', () => (stopping = true));
process.on('SIGINT', () => (stopping = true));

// Polling at the block time; a tx in flight finishes before the loop checks `stopping`.
while (!stopping) {
  const started = Date.now();
  await runBlock(ctx);
  await sleep(Math.max(0, BLOCK_MS - (Date.now() - started)));
}
