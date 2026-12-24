'use strict';
// Resolve only the files the calculator needs. Private reference media never enter the file list.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const publicDir = path.join(__dirname, 'site');
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  png: 'image/png',
  svg: 'image/svg+xml',
};
const files = [
  'index.html',
  'style.css',
  'keys.js',
  'math-engine.js',
  'editor.js',
  'calculator.js',
  'display.js',
  'cas-kernel.js',
  'cas-runtime.js',
  'cas.js',
  'vendor/cas-data.js',
  ...['mpmath', 'pyodide', 'python', 'sympy'].map((name) => 'vendor/licenses/' + name + '.txt'),
  'fx-991es-plus-2.png',
  'mark.svg',
  'vendor/math.js',
  'vendor/math.js.LICENSE.txt',
  'vendor/LICENSE',
  'vendor/NOTICE',
];
const port = Number(process.env.CALC_PORT || 9910);
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const file = url === '/' ? 'index.html' : url.slice(1);
  if (!['GET', 'HEAD'].includes(req.method) || !files.includes(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  fs.readFile(path.join(publicDir, file), (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end();
      return;
    }
    const type = types[file.split('.').pop()] || 'text/plain; charset=utf-8';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
