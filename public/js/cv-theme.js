/* FINNIE — shared seasonal CV artwork, independent of candidate data. */
(function(){'use strict';
 let current={active:'default',templates:[]},image=null;
 async function prepare(data){const item=data.templates.find(t=>t.id===data.active);let image=null;if(item||data.active==='christmas'){if(!item&&!data.original)throw Error('Chưa tải ảnh Giáng sinh gốc.');image=new Image();image.src=item?item.image:data.original;await window.FinnieImageCV.readyImage(image);}return {active:data.active,image};}
 async function apply(data){const next=await prepare(data);current=data;image=next.image;}
 async function refresh(){const r=await fetch('/api/cv-theme',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('Không tải được mẫu CV.');await apply(await r.json());}
 const ready=Promise.resolve().then(refresh).catch(()=>{current={active:'default',templates:[]};image=null;});
 window.FinnieCVTheme={ready,refresh,apply,prepare,get active(){return current.active;},get image(){return image;}};
})();
