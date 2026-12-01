// Copies the build to the repo root as well (../dist), so hosting works whether the
// project's root directory is the repo root or the `client` folder (e.g. on Vercel).
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const from = resolve(here, '../dist');
const to = resolve(here, '../../dist');
if (!existsSync(from)) { console.error('[copy-dist] client/dist not found'); process.exit(1); }
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log('[copy-dist] build copied to', to);
