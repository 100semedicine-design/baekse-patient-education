import { clinicMaterials } from './clinic-materials.js';
const clinicById = new Map(clinicMaterials.map(item => [item.id, item]));
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function api(req,env){
 const u=new URL(req.url), p=u.pathname;
 if(!req.headers.get('oai-authenticated-user-id'))return json({error:'로그인이 필요합니다.'},401);
 if(!env.BUCKET)return json({error:'저장소 연결을 확인해 주세요.'},503);
 if(req.method!=='GET'&&req.headers.get('origin')!==u.origin)return json({error:'잘못된 요청입니다.'},403);
 const user=encodeURIComponent(req.headers.get('oai-authenticated-user-id')),base='users/'+user+'/';
 try {
 if(p==='/api/items'&&req.method==='GET'){
 let objects=[],cursor;do{const page=await env.BUCKET.list({prefix:base+'items/',cursor});objects.push(...page.objects);cursor=page.truncated?page.cursor:undefined;}while(cursor);
 const items=(await Promise.all(objects.map(async x=>{const o=await env.BUCKET.get(x.key);return o?o.json():null}))).filter(Boolean);const byId=new Map(clinicById);
 for(const item of items){if(item.deleted)byId.delete(item.id);else byId.set(item.id,item);}
 return json([...byId.values()].sort((a,b)=>b.updated.localeCompare(a.updated)));
 }
 const match=p.match(/^\/api\/items\/([a-zA-Z0-9-]+)$/);
 if(match&&req.method==='DELETE'){const key=base+'items/'+match[1];const old=await env.BUCKET.get(key);if(old){const x=await old.json();if(x.file)await env.BUCKET.delete(base+'files/'+x.file);}if(clinicById.has(match[1]))await env.BUCKET.put(key,JSON.stringify({id:match[1],deleted:true}));else await env.BUCKET.delete(key);return json({ok:true});}
 if(p==='/api/items'&&req.method==='POST'){
 if(Number(req.headers.get('content-length'))>16*1024*1024)return json({error:'첨부파일은 15MB 이하로 등록해 주세요.'},413);
 const form=await req.formData(),raw=form.get('item');if(typeof raw!=='string'||raw.length>150000)return json({error:'자료가 너무 큽니다.'},400);
 const x=JSON.parse(raw);if(!x.title?.trim()||x.title.length>150||!['식단','운동','논문','생활습관','기타'].includes(x.category)||!['검토 전','사용 가능'].includes(x.status))return json({error:'제목과 분류를 확인해 주세요.'},400);
 if(x.url&&!/^https?:\/\//i.test(x.url))return json({error:'http 또는 https 링크만 등록할 수 있습니다.'},400);
 const id=x.id&&/^[a-zA-Z0-9-]+$/.test(x.id)?x.id:crypto.randomUUID();const prior=await env.BUCKET.get(base+'items/'+id),old=prior?await prior.json():clinicById.get(id)||{};
 const item={id,title:x.title.trim(),category:x.category,status:x.status,content:String(x.content||'').slice(0,100000),url:String(x.url||'').slice(0,3000),tags:String(x.tags||'').slice(0,500),favorite:!!x.favorite,updated:new Date().toISOString(),created:old.created||new Date().toISOString(),file:old.file||null,fileName:old.fileName||null};
 const f=form.get('file');if(f&&typeof f!=='string'&&f.size){if(f.size>15*1024*1024)return json({error:'첨부파일은 15MB 이하로 등록해 주세요.'},413);if(!['application/pdf','image/png','image/jpeg','image/webp'].includes(f.type))return json({error:'PDF, PNG, JPG, WebP만 첨부할 수 있습니다.'},400);item.file=crypto.randomUUID();item.fileName=f.name;await env.BUCKET.put(base+'files/'+item.file,f.stream(),{httpMetadata:{contentType:f.type}});}
 await env.BUCKET.put(base+'items/'+id,JSON.stringify(item));if(old.file&&old.file!==item.file)await env.BUCKET.delete(base+'files/'+old.file);return json(item);
 }
 const fm=p.match(/^\/api\/files\/([a-zA-Z0-9-]+)$/);if(fm&&req.method==='GET'){const f=await env.BUCKET.get(base+'files/'+fm[1]);if(!f)return json({error:'파일이 없습니다.'},404);return new Response(f.body,{headers:{'Content-Type':f.httpMetadata?.contentType||'application/octet-stream','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
 return json({error:'요청을 찾을 수 없습니다.'},404);
 }catch(e){return json({error:'저장하거나 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'},500)}
}
