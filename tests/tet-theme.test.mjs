import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {tetAsset,TET_URL,TET_SHA256} from '../src/tet-asset.mjs';
import {cvTheme} from '../src/cv-theme.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('Tet original 2K bytes and route',async()=>{
 const parts=Array.from({length:16},(_,i)=>read('public/assets/template/tet/part-'+String(i).padStart(2,'0')+'.bin'));
 const png=Buffer.concat(parts);assert.equal(png.length,5433255);assert.equal(createHash('sha256').update(png).digest('hex'),TET_SHA256);
 assert.equal(png.readUInt32BE(16),2048);assert.equal(png.readUInt32BE(20),2559);
 const env={ASSETS:{fetch:async req=>new Response(parts[Number(new URL(req.url).pathname.match(/part-(\d+)/)[1])])}};
 const r=await tetAsset(new Request('https://example.test'+TET_URL),env);assert.deepEqual(Buffer.from(await r.arrayBuffer()),png);
});
test('Tet activation preserves existing options and requires admin',async()=>{
 let saved;const env={CV_BUCKET:{put:async(k,v)=>{saved=JSON.parse(v)}}};
 for(const active of ['tet','christmas','default']){const req=new Request('https://example.test/api/cv-theme',{method:'PUT',body:JSON.stringify({active,templates:[]})});await cvTheme(req,env,async()=>{});assert.equal(saved.active,active);}
 await assert.rejects(cvTheme(new Request('https://example.test/api/cv-theme',{method:'PUT',body:'{}'}),env,async()=>{throw Error('unauthorized')}),/unauthorized/);
});
test('Three built-in theme options, separate renderer and motion',()=>{
 const html=read('public/admin.html').toString();for(const id of ['default','christmas','tet'])assert.match(html,new RegExp('data-theme-choice="'+id+'"'));
 const source=read('public/js/image-export.js').toString();assert.match(source,/active==='tet'&&theme.image/);assert.match(source,/active==='christmas'&&theme.image/);
 assert.match(read('public/js/tet-original.js').toString(),/clip\(new Path2D\(opening\)\)/);
 assert.match(read('public/js/christmas-motion.js').toString(),/tet-animated/);
});

test('Tet keeps the original portrait geometry fixed when personal fields expand',()=>{
 const window={},draws=[],image={naturalWidth:2048,naturalHeight:2559},photo={naturalWidth:400,naturalHeight:500};
 const c=new Proxy({measureText(t){return {width:[...String(t)].length*7};},createLinearGradient(){return {addColorStop(){}};},drawImage(...a){draws.push(a);}},{get(o,k){return k in o?o[k]:()=>{};}});
 const canvas={width:0,height:0,getContext:()=>c};
 runInNewContext(read('public/js/tet-original.js').toString(),{window,Path2D:class{}});
 const renderer=window.FinnieTetOriginal;
 function render(values){draws.length=0;const m={values,experiences:[],languages:[]};const q=renderer.render(canvas,m,photo,1,true,image);const r=renderer.render(canvas,m,photo,1,false,image);assert.equal(q.height,r.height);return {height:r.height,photo:draws.find(a=>a[0]===photo).slice(1),left:draws.find(a=>a[0]===image&&a[5]===0&&a[6]===150).slice(1)};}
 const initial=render({fullname:'NGUYỄN VĂN A',folk:'Kinh'});
 const empty=render({fullname:'NGUYỄN VĂN A',folk:''});
 const long=render({fullname:'NGUYỄN '.repeat(100),folk:'Ra Glai',address:'Địa chỉ thử nghiệm '.repeat(30)});
 assert.equal(initial.height,empty.height);assert.ok(long.height>initial.height);
 assert.deepEqual(initial.photo,empty.photo);assert.deepEqual(initial.photo,long.photo);
 assert.deepEqual(initial.left,long.left);
});
