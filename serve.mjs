// Tiny static server for local play and tests: node serve.mjs dist 8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const root = process.argv[2] || 'dist', port = +(process.argv[3] || 8080);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
export function serve(dir = root, p = port) {
  return new Promise(res => {
    const srv = createServer(async (req, rsp) => {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const f = join(dir, normalize(path).replace(/^(\.\.[/\\])+/, ''));
      try { const b = await readFile(f); rsp.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); rsp.end(b); }
      catch { rsp.writeHead(404); rsp.end('not found'); }
    }).listen(p, () => res(srv));
  });
}
if (import.meta.url === `file://${process.argv[1]}`) serve().then(() => console.log(`http://localhost:${port}/`));
