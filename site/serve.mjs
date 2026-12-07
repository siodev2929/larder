// dist/ 정적 서버 (의존성 없음). 사용: node serve.mjs  → http://localhost:3240
// 포트 바꾸기: PORT=4000 node serve.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

export function start(port = Number(process.env.PORT) || 3240) {
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.normalize(path.join(ROOT, pathname));
    if (!file.startsWith(ROOT)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found');
        return;
      }
      // 캐시: 글꼴은 1년(파일 이름이 패키지 버전에 묶여 바뀌지 않음), 사진·그림은 1시간,
      // HTML·CSS·JS 는 매번 확인(no-cache). 모두 ETag·Last-Modified 를 붙여 바뀌지 않았으면 304 로 본문 없이 답한다.
      const rel = path.relative(ROOT, file).split(path.sep).join('/');
      const ext = path.extname(file).toLowerCase();
      const cache = rel.startsWith('assets/fonts/')
        ? 'public, max-age=31536000, immutable'
        : /^\.(jpe?g|png|webp|svg|ico)$/.test(ext)
          ? 'public, max-age=3600'
          : 'no-cache';
      const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
      const headers = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': cache, ETag: etag, 'Last-Modified': st.mtime.toUTCString() };
      const inm = req.headers['if-none-match'];
      const ims = req.headers['if-modified-since'];
      if (inm ? inm.split(/\s*,\s*/).includes(etag) : ims && Math.floor(st.mtimeMs / 1000) <= Math.floor(Date.parse(ims) / 1000)) {
        res.writeHead(304, headers).end();
        return;
      }
      res.writeHead(200, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(file).pipe(res);
    });
  });
  server.listen(port, () => console.log(`서버: http://localhost:${port}`));
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start();
