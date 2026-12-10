import fs from 'node:fs';
import { clinicMaterials } from './worker/clinic-materials.js';
import { educationComics } from './worker/education-comics.js';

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
 .replace('{/* PUBLIC_EDUCATION_COMICS */}', () => JSON.stringify(educationComics).replaceAll('<', '\\u003c'));
const mealGuidePdf=fs.readFileSync('materials/weight-management-meal.pdf').toString('base64');
const pdfAssets = Object.fromEntries([
 ['jspdf.umd.min.js', 'text/javascript; charset=utf-8'],
 ['NanumGothic-Regular.ttf', 'font/ttf'],
 ['diet-water-tea.webp', 'image/webp'],
 ['chair-webtoon-sit.webp', 'image/webp'],
 ['chair-webtoon-stand.webp', 'image/webp'],
 ['chair-webtoon-lower.webp', 'image/webp'],
 ['chair-webtoon-ask.webp', 'image/webp'],
 ['chair-webtoon-answer.webp', 'image/webp'],
 ...['bp','glucose','lipid'].flatMap(group => ['test','food','talk'].map(scene => [`education-webtoon-${group}-${scene}.webp`, 'image/webp']))
].map(([file, type]) => ['/assets/' + file, { type, base64: fs.readFileSync('assets/' + file).toString('base64') }]));
const router=`
const headers={"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"};
export default {
 fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname.startsWith('/api/'))return api(req,env);
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405});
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
  let status=200, page=PUBLIC_HTML;
  if(url.pathname==='/manage'){
   if(!req.headers.get('oai-authenticated-user-id')){
    return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><title>백세 교육서재 관리</title><a href="/signin-with-chatgpt?return_to=%2Fmanage" target="_top">ChatGPT로 로그인</a></html>',{headers});
   }
   if(!isReviewer(req,env)){
    status=403;page='교육서재 관리 권한이 필요합니다.';
   }else page=ADMIN_HTML;
  }else if(url.pathname!=='/'&&url.pathname!=='/research'){
   status=404;page='페이지를 찾을 수 없습니다.';
  }
  return new Response(req.method==='HEAD'?null:page,{status,headers});
 }
};
`;
fs.writeFileSync('dist/server/index.js',materials+'\n'+api+'\nconst ADMIN_HTML='+JSON.stringify(adminHtml)+';\nconst PUBLIC_HTML='+JSON.stringify(publicHtml)+';\nconst MEAL_GUIDE_PDF='+JSON.stringify(mealGuidePdf)+';\nconst PDF_ASSETS='+JSON.stringify(pdfAssets)+';\n'+router);
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
