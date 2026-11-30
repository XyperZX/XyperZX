// Bundles the 3D viewer. Usage: node tools/viewer3d/build.mjs
//   viewer3d.js         page side (small), loaded by site.js when a [data-3d] element comes near
//   viewer3d-worker.js  the scene in a worker on an OffscreenCanvas (three.js inside)
//   viewer3d-core.js    same scene on the main thread, only for browsers without OffscreenCanvas
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const js = path.resolve(here, '../../static/assets/js');
const run = (entry, out, format) => execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(here, entry), '--bundle', `--format=${format}`, '--minify',
  '--target=es2020', '--legal-comments=none', `--outfile=${path.join(js, out)}`], { cwd: path.resolve(here, '..'), stdio: 'inherit' });
run('client.js', 'viewer3d.js', 'esm');
run('worker.js', 'viewer3d-worker.js', 'iife');
run('core.js', 'viewer3d-core.js', 'esm');
console.log('viewer3d built');
