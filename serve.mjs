import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('.', import.meta.url)));
const rootPrefix = root.endsWith(sep) ? root : `${root}${sep}`;
const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
  ['.mp4', 'video/mp4'],
]);

const port = Number(process.env.PORT) || 8123;
const host = '127.0.0.1';

createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');

  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') throw new Error('Invalid method');
    const pathname = decodeURIComponent(request.url.split(/[?#]/, 1)[0]);
    if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.split('/').includes('..')) {
      throw new Error('Invalid path');
    }

    const path = normalize(join(root, pathname === '/' ? '/index.html' : pathname));
    if (!path.startsWith(rootPrefix)) throw new Error('Path outside root');
    const resolvedPath = await realpath(path);
    if (!resolvedPath.startsWith(rootPrefix)) throw new Error('Path outside root');

    const content = await readFile(resolvedPath);
    response.setHeader('Content-Type', mimeTypes.get(extname(path).toLowerCase()) ?? 'application/octet-stream');
    response.setHeader('Content-Length', content.length);
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : 'not found');
  }
}).listen(port, host, () => {
  console.log(`http://${host}:${port}`);
});
