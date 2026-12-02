import { Bytes32, EAS, hashkey, rpcUrl } from '@bathom/shared';
import { verifyAttestation } from './verify';

const uid = Bytes32.safeParse(process.argv[2]);
if (!uid.success) {
  console.error('usage: npm run verify -- <attestation uid, 0x + 64 hex>');
  process.exit(1);
}

const rpcs = [rpcUrl(), process.env.RPC_URL_FALLBACK].filter((u): u is string => !!u);
const report = await verifyAttestation(uid.data, { rpcs }).catch((e: unknown) => {
  // Every RPC failed: say so in one line instead of a stack trace.
  console.error(`could not replay the hour: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
console.log(report.lines.join('\n'));
// HashKey Chain has no EASSCAN (12-02); Blockscout reads the EAS predeploy directly.
console.log(
  `attestation  ${uid.data}: getAttestation at ${hashkey.blockExplorers.default.url}/address/${EAS}?tab=read_proxy`,
);
process.exitCode = report.ok ? 0 : 1;
