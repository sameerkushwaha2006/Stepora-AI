import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('./index.html', import.meta.url));
const practice = readFileSync(new URL('./practice.html',import.meta.url));
export const server = createServer((req, res) => {
  if (req.url !== '/' && req.url !== '/practice') return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'});
  res.end(req.url === '/practice' ? practice : page);
}).listen(4173, '127.0.0.1', () => console.log('Stepora demo → http://127.0.0.1:4173/'));
