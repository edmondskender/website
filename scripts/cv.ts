/**
 * Runs before every `npm run build` (prebuild): rebuilds both CVs from the
 * website data with scripts/build_cv.py. Where the Python environment is
 * missing (Netlify), it skips, and the committed public/cv-edmond-skender.pdf
 * is used; `npm run test:cv` fails if that file is out of date.
 *
 *   node scripts/cv.ts
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const python = '.venv/bin/python';
if (!existsSync(python)) {
  console.log('cv: no .venv here, keeping the committed CV');
  process.exit(0);
}
const run = spawnSync(python, ['-I', 'scripts/build_cv.py'], { stdio: 'inherit' });
process.exit(run.status ?? 1);
