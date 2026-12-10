// Maintenance credentials come through hidden stdin only; no secret is persisted.
import readline from 'node:readline';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const manifest=JSON.parse(await fs.readFile('data/thaiyen-image-sources.json','utf8'));
const catalog=JSON.parse(await fs.readFile('data/thaiyen-menu-2026-11-20.json','utf8'));
const checkpoint='.local/thaiyen-image-uploads.json';
await fs.mkdir('.local',{recursive:true});
let uploads={};try{uploads=JSON.parse(await fs.readFile(checkpoint,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const rl=readline.createInterface({input:process.stdin,terminal:false});
console.log('Ready for Site maintenance credential JSON on hidden stdin.');
rl.once('line',async line=>{let secret='';try{
 const credential=JSON.parse(line);secret=credential.serviceKey;
 const origin='https://arofine-homepage-ab-review.kh-ng-gian-l-8919.chatgpt.site';
 const headers={'OAI-Sites-Authorization':'Bearer '+credential.gate,'x-arofine-service-key':secret,'x-arofine-client':'1',origin};
 const request=async(path,{method='GET',body,multipart=false}={})=>{
  const r=await fetch(origin+path,{method,headers:{...headers,...(multipart?{}:{'content-type':'application/json'})},redirect:'error',...(body?{body:multipart?body:JSON.stringify(body)}:{})});
  const data=await r.json();if(!r.ok)throw Error(path+' HTTP '+r.status+' '+(data.error??''));return data;
 };
 const before=await request('/api/menu'),content=await request('/api/content');
 const products=(await request('/api/admin/products')).products;
 assert.equal(before.settings.demo_mode,true,'Expected reference menu in demo mode');
 // Validate all mappings/files/targets before the first mutation.
 for(const entry of manifest.entries){assert.ok(products.some(p=>p.id===entry.productId),'Missing target '+entry.productId);const bytes=await fs.readFile(entry.localFile);assert.ok(sha(bytes)===entry.sha256,'Source bytes changed '+entry.productId);}
 let updated=0;
 for(const entry of manifest.entries){
  let product=products.find(p=>p.id===entry.productId);
  const bytes=await fs.readFile(entry.localFile);
  if(uploads[entry.productId]?.sha256!==entry.sha256){
   const form=new FormData();form.append('file',new Blob([bytes],{type:entry.mime}),entry.productId+'.png');
   const result=await request('/api/admin/media',{method:'POST',body:form,multipart:true});
   uploads[entry.productId]={url:result.image.url,sha256:entry.sha256};
   await fs.writeFile(checkpoint,JSON.stringify(uploads,null,2)+'\n');
  }
  const localUrl=uploads[entry.productId].url;
  const name=catalog.products.find(p=>p.id===entry.productId).name;
  if(product.imageUrl!==localUrl||product.name!==name){
   const saved=await request('/api/admin/products/'+product.id,{method:'PATCH',body:{...product,name,imageUrl:localUrl}});product=saved.product;updated++;
  }
  const r=await fetch(origin+product.imageUrl,{headers:{'OAI-Sites-Authorization':headers['OAI-Sites-Authorization']},redirect:'error'});
  assert.equal(r.status,200,'Uploaded image responds');assert.ok(sha(Buffer.from(await r.arrayBuffer()))===entry.sha256,'Uploaded bytes match source '+entry.productId);
  console.log(JSON.stringify({verified:entry.productId}));
 }
 const after=await request('/api/menu');assert.equal(after.products.length,before.products.length);
 for(const p of before.products){const current=after.products.find(x=>x.id===p.id);for(const k of ['priceM','priceL','availableSizes','extras','active','isDemo','category'])assert.ok(JSON.stringify(current[k])===JSON.stringify(p[k]),'Preserve '+p.id+' '+k);}
 assert.ok(JSON.stringify(after.settings)===JSON.stringify(before.settings),'Settings preserved');assert.ok(JSON.stringify(content)===JSON.stringify(await request('/api/content')),'CMS preserved');
 const report={updated,photosVerified:manifest.entries.length,totalMenuItems:after.products.length,missing:manifest.missing,pricesSizesSettingsAndCmsPreserved:true,verifiedAt:new Date().toISOString()};
 await fs.writeFile('.local/thaiyen-photo-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}catch(e){console.error(String(e.message).replaceAll(secret||'__none__','[redacted]'));process.exitCode=1}finally{rl.close()}});
