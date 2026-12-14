import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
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

const source=readFileSync(new URL('../public/js/christmas-original.js',import.meta.url),'utf8');
async function portraitHarness(){
 const calls=[],window={};
 const placeholder={naturalWidth:300,naturalHeight:400};
 class MockImage{constructor(){return placeholder;}}
 Object.defineProperty(placeholder,'src',{set(){this.onload();}});
 class MockPath{constructor(path){this.path=path;}}
 runInNewContext(source,{window,Image:MockImage,Path2D:MockPath});
 await window.FinnieChristmasOriginal.preparePortrait();
 const background={naturalWidth:1101,naturalHeight:1376},portrait={naturalWidth:300,naturalHeight:400};
 const base={};
 let stack=0;
 const ctx={measureText:t=>({width:t.length*10}),createLinearGradient:()=>({addColorStop(){}}),
 save(){stack++;calls.push(['save']);},restore(){stack--;calls.push(['restore']);},
 clip(p){calls.push(['clip',p?.path]);},rect(...a){calls.push(['rect',...a]);},beginPath(){},
 scale(...a){calls.push(['scale',...a]);},translate(...a){calls.push(['translate',...a]);},
 getTransform(){return base;},setTransform(t){assert.equal(t,base);calls.push(['resetTransform']);},
 drawImage(...a){calls.push(['draw',...a]);},fillRect(){},fillText(){}};
 const canvas={getContext:()=>ctx};
 function render(avatar,extra,scale=1){calls.length=0;stack=0;
  window.FinnieChristmasOriginal.render(canvas,{values:extra?{gender:'Nam'}:{}},avatar,scale,false,background);
  assert.equal(stack,0);return calls.slice();}
 return {render,portrait,placeholder,background};
}
test('Christmas preview selects real photo over seasonal placeholder',async()=>{
 const theme=readFileSync(new URL('../public/js/cv-theme.js',import.meta.url),'utf8');
 const icon=readFileSync(new URL('../public/assets/template/avatar-noel.webp',import.meta.url));
 assert.equal(icon.subarray(0,4).toString(),'RIFF');
 assert.equal(icon.subarray(8,12).toString(),'WEBP');
 assert.match(theme,/if\(data\.active==='christmas'\)\{\[image\]=await Promise\.all\(\[christmasImage\(\),window\.FinnieChristmasOriginal\?\.preparePortrait\(\)\]/);
 assert.match(source,/img\.src='\/assets\/template\/avatar-noel\.webp'/);
 const {render,portrait,placeholder}=await portraitHarness();
 for(const [input,expected] of [[portrait,portrait],[null,placeholder],[{naturalWidth:300,naturalHeight:0},placeholder]]){
  const calls=render(input,false);const photos=calls.filter(c=>c[0]==='draw'&&(c[1]===portrait||c[1]===placeholder));
  assert.equal(photos.length,1);assert.equal(photos[0][1],expected);
  assert.ok(calls.findIndex(c=>c[0]==='clip'&&c[1]?.startsWith('M 48 334'))<calls.indexOf(photos[0]));
  assert.ok(calls.some(c=>c[0]==='clip'&&c[1]?.startsWith('M 48 334')));
 }
});
test('Christmas portrait clips both vertical slices without distorting the image or repainting mascot',async()=>{
 const {render,portrait,placeholder,background}=await portraitHarness();
 for(const input of [portrait,null])for(const scale of [1,2,4]){
  const expected=input||placeholder,calls=render(input,true,scale),photos=calls.filter(c=>c[0]==='draw'&&c[1]===expected);
  assert.equal(photos.length,2);assert.deepEqual(photos[0],photos[1]);
  assert.ok(Math.abs(photos[0][4]/photos[0][5]-expected.naturalWidth/expected.naturalHeight)<1e-10);
  assert.equal(calls.filter(c=>c[0]==='clip'&&c[1]?.startsWith('M 48 334')).length,2);
  assert.ok(calls.some(c=>c[0]==='rect'&&c[1]===0&&c[2]===300&&c[4]===469));
  assert.ok(calls.some(c=>c[0]==='scale'&&c[1]===1&&c[2]===469/400));
  assert.ok(calls.findIndex(c=>c[0]==='resetTransform')<calls.indexOf(photos[1]));
  assert.ok(!calls.slice(calls.indexOf(photos[0])+1).some(c=>c[0]==='draw'&&c[1]===background&&c[6]<400&&c[7]<769));
 }
});

test('Christmas overlay ships the supplied self-contained SVG and loads it before rendering',async()=>{
 const asset=readFileSync(new URL('../public/assets/template/noel-portrait-frame.svg',import.meta.url),'utf8');
 const embedded=asset.match(/href="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
 assert.ok(embedded);const bytes=Buffer.from(embedded[1],'base64');
 assert.equal(bytes.length,240064);assert.equal(bytes.subarray(0,4).toString(),'RIFF');
 assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 assert.match(asset,/viewBox="0 0 1105 1424"/);
 const helper=readFileSync(new URL('../public/js/christmas-portrait-frame.js',import.meta.url),'utf8');
 let requested;const window={};
 class MockImage{naturalWidth=1105;naturalHeight=1424;set src(v){requested=v;this.onload();}}
 runInNewContext(helper,{window,Image:MockImage});
 assert.equal(await window.FinnieChristmasPortraitFrame.prepare(),true);
 assert.equal(requested,'/assets/template/noel-portrait-frame.svg');
 for(const page of ['index.html','admin.html']){
  const html=readFileSync(new URL('../public/'+page,import.meta.url),'utf8');
  const pos=html.indexOf('js/christmas-portrait-frame.js?rev=seamless-4');
  assert.ok(pos>=0&&pos<html.indexOf('js/christmas-original.js?rev=noel-frame-svg-2'));
 }
});

test('Christmas overlay draws portrait once and composites contiguous integer rows',async()=>{
 const helper=readFileSync(new URL('../public/js/christmas-portrait-frame.js',import.meta.url),'utf8');
 const window={},frame={naturalWidth:1105,naturalHeight:1424},photo={naturalWidth:300,naturalHeight:400};
 class MockImage{constructor(){return frame;}}
 Object.defineProperty(frame,'src',{set(){this.onload();}});
 class MockPath{constructor(path){this.path=path;}}
 const layers=[];
 const document={createElement(){const calls=[];const canvas={calls,getContext:()=>({drawImage(...a){calls.push(a);}})};layers.push(canvas);return canvas;}};
 runInNewContext(helper,{window,Image:MockImage,Path2D:MockPath,document});
 assert.equal(await window.FinnieChristmasPortraitFrame.prepare(),true);
 for(const extra of [0,69,207])for(const scale of [1,2,4])for(const input of [photo,null]){
  const calls=[],rects=[],paths=[];let depth=0;
  const t={a:scale*1024/1101,d:scale*1024/1101,b:0,c:0,e:0,f:0};
  const c={getTransform:()=>t,save(){depth++;},restore(){depth--;},beginPath(){},rect(...a){rects.push(a);},clip(p){if(p)paths.push(p.path);},createLinearGradient:()=>({addColorStop(){}}),fillRect(){},drawImage(...a){calls.push(a);}};
  assert.equal(window.FinnieChristmasPortraitFrame.draw(c,input,extra),true);
  assert.equal(depth,0);assert.deepEqual(rects[0],[0,208,410,492+extra]);
  const layer=layers.at(-1),overlay=calls.at(-1);
  assert.equal(overlay[0],layer);assert.equal(overlay[1],4);assert.equal(overlay[3],408);
  assert.equal(calls.length,input?2:1);assert.equal(paths.length,input?1:0);
  if(input){const p=calls[0];assert.equal(p[0],photo);assert.ok(Math.abs(p[3]/p[4]-.75)<1e-10);assert.match(paths[0],/^M .* Z$/);}
  const parts=layer.calls;assert.equal(parts.length,3);assert.equal(parts[0][6],0);
  for(let i=0;i<3;i++){assert.equal(parts[i][0],frame);assert.ok(Number.isInteger(parts[i][6]));assert.ok(Number.isInteger(parts[i][8]));if(i<2)assert.equal(parts[i][6]+parts[i][8],parts[i+1][6]);}
  assert.equal(parts[2][6]+parts[2][8],layer.height);
  const visibleBottom=overlay[2]+1343*(484/1343)+extra;
  assert.equal(visibleBottom,692+extra);
 }
});
