(()=>{'use strict';
 const header=document.querySelector('.cv-editor .pu-header'),brand=header?.querySelector('a.flex');if(!header||!brand)return;
 const root=new URL('./',document.currentScript.src),ns='http://www.w3.org/2000/svg';
 const make=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
 const boot=window.FinnieHeaderBoot;
 const finish=()=>boot?.finish();
 let loaded=false,loading=false,attempted=false;
 async function load(){if(loaded||loading||attempted||boot?.expired||!document.body.classList.contains('christmas-editor'))return;loading=true;attempted=true;
 try{const response=await fetch(new URL('layers.json',root));if(!response.ok)throw Error('Header assets unavailable');const manifest=await response.json();if(manifest.layers.length!==103||manifest.width!==2560||manifest.height!==139)throw Error('Invalid header manifest');
 const scene=make('svg',{class:'nh103-scene',viewBox:'0 0 2560 139',preserveAspectRatio:'none','aria-hidden':'true'}),logo=make('svg',{class:'nh103-logo',viewBox:'200 0 380 139','aria-hidden':'true'});
 const pending=[];
 for(const [i,l] of manifest.layers.entries()){
  if(!/^layers\/[\w-]+\.svg$/.test(l.file))throw Error('Invalid asset path');
  const url=new URL(l.file,root).href;
  // Original button art is archived; real HTML controls remain clickable and dynamic.
  if(i>=93&&i<=95)continue;
  const target=i>=96?logo:scene;
  const g=make('g',{class:'nh103-layer nh103-'+l.animation,'data-layer':l.name});
  g.style.setProperty('--period',(4+i%7*.6)+'s');g.style.setProperty('--delay',(-i*.37%6)+'s');g.style.transformOrigin=l.origin[0]+'px '+l.origin[1]+'px';
  const image=make('image',{href:url,width:2560,height:139});g.append(image);target.append(g);
  // Original artwork for each word is revealed in sequential clipped slices.
  if(i===98||i===99){const count=9;g.replaceChildren();for(let n=0;n<count;n++){const part=make('svg',{x:l.x+l.w*n/count,y:l.y,width:l.w/count,height:l.h,viewBox:`${l.x+l.w*n/count} ${l.y} ${l.w/count} ${l.h}`,class:'nh103-letter'});part.style.setProperty('--letter',n);part.append(make('image',{href:url,width:2560,height:139}));g.append(part);}}
  pending.push(new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src=url;}));
 }
 await Promise.all(pending);
 if(boot?.expired)return; // Do not replace a fallback after the startup deadline.
 header.prepend(scene);brand.prepend(logo);header.classList.add('nh103-ready');loaded=true;finish();
 }catch(e){console.warn('FINNIE header: original artwork unavailable; existing header retained.',e);finish();}finally{loading=false;}}
 new MutationObserver(load).observe(document.body,{attributes:true,attributeFilter:['class']});
 const theme=window.FinnieCVTheme;
 if(theme?.ready){Promise.resolve(theme.ready).then(()=>{if(theme.active==='christmas')load();else finish();},finish);}else finish();
 load();
})();
