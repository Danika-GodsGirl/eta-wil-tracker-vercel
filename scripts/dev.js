'use strict';

process.env.ALLOW_EPHEMERAL_DEMO = process.env.ALLOW_EPHEMERAL_DEMO || 'true';
process.env.DEMO_SEED = process.env.DEMO_SEED || 'true';
process.env.APP_URL = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const rpc = require('../api/rpc');
const health = require('../api/health');

const root = path.join(__dirname,'..');
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.png':'image/png', '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8' };
const port = Number(process.env.PORT || 3000);

function responseAdapter(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json = value => { res.setHeader('Content-Type','application/json; charset=utf-8'); res.end(JSON.stringify(value)); };
  return res;
}

const server = http.createServer(async (req,res) => {
  responseAdapter(res);
  if (req.url === '/api/health') return health(req,res);
  if (req.url === '/api/rpc') {
    let body='';
    for await (const chunk of req) { body += chunk; if (body.length > 4_300_000) { res.statusCode=413; return res.end(); } }
    req.body = body;
    return rpc(req,res);
  }
  const url = new URL(req.url, 'http://localhost');
  const file = url.pathname === '/' ? 'index.html' : url.pathname === '/legacy-app.js' ? 'legacy-app.js'
    : /^\/assets\/(brand|fonts)\/[\w.-]+$|^\/assets\/(app\.css|theme\.js)$/.test(url.pathname) ? url.pathname.slice(1) : '';
  if (!file || !fs.existsSync(path.join(root,file))) { res.statusCode=404; return res.end('Not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(path.join(root,file)).pipe(res);
});

server.listen(port,() => console.log(`eta WIL demo is available at http://localhost:${port}`));

