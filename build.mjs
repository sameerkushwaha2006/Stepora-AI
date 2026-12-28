import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import {writeIcons} from './icons.mjs';
const read=name=>JSON.parse(readFileSync(name,'utf8'));
const manifest=read('extension/manifest.json');
const lock=read('package-lock.json');
if([read('package.json').version,lock.version,lock.packages[''].version].some(v=>v!==manifest.version)){
  throw Error('Keep package, lockfile and Chrome manifest versions in sync.');
}
mkdirSync('dist', {recursive:true});
writeIcons(manifest.icons);
copyFileSync('extension/manifest.json','dist/manifest.json');
copyFileSync('extension/popup.html','dist/popup.html');
copyFileSync('extension/dashboard.html','dist/dashboard.html');
await build({
  entryPoints:['src/sharePage.tsx','src/dashboard.tsx','src/guide.tsx','src/site.tsx','src/popup.ts','src/worker.ts'], bundle:true, outdir:'dist',
  minify:true, legalComments:'eof', target:'chrome120'
});
copyFileSync('demo/QR-LICENSE.txt','dist/QR-LICENSE.txt');
