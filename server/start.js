import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { feedMiddleware } from './feeds.js';
import { imageMiddleware } from './listing-images.js';
import { locationMiddleware } from './locations.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const root = resolve('dist');
if (!existsSync(resolve(root, 'index.html'))) {
  console.error('Run npm run build before starting the server.');
  process.exit(1);
}
const middleware = feedMiddleware(process.env);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

createServer((req, res) => {
  locationMiddleware(process.env)(req, res, () => imageMiddleware(req, res, () => middleware(req, res, () => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    let file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(404).end(); return; }
    if (!existsSync(file) || !statSync(file).isFile()) {
      if (extname(pathname)) { res.writeHead(404).end(); return; }
      file = resolve(root, 'index.html');
    }
    res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
    createReadStream(file).pipe(res);
  })));
}).listen(Number(process.env.PORT) || 3000, () => console.log('Internet Dumpster Dive is listening on port ' + (process.env.PORT || 3000)));
