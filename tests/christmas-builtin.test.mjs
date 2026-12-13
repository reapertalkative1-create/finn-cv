import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {christmasAsset,CHRISTMAS_URL,CHRISTMAS_SHA256} from '../src/christmas-asset.mjs';
import {cvTheme} from '../src/cv-theme.mjs';
const parts=Array.from({length:15},(_,i)=>readFileSync(new URL('../public/assets/template/christmas/part-'+String(i).padStart(2,'0')+'.bin',import.meta.url)));
test('Built-in Christmas PNG matches original file bytes and dimensions',async()=>{
 const png=Buffer.concat(parts);assert.equal(png.length,5276554);assert.equal(createHash('sha256').update(png).digest('hex'),CHRISTMAS_SHA256);assert.equal(png.readUInt32BE(16),2048);assert.equal(png.readUInt32BE(20),2559);
 const env={ASSETS:{fetch:async req=>new Response(parts[Number(new URL(req.url).pathname.match(/part-(\d+)/)[1])])}};const r=await christmasAsset(new Request('https://example.test'+CHRISTMAS_URL),env);assert.equal(r.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),png);
 const cached=await christmasAsset(new Request('https://example.test'+CHRISTMAS_URL,{headers:{'If-None-Match':r.headers.get('etag')}}),env);assert.equal(cached.status,304);
});
test('Admin can activate built-in Christmas without uploading any image',async()=>{
 let saved;const env={CV_BUCKET:{put:async(k,v)=>{saved=JSON.parse(v);}}};
 const result=await cvTheme(new Request('https://example.test/api/cv-theme',{method:'PUT',body:JSON.stringify({active:'christmas',templates:[]})}),env,async()=>{});
 assert.equal(saved.active,'christmas');assert.equal(result.original,'');
 const req=new Request('https://example.test/api/cv-theme',{method:'PUT',body:JSON.stringify({active:'default',templates:[]})});await assert.rejects(cvTheme(req,env,async()=>{throw Error('unauthorized');}),/unauthorized/);
});
test('Admin has no original upload control and uses the built-in preview',()=>{
 const html=readFileSync(new URL('../public/admin.html',import.meta.url),'utf8');const section=html.match(/<section class="admin-card" id="cvThemeManager"[\s\S]*?<\/section>/)[0];assert.match(section,/data-original-preview/);assert.doesNotMatch(section,/type="file"|data-upload|data-original-file/);
});

test('Christmas preview uses the seasonal empty portrait only when no real photo exists',()=>{
 const source=readFileSync(new URL('../public/js/christmas-original.js',import.meta.url),'utf8');
 const theme=readFileSync(new URL('../public/js/cv-theme.js',import.meta.url),'utf8');
 const icon=readFileSync(new URL('../public/assets/template/avatar-noel.webp',import.meta.url));
 assert.equal(icon.subarray(0,4).toString(),'RIFF');
 assert.equal(icon.subarray(8,12).toString(),'WEBP');
 assert.match(source,/if\(avatar\?\.naturalWidth\)[\s\S]*?else drawEmptyPortrait\(c,personalExtra\);/);
 assert.match(theme,/if\(data\.active==='christmas'\)\{\[image\]=await Promise\.all\(\[christmasImage\(\),window\.FinnieChristmasOriginal\?\.preparePortrait\(\)\]/);
 assert.match(source,/img\.src='\/assets\/template\/avatar-noel\.webp'/);
});

test('Christmas empty portrait preserves foreground and follows the stretched template',()=>{
 const source=readFileSync(new URL('../public/js/christmas-original.js',import.meta.url),'utf8');
 assert.match(source,/p\.clip\(new Path2D\(portraitOpening\)\)/);
 assert.match(source,/c\.drawImage\(emptyPortraitLayer,0,600,800,800,0,300,400,400\+extra\)/);
 assert.match(source,/else drawEmptyPortrait\(c,personalExtra\);/);
 assert.doesNotMatch(source,/else if\(drawEmptyPortrait[^\n]*crop\(/);
});
