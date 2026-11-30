// Local static server that behaves like Netlify for audits: gzip/brotli for text, long cache for assets.
// Usage: node tools/serve.cjs [dir=dist] [port=8770]
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const DIR = path.resolve(process.argv[2] || 'dist'), PORT = Number(process.argv[3] || 8770);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
http.createServer((req, res) => {
  let p = path.join(DIR, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(DIR)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(path.join(DIR, '404.html'))); }
  const ext = path.extname(p), type = TYPES[ext] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Cache-Control': p.includes('/assets/') ? 'public, max-age=604800' : 'public, max-age=0, must-revalidate' };
  let body = fs.readFileSync(p);
  const ae = req.headers['accept-encoding'] || '';
  if (/text|javascript|json|svg|xml/.test(type)) {
    if (ae.includes('br')) { body = zlib.brotliCompressSync(body); headers['Content-Encoding'] = 'br'; }
    else if (ae.includes('gzip')) { body = zlib.gzipSync(body); headers['Content-Encoding'] = 'gzip'; }
  }
  res.writeHead(200, headers); res.end(body);
}).listen(PORT, () => console.log(`serving ${DIR} on http://localhost:${PORT}`));
