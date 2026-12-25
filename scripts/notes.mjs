// Prints the notes of one version, taken from CHANGELOG.md.
import { readFileSync } from 'node:fs';

const version = process.argv[2];
const log = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
const section = log.split(/^## /m).find((part) => part.startsWith(`${version} `));
const notes = section?.slice(section.indexOf('\n')).trim();

if (!notes) {
  console.error(`CHANGELOG.md has no notes for ${version}`);
  process.exit(1);
}
console.log(notes);
