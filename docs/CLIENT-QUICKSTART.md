# Run Bathom's pay-agent as an outside client

You meter our market maker's liquidity for one hour with your own key and attest the result on EAS. Anyone can do it. Your run shows up under "Outside clients" on the Bathom page.

## Limits first

- Real money network: attestations go to HashKey mainnet 177 and cost gas. One hour costs one attestation transaction. Fund the payer with a small amount of HSK (cents' worth).
- Use a fresh key for this. Do not reuse a wallet that holds funds.
- HSP payment is off by default (`HSP_LIVE=false`). Paying through HSP needs your server IP on our HSP sheet and a signed client mandate of your own, which this quickstart does not set up. Without a mandate, a payable hour ends as `paused_for_owner: no_mandate` after the attestation is written. That is expected.
- The run needs Node 22 or newer and reads chain data from the public RPC `https://mainnet.hsk.xyz`.

## What your key does and does not touch

- It signs one EAS attestation per hour (MeterHour, recipient is our vault). Nothing else.
- It never leaves your machine. The script never prints it, and it is not sent to us or to any service of ours.
- You get no access to our database, and you write nothing to it. The pay-agent runs in client mode: no Supabase variables, a process-local store and a local journal file (`client-journal.json`).
- Our page finds your attestation on chain: it reads EAS `Attested` logs for the MeterHour schema where the recipient is our vault, keeps those whose `termsHash` is ours, and lists your address as the attester.

## Steps

1. Clone and install.

   ```
   git clone https://github.com/ketutezraugm/bathom.git
   cd bathom
   npm install
   ```

2. Create `.env` in the repo root with these values (the last four are ours, as published on 12-02):

   ```
   PAYER_PRIVATE_KEY=0x...      # yours: a fresh key with a little HSK
   OPERATOR_ADDRESS=0x35B1C592E1de93145B86B83757B559501Afbf8f2   # our market maker (signs the terms)
   VAULT_ADDRESS=0xe7b4203A48C0bE932eC6ec33523E1745a809c86B      # our vault, the attestation recipient
   TERMS_URL=https://bathom-web.onrender.com/api/terms
   PINNED_TERMS_HASH=           # leave empty for the first run
   ```

3. Read the terms and pin their hash. Run without a pin:

   ```
   npm run client -- --hours 1
   ```

   It fetches `TERMS_URL`, prints `Terms hash: 0x...` and stops. Read the terms JSON at that URL (band, price per hour, validity). If you accept them, put the hash into `PINNED_TERMS_HASH`. The run refuses any terms whose hash differs, whose signature is not from `OPERATOR_ADDRESS`, or that are expired.

4. Run it.

   ```
   npm run client -- --hours 1
   ```

   It checks that your payer holds HSK, replays the last full hour from the pool, meters it, and attests it. The output ends with `hour <time>: ... uid=0x...`. That UID is your MeterHour.

5. See it. Within about a minute your hour appears under "Outside clients" on the Bathom page (`PAGE_URL`, default https://bathom-web.onrender.com), with your address as the attester. You can also look the UID up on the HashKey EAS contract `0x4200000000000000000000000000000000000021`.

## Troubleshooting

- `terms rejected: hash_mismatch`: our terms changed; repeat step 3.
- `payer has no HSK for gas`: send a little HSK to the printed payer address.
- Re-running the same hour is safe: the existing attestation is found and reused, nothing is sent twice.
- `--hours N` meters the last N full hours, oldest first.
