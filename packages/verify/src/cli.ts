import { Bytes32, hashkey, rpcUrl } from '@bathom/shared';
import { verifyAttestation } from './verify';

const uid = Bytes32.safeParse(process.argv[2]);
if (!uid.success) {
  console.error('usage: npm run verify -- <attestation uid, 0x + 64 hex>');
  process.exit(1);
}

const rpcs = [rpcUrl(), process.env.RPC_URL_FALLBACK].filter((u): u is string => !!u);
const report = await verifyAttestation(uid.data, { rpcs });
console.log(report.lines.join('\n'));
console.log(`attestation  https://hashkey.easscan.org/attestation/view/${uid.data}`);
console.log(`explorer     ${hashkey.blockExplorers.default.url}`);
process.exitCode = report.ok ? 0 : 1;
