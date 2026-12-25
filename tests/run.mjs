// Runs every *.test.mjs file in its own process. A file that finds a mistake exits with an error.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const here = new URL('.', import.meta.url);
const failed = [];
for (const file of readdirSync(here).filter((f) => f.endsWith('.test.mjs')).sort()) {
  const env = { ...process.env, OFFTOPUS_LANG: /-(\w\w)\.test/.exec(file)?.[1] || 'en' };
  const run = spawnSync(process.execPath, ['--import', new URL('setup.mjs', here).href, new URL(file, here).pathname], { env, encoding: 'utf8' });
  const last = run.stdout.trim().split('\n').at(-1);
  console.log(`${run.status === 0 ? 'ok  ' : 'FAIL'} ${file.replace('.test.mjs', '')}: ${last}`);
  if (run.status !== 0) { failed.push(file); console.log(run.stdout, run.stderr); }
}
if (failed.length) { console.log(`\n${failed.length} failed`); process.exit(1); }
