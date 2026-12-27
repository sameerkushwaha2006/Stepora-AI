import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', {recursive:true});
copyFileSync('extension/manifest.json','dist/manifest.json');
await build({
  entryPoints:['src/guide.tsx'], bundle:true, outfile:'dist/guide.js',
  minify:true, legalComments:'eof', target:'chrome120'
});
