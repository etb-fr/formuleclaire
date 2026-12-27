import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('public/assets');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ['src/client/app.js'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  sourcemap: false,
  outfile: path.join(outDir, 'app.bundle.js'),
  loader: { '.json': 'json' },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

console.log('Client bundle built -> public/assets/app.bundle.js');
