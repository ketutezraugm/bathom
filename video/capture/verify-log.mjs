// Runs the real verifier on the 12:00 UTC hour and logs each output line with its time, for the s11 replay.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const UID = '0x6514fa5f30383267b9ff3dc6d81149f9df1c27cfb6cb983ce613ba1524e28fa6';
const cmd = `npm run verify -- ${UID}`;
const t0 = Date.now();
const lines = [];
const p = spawn(cmd, { shell: true, env: { ...process.env, npm_config_loglevel: 'silent' } });
const take = (buf) => buf.toString().split(/\r?\n/).filter((l) => l.trim()).forEach((l) => lines.push({ t: (Date.now() - t0) / 1000, l }));
p.stdout.on('data', take);
p.stderr.on('data', take);
p.on('close', (code) => {
  writeFileSync('video/capture/s11-verify.log.json', JSON.stringify({ cmd, code, total: (Date.now() - t0) / 1000, lines }, null, 1));
  console.log('exit', code, 'in', (Date.now() - t0) / 1000, 's');
  for (const x of lines) console.log(x.t.toFixed(1).padStart(6), x.l);
});
