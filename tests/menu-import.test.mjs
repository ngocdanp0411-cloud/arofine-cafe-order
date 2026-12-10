import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDatabase} from '../scripts/local-db.mjs';
import {handleRequest} from '../server/index.mjs';
import {importThaiyenMenu,thaiyenCatalog} from '../server/menu-import.mjs';
import {validateProduct} from '../server/domain.mjs';
async function setup(t){
 const DB=createDatabase();t.after(()=>DB.close());
 const env={DB,ADMIN_EMAILS:'owner@arofine.test'};
 const call=async(path,{method='GET',body,who='owner'}={})=>{
  const headers={'content-type':'application/json','x-arofine-client':'1',origin:'https://arofine.test'};
  if(who){headers['oai-authenticated-user-id']=who;headers['oai-authenticated-user-email']=who+'@arofine.test';}
  const r=await handleRequest(new Request('https://arofine.test'+path,{method,headers,...(body?{body:JSON.stringify(body)}:{})}),env,{});return {status:r.status,data:await r.json()};
 };
 await call('/api/admin/bootstrap',{method:'POST',body:{}});
 return {DB,call};
}
const route='/api/admin/menu-imports/thaiyen',confirm={confirmSource:'thaiyen-2026-11-20'};
test('reference import is admin-only, requires explicit source and refuses live mode',async t=>{
 const {DB,call}=await setup(t);
 assert.equal((await call(route,{method:'POST',body:confirm,who:null})).status,401);
 assert.equal((await call(route,{method:'POST',body:confirm,who:'customer'})).status,403);
 assert.equal((await call(route,{method:'POST',body:{confirmSource:'wrong'}})).status,422);
 DB.sqlite.prepare("UPDATE settings SET value='false' WHERE key='demo_mode'").run();
 assert.equal((await call(route,{method:'POST',body:confirm})).status,409);
 assert.equal(DB.sqlite.prepare('SELECT count(*) n FROM products').get().n,3);
});
test('34 menu entries import atomically, preserve settings and reruns keep owner edits',async t=>{
 const {DB,call}=await setup(t);const before=DB.sqlite.prepare('SELECT * FROM settings ORDER BY key').all();
 const first=await call(route,{method:'POST',body:confirm});assert.equal(first.status,200);assert.equal(first.data.imported,34);assert.equal(first.data.archivedSamples,3);
 let menu=(await call('/api/menu')).data.products;assert.equal(menu.length,34);assert.ok(menu.every(p=>p.isDemo));
 assert.deepEqual(DB.sqlite.prepare('SELECT * FROM settings ORDER BY key').all(),before);
 const sapa=menu.find(p=>p.id==='thaiyen-sapa');assert.equal(sapa.priceM,55000);assert.equal(sapa.priceL,99000);
 const changed=await call('/api/admin/products/'+sapa.id,{method:'PATCH',body:{...sapa,name:'Tên chủ quán đã sửa',priceM:58000}});assert.equal(changed.status,200);
 const second=await call(route,{method:'POST',body:confirm});assert.equal(second.data.imported,0);assert.equal(second.data.archivedSamples,0);
 menu=(await call('/api/menu')).data.products;assert.equal(menu.length,34);assert.equal(menu.find(p=>p.id===sapa.id).name,'Tên chủ quán đã sửa');assert.equal(menu.find(p=>p.id===sapa.id).priceM,58000);
 assert.equal(DB.sqlite.prepare('SELECT count(*) n FROM orders').get().n,0);
});
test('a failed import transaction leaves all samples and no partial menu',async t=>{
 const {DB}=await setup(t);
 const broken={...DB,batch:statements=>DB.batch([...statements,DB.prepare("INSERT INTO settings(key,value) VALUES ('demo_mode','true')")])};
 await assert.rejects(importThaiyenMenu(broken));
 assert.equal(DB.sqlite.prepare('SELECT count(*) n FROM products WHERE active=1').get().n,3);
 assert.equal(DB.sqlite.prepare("SELECT count(*) n FROM products WHERE id LIKE 'thaiyen-%'").get().n,0);
});
test('single-size products price correctly and unavailable sizes are rejected server-side',async t=>{
 const {call}=await setup(t);await call(route,{method:'POST',body:confirm});
 const products=(await call('/api/menu')).data.products;
 const payload=(p,size)=>({customerName:'Test',phone:'0900000000',fulfillment:'pickup',items:[{productId:p.id,productVersion:p.version,size,sugar:'regular',quantity:1,extras:[]}]});
 for(const [id,size,price]of [['thaiyen-katina','M',65000],['thaiyen-coco-matcha','L',75000],['thaiyen-v60','L',80000]]){
  const p=products.find(p=>p.id===id);assert.deepEqual(p.availableSizes,[size]);
  const ok=await call('/api/checkout/preview',{method:'POST',body:payload(p,size),who:null});assert.equal(ok.status,200);assert.equal(ok.data.preview.total,price);
  const bad=await call('/api/checkout/preview',{method:'POST',body:payload(p,size==='M'?'L':'M'),who:null});assert.equal(bad.status,409);
 }
 const other=products.find(p=>p.id==='thaiyen-socola');
 const edited=await call('/api/admin/products/'+other.id,{method:'PATCH',body:{...other,availableSizes:['L'],priceL:96000}});assert.equal(edited.status,200);assert.deepEqual(edited.data.product.availableSizes,['L']);assert.equal(edited.data.product.priceL,96000);assert.equal(edited.data.product.category,'other');
 for(const sizes of [[],['M','M'],['XL'],null])assert.throws(()=>validateProduct({...other,availableSizes:sizes}),/size/);
 const legacy={...edited.data.product,name:'Socola đã sửa'};delete legacy.availableSizes;
 const legacySave=await call('/api/admin/products/'+other.id,{method:'PATCH',body:legacy});assert.equal(legacySave.status,200);assert.deepEqual(legacySave.data.product.availableSizes,['L']);
 assert.equal(thaiyenCatalog.products.filter(p=>p.availableSizes.length===1).length,9);
});
