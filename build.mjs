import fs from 'node:fs';
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
const materials=fs.readFileSync('worker/clinic-materials.js','utf8').replace('export const','const');
const html=fs.readFileSync('index.html','utf8'),api=fs.readFileSync('worker/api.js','utf8').replace(/^import[^\n]*\n/, '').replace('export async function api','async function api');
fs.writeFileSync('dist/server/index.js',materials+'\n'+api+'\nconst HTML='+JSON.stringify(html)+';\nexport default {fetch(req,env){if(new URL(req.url).pathname.startsWith("/api/"))return api(req,env);return new Response(HTML,{headers:{"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"}})}};');
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
