// Cloudflare Worker 시작점. `npm run build`가 만든 dist/server/site-data.js 를 읽어 페이지를 내려보냅니다.
// 그림·글꼴·PDF(dist/client)는 Cloudflare가 Worker보다 먼저 직접 내려보냅니다.
import { api } from './api.js';
import { accessUser, isReviewer } from './auth.js';
import { ADMIN_HTML, HTML_HEAD, HTML_REST, ROUTE_HEADS, MOVED_ROUTES, BUILD_TAG, ROBOTS_TXT, SITEMAP_XML, CANONICAL_ORIGIN, REDIRECT_HOSTS } from '../dist/server/site-data.js';

const headers = { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
const pageHeaders = { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400', 'ETag': '"' + BUILD_TAG + '"' };
const body = (req, value) => req.method === 'HEAD' ? null : value;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // 예전 주소(edu.100semedicine.com)나 www 주소로 들어오면 대표 주소로 옮겨 줍니다.
    if (REDIRECT_HOSTS.includes(url.hostname)) return Response.redirect(CANONICAL_ORIGIN + url.pathname + url.search, 301);
    if (url.pathname.startsWith('/api/')) return api(req, env);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
    if (url.pathname === '/robots.txt') return new Response(body(req, ROBOTS_TXT), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
    if (url.pathname === '/sitemap.xml') return new Response(body(req, SITEMAP_XML), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
    if (url.pathname === '/manage') {
      const user = await accessUser(req, env);
      if (!user) return new Response(body(req, '<!doctype html><html lang="ko"><meta charset="utf-8"><title>백세 교육서재 관리</title><p>관리 화면은 <a href="' + CANONICAL_ORIGIN + '/manage">' + CANONICAL_ORIGIN.replace('https://', '') + '/manage</a> 에서 로그인한 뒤 사용할 수 있습니다.</p></html>'), { status: 401, headers });
      if (!isReviewer(user, env)) return new Response(body(req, '교육서재 관리 권한이 필요합니다.'), { status: 403, headers });
      return new Response(body(req, ADMIN_HTML), { headers });
    }
    const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : '/';
    if (path !== url.pathname) return Response.redirect(url.origin + path + url.search, 301);
    if (Object.hasOwn(MOVED_ROUTES, path)) return Response.redirect(url.origin + MOVED_ROUTES[path] + url.search, 301);
    const head = Object.hasOwn(ROUTE_HEADS, path) ? ROUTE_HEADS[path] : null;
    if (!head) return new Response(body(req, '페이지를 찾을 수 없습니다.'), { status: 404, headers });
    const etag = '"' + BUILD_TAG + '"';
    if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: pageHeaders });
    return new Response(body(req, HTML_HEAD + head + HTML_REST), { headers: pageHeaders });
  }
};
