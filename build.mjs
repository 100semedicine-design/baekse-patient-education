import fs from 'node:fs';
import { clinicMaterials } from './worker/clinic-materials.js';
import { educationComics } from './worker/education-comics.js';
import { siteInfo } from './site-info.mjs';
import { collectRoutes, headTags, sitemapXml, robotsTxt } from './seo.mjs';
import { createHash } from 'node:crypto';

fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/.openai',{recursive:true});
const materials=fs.readFileSync('worker/clinic-materials.js','utf8').replace('export const','const');
const api=fs.readFileSync('worker/api.js','utf8').replace(/^import[^\n]*\n/,'').replace('export async function api','async function api');
const adminHtml=fs.readFileSync('index.html','utf8');
const exerciseGuideIds = ['clinic-education-activity', 'clinic-education-strength'];
const exerciseGuides = exerciseGuideIds.map(id => {
 const guide = clinicMaterials.find(item => item.id === id && item.category === '운동');
 if (!guide) throw new Error('Missing exercise guide: ' + id);
 const { title, content, url } = guide;
 return { id, title, content, url };
});
const exerciseGuideJson = JSON.stringify(exerciseGuides).replaceAll('<', '\\u003c');
const publicHtml=fs.readFileSync('public.html','utf8')
 .replace('[/* PUBLIC_EXERCISE_GUIDES */]', () => exerciseGuideJson)
 .replace('{/* PUBLIC_EDUCATION_COMICS */}', () => JSON.stringify(educationComics).replaceAll('<', '\\u003c'))
 .replace('{/* SITE_INFO */}', () => JSON.stringify({ reviewer: siteInfo.reviewer, updated: siteInfo.updated, phone: siteInfo.phone }).replaceAll('<', '\\u003c'));
const escapeHtml = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const filledHtml = publicHtml
 .replaceAll('%%CLINIC_NAME%%', escapeHtml(siteInfo.clinicName))
 .replaceAll('%%ADDRESS%%', escapeHtml(siteInfo.address))
 .replaceAll('%%PHONE_DIGITS%%', siteInfo.phone.replace(/\D/g, ''))
 .replaceAll('%%PHONE%%', escapeHtml(siteInfo.phone))
 .replaceAll('%%HOURS%%', siteInfo.hours.map(escapeHtml).join(' · '))
 .replaceAll('%%HOMEPAGE%%', escapeHtml(siteInfo.homepage));
if (/%%[A-Z_]+%%/.test(filledHtml)) throw new Error('Unfilled site-info token in public.html');
const routes = collectRoutes(filledHtml, siteInfo);
const titleTag = '<title>백세 교육서재 | 환자 교육자료</title>\n<!-- SEO_HEAD -->\n';
if (!filledHtml.includes(titleTag)) throw new Error('Missing SEO head marker in public.html');
const [htmlHead, htmlRest] = filledHtml.split(titleTag);
const routeHeads = Object.fromEntries(Object.entries(routes).map(([path, meta]) => [path, headTags(path, meta, siteInfo)]));
const buildTag = createHash('sha256').update(filledHtml + JSON.stringify(routeHeads)).digest('hex').slice(0, 16);
const mealGuidePdf=fs.readFileSync('materials/weight-management-meal.pdf').toString('base64');
const pdfAssets = Object.fromEntries([
 ['jspdf.umd.min.js', 'text/javascript; charset=utf-8'],
 ['NanumGothic-Regular.ttf', 'font/ttf'],
 ['diet-water-tea.webp', 'image/webp'],
 ['og-image.png', 'image/png'],
 ['chair-webtoon-sit.webp', 'image/webp'],
 ['chair-webtoon-stand.webp', 'image/webp'],
 ['chair-webtoon-lower.webp', 'image/webp'],
 ['chair-webtoon-ask.webp', 'image/webp'],
 ['chair-webtoon-answer.webp', 'image/webp'],
 ...['bp','glucose','lipid'].flatMap(group => ['test','food','talk'].map(scene => [`education-webtoon-${group}-${scene}.webp`, 'image/webp']))
].map(([file, type]) => ['/assets/' + file, { type, base64: fs.readFileSync('assets/' + file).toString('base64') }]));
const router=`
const headers={"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"};
const pageHeaders={"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=300, stale-while-revalidate=86400","ETag":'"'+BUILD_TAG+'"'};
export default {
 fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname.startsWith('/api/'))return api(req,env);
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405});
  if(url.pathname==='/robots.txt')return new Response(req.method==='HEAD'?null:ROBOTS_TXT,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=3600'}});
  if(url.pathname==='/sitemap.xml')return new Response(req.method==='HEAD'?null:SITEMAP_XML,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'}});
  const asset=Object.hasOwn(PDF_ASSETS,url.pathname)?PDF_ASSETS[url.pathname]:null;
  if(asset){
   return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(asset.base64), character=>character.charCodeAt(0)),{headers:{
    'Content-Type':asset.type,
    'Cache-Control':'public, max-age=86400',
    'X-Content-Type-Options':'nosniff'
   }});
  }
  if(url.pathname==='/materials/weight-management-meal.pdf'){
   const bytes=Uint8Array.from(atob(MEAL_GUIDE_PDF), character=>character.charCodeAt(0));
   return new Response(req.method==='HEAD'?null:bytes,{headers:{
    'Content-Type':'application/pdf',
    'Content-Disposition':'inline; filename="weight-management-meal.pdf"',
    'Content-Length':String(bytes.byteLength),
    'X-Content-Type-Options':'nosniff'
   }});
  }
  if(url.pathname==='/manage'){
   if(!req.headers.get('oai-authenticated-user-id')){
    return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><title>백세 교육서재 관리</title><a href="/signin-with-chatgpt?return_to=%2Fmanage" target="_top">ChatGPT로 로그인</a></html>',{headers});
   }
   if(!isReviewer(req,env))return new Response(req.method==='HEAD'?null:'교육서재 관리 권한이 필요합니다.',{status:403,headers});
   return new Response(req.method==='HEAD'?null:ADMIN_HTML,{headers});
  }
  const path=url.pathname.length>1?url.pathname.replace(/\\/+$/,''):'/';
  if(path!==url.pathname)return Response.redirect(url.origin+path+url.search,301);
  const head=Object.hasOwn(ROUTE_HEADS,path)?ROUTE_HEADS[path]:null;
  if(!head)return new Response(req.method==='HEAD'?null:'페이지를 찾을 수 없습니다.',{status:404,headers});
  const etag='"'+BUILD_TAG+'"';
  if(req.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers:pageHeaders});
  return new Response(req.method==='HEAD'?null:HTML_HEAD+head+HTML_REST,{headers:pageHeaders});
 }
};
`;
fs.writeFileSync('dist/server/index.js',materials+'\n'+api+'\nconst ADMIN_HTML='+JSON.stringify(adminHtml)+';\nconst HTML_HEAD='+JSON.stringify(htmlHead)+';\nconst HTML_REST='+JSON.stringify(htmlRest)+';\nconst ROUTE_HEADS='+JSON.stringify(routeHeads)+';\nconst BUILD_TAG='+JSON.stringify(buildTag)+';\nconst ROBOTS_TXT='+JSON.stringify(robotsTxt(siteInfo))+';\nconst SITEMAP_XML='+JSON.stringify(sitemapXml(routes, siteInfo))+';\nconst MEAL_GUIDE_PDF='+JSON.stringify(mealGuidePdf)+';\nconst PDF_ASSETS='+JSON.stringify(pdfAssets)+';\n'+router);
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
