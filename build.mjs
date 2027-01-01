import fs from 'node:fs';
import { clinicMaterials } from './worker/clinic-materials.js';
import { siteInfo } from './site-info.mjs';
import { collectRoutes, collectRedirects, headTags, sitemapXml, robotsTxt } from './seo.mjs';
import { createHash } from 'node:crypto';

fs.mkdirSync('dist/server',{recursive:true});
const adminHtml=fs.readFileSync('index.html','utf8');
const exerciseGuideIds = ['clinic-education-activity', 'clinic-education-strength'];
const exerciseGuides = exerciseGuideIds.map(id => {
 const guide = clinicMaterials.find(item => item.id === id && item.category === '운동');
 if (!guide) throw new Error('Missing exercise guide: ' + id);
 const { title, content, url } = guide;
 return { id, title, content, url };
});
const exerciseGuideJson = JSON.stringify(exerciseGuides).replaceAll('<', '\\u003c');
// 움직이는 운동 그림: 브라우저용 코드는 페이지에 그대로 넣고, 멈춘 그림은 같은 코드로 미리 그려 둡니다.
const motionJs = fs.readFileSync('exercise-motion.js','utf8');
const stillSvg = new Function(motionJs.split('// ---------- 움직이기 ----------')[0] + '\nreturn stillSvg;')();
const publicHtml=fs.readFileSync('public.html','utf8')
 .replace(/<!-- MOTION:([a-z]+) -->/g, (_, kind) => stillSvg(kind))
 .replace('/* EXERCISE_MOTION */', () => '{\n' + motionJs + '}')
 .replace('[/* PUBLIC_EXERCISE_GUIDES */]', () => exerciseGuideJson)
 .replace('{/* SITE_INFO */}', () => JSON.stringify({ reviewer: siteInfo.reviewer, updated: siteInfo.updated, phone: siteInfo.phone }).replaceAll('<', '\\u003c'));
const escapeHtml = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const filledHtml = publicHtml
 .replaceAll('%%CLINIC_NAME%%', escapeHtml(siteInfo.clinicName))
 .replaceAll('%%ADDRESS%%', escapeHtml(siteInfo.address))
 .replaceAll('%%PHONE_DIGITS%%', siteInfo.phone.replace(/\D/g, ''))
 .replaceAll('%%PHONE%%', escapeHtml(siteInfo.phone))
 .replaceAll('%%HOMEPAGE%%', escapeHtml(siteInfo.homepage));
if (/%%[A-Z_]+%%/.test(filledHtml)) throw new Error('Unfilled site-info token in public.html');
const routes = collectRoutes(filledHtml, siteInfo);
const titleTag = '<title>백세 교육서재 | 환자 교육자료</title>\n<!-- SEO_HEAD -->\n';
if (!filledHtml.includes(titleTag)) throw new Error('Missing SEO head marker in public.html');
const [htmlHead, htmlRest] = filledHtml.split(titleTag);
const routeHeads = Object.fromEntries(Object.entries(routes).map(([path, meta]) => [path, headTags(path, meta, siteInfo)]));
const buildTag = createHash('sha256').update(filledHtml + JSON.stringify(routeHeads)).digest('hex').slice(0, 16);
// 정적 파일(그림, 글꼴, PDF)은 dist/client 에 복사하면 Cloudflare가 바로 내려보냅니다.
fs.rmSync('dist/client',{recursive:true,force:true});
fs.mkdirSync('dist/client/materials',{recursive:true});
fs.cpSync('assets','dist/client/assets',{recursive:true});
fs.cpSync('materials','dist/client/materials',{recursive:true});
fs.writeFileSync('dist/client/_headers',`/assets/*
  Cache-Control: public, max-age=86400
  X-Content-Type-Options: nosniff
/materials/*
  Cache-Control: public, max-age=86400
  X-Content-Type-Options: nosniff
`);
const constants={ADMIN_HTML:adminHtml,HTML_HEAD:htmlHead,HTML_REST:htmlRest,ROUTE_HEADS:routeHeads,MOVED_ROUTES:collectRedirects(filledHtml, routes),BUILD_TAG:buildTag,
 ROBOTS_TXT:robotsTxt(siteInfo),SITEMAP_XML:sitemapXml(routes,siteInfo),CANONICAL_ORIGIN:siteInfo.origin,REDIRECT_HOSTS:siteInfo.redirectHosts||[]};
fs.writeFileSync('dist/server/site-data.js',Object.entries(constants).map(([name,value])=>'export const '+name+'='+JSON.stringify(value)+';').join('\n')+'\n');
