import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('./index.html', import.meta.url));
const practice = readFileSync(new URL('./practice.html',import.meta.url));
const pages = readFileSync(new URL('./pages.html',import.meta.url));
const routes=new Map([['/',page],['/practice',practice],['/reading',pages],['/reading/options',pages]]);
export const server = createServer((req, res) => {
  if (!routes.has(req.url)) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'});
  res.end(routes.get(req.url));
}).listen(4173, '127.0.0.1', () => console.log('Stepora demo → http://127.0.0.1:4173/'));
