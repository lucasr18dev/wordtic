// Servidor local só para jogar e desenvolver.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };
const PORT = Number(process.env.PORT) || 8150;
const HOST = process.env.HOST || 'localhost'; // HOST=0.0.0.0 abre para o celular na mesma rede

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = pathname === '/' ? '/index.html' : pathname;
    const body = await readFile(new URL('.' + file, import.meta.url));
    res.writeHead(200, { 'Content-Type': `${TYPES[extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PORT, HOST, () => console.log(`Wordtic em http://${HOST}:${PORT} (Ctrl+C para sair)`));
