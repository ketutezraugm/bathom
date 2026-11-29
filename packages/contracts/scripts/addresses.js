// Shared by the deploy scripts. Addresses mirror packages/shared/src/chains.ts (this package is CommonJS).
const fs = require('fs');
const path = require('path');

const POOL = '0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A';
const NPM = '0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5';
const SWAP_ROUTER = '0x2c16f75b95Cf1390c328aB70e2CEE7f4b80bD8F3';

const DEPLOYED = path.join(__dirname, '../../shared/src/deployed.json');

// Global Constraints 2, in Mandate struct order.
const DEFAULT_MANDATE = [400, 50, 1800, 250_000000n, 50_000000n, 150, 30, 9000];

// VAULT_ADDRESS wins so a fork run can target a vault that deployed.json does not know.
const vaultAddress = () =>
  process.env.VAULT_ADDRESS || JSON.parse(fs.readFileSync(DEPLOYED, 'utf8')).vault;

module.exports = { POOL, NPM, SWAP_ROUTER, DEPLOYED, DEFAULT_MANDATE, vaultAddress };
