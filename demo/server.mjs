import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {links} from './links.mjs';

const base=process.env.STEPORA_PUBLIC_ORIGIN||'http://127.0.0.1:4173';
const local=base==='http://127.0.0.1:4173';
if(!local && (new URL(base).origin!==base||!base.startsWith('https://')))throw Error('Set a canonical HTTPS origin');
const read=name=>readFileSync(new URL(name,import.meta.url));
const routes=new Map([['/welcome','landing.html'],['/share','share.html'],['/share.js','../dist/sharePage.js']]);
if(local){
  for(const [path,file] of Object.entries({'/':'index.html','/forms':'forms.html','/practice':'practice.html','/reading':'pages.html','/reading/options':'pages.html'}))routes.set(path,file);
}else routes.set('/','share.html');
const store=links();
export const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.headers.host!==new URL(base).host)return res.writeHead(400).end();
  const file=routes.get(req.url?.split('?')[0]);
  if(file && req.method==='GET'){
    if(file==='share.html')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
    try{
      const asset=read(file);
      return res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'}).end(asset);
    }catch{return res.writeHead(503).end('Run npm run build first.')}
  }
  if(!req.url?.startsWith('/api/'))return res.writeHead(404).end();
  if(req.method!=='POST'||req.headers.origin!==base||req.headers['content-type']!=='application/json')return res.writeHead(403).end();
  try{
    let text='';
    for await(const chunk of req){
      if(text.length+chunk.length>1024)return res.writeHead(413).end();
      text+=chunk;
    }
    const out=store.run(req.url.slice(5),JSON.parse(text));
    if(!out)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(out));
  }catch{res.writeHead(400).end()}
});
server.once('close',store.close);
server.listen(local?4173:Number(process.env.PORT||8080),local?'127.0.0.1':'0.0.0.0',()=>console.log('Stepora → '+base));
