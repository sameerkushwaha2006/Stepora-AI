// Run from the project root after npm run build, then deploy cloud/ as the project root.
import {mkdir,readFile,copyFile,writeFile} from 'node:fs/promises';
await mkdir('cloud/public',{recursive:true});
const html=await readFile('demo/share.html','utf8');
await writeFile('cloud/public/index.html',html.replace('<head>','<head><meta name="stepora-cloud" content="yes">'));
await copyFile('dist/sharePage.js','cloud/public/share.js');
await copyFile('demo/QR-LICENSE.txt','cloud/public/QR-LICENSE.txt');
