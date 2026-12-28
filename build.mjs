import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', {recursive:true});
copyFileSync('extension/manifest.json','dist/manifest.json');
copyFileSync('extension/popup.html','dist/popup.html');
copyFileSync('extension/dashboard.html','dist/dashboard.html');
await build({
  entryPoints:['src/sharePage.tsx','src/dashboard.tsx','src/guide.tsx','src/site.tsx','src/popup.ts','src/worker.ts'], bundle:true, outdir:'dist',
  minify:true, legalComments:'eof', target:'chrome120'
});
copyFileSync('demo/QR-LICENSE.txt','dist/QR-LICENSE.txt');
