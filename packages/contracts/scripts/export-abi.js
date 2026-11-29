// Writes the compiled BathomVault ABI where @bathom/shared reads it.
const fs = require('fs');
const path = require('path');
process.chdir(path.join(__dirname, '..')); // hardhat finds its config from the cwd
const hre = require('hardhat');

async function main() {
  await hre.run('compile');
  const { abi } = await hre.artifacts.readArtifact('BathomVault');
  const out = path.join(__dirname, '../../shared/src/abi/BathomVault.json');
  fs.writeFileSync(out, JSON.stringify(abi, null, 2) + '\n');
  console.log(
    `wrote ${abi.length} ABI entries to ${path.relative(path.join(__dirname, '../../..'), out)}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
