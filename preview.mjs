// 로컬 미리보기: npm run build 후 npm run dev. 관리 화면은 가짜 로그인(preview@localhost)으로 열립니다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import worker from './worker/index.js';
const m = new Map();
const BUCKET = {
  async list({ prefix }) { return { objects: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })), truncated: false }; },
  async get(k) { const v = m.get(k); return v ? { json: async () => JSON.parse(Buffer.from(v.data).toString()), body: v.data, httpMetadata: v.meta } : null; },
  async put(k, data, opts) { m.set(k, { data: typeof data === 'string' ? Buffer.from(data) : await new Response(data).arrayBuffer(), meta: opts?.httpMetadata }); },
  async delete(k) { m.delete(k); }
};
const env = { BUCKET, DEV_USER: { id: 'preview', email: 'preview@localhost' }, LIBRARY_REVIEWER_EMAIL: 'preview@localhost' };
const types = { '.webp': 'image/webp', '.woff2': 'font/woff2', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.js': 'text/javascript; charset=utf-8', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8' };
http.createServer(async (req, res) => {
  const origin = 'http://' + req.headers.host;
  const file = path.join('dist/client', decodeURIComponent(new URL(req.url, origin).pathname));
  if (file.startsWith('dist/client/') && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    return res.end(fs.readFileSync(file));
  }
  const chunks = []; for await (const c of req) chunks.push(c);
  const headers = new Headers(req.headers);
  if (req.method !== 'GET') headers.set('origin', origin);
  const r = new Request(origin + req.url, { method: req.method, headers, ...(req.method !== 'GET' && req.method !== 'HEAD' ? { body: Buffer.concat(chunks) } : {}) });
  const out = await worker.fetch(r, env);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
}).listen(Number(process.argv[process.argv.indexOf('--port') + 1] || process.env.PORT || 3000), '0.0.0.0');
