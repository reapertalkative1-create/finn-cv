/* FINNIE — Christmas ocean animation for the live preview only. */
(function(){'use strict';
 const paper=document.getElementById('capture-cv'),wrap=document.getElementById('paperWrap'),toggle=document.getElementById('christmasMotionToggle');
 if(!paper||!wrap||!toggle)return;
 const scroller=wrap.parentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 640px)');
 const layer=document.createElement('div');layer.className='christmas-motion';layer.hidden=true;layer.setAttribute('aria-hidden','true');wrap.appendChild(layer);
 let enabled=true,inView=true,populated=false,frame=0;
 const make=(className,vars={})=>{const el=document.createElement('i');el.className=className;for(const [key,value] of Object.entries(vars))el.style.setProperty('--'+key,value);layer.appendChild(el);};
 function populate(){
   if(populated)return;populated=true;
   make('cm-rays');make('cm-halo');
   const compact=small.matches,n=compact?10:18;
   for(let i=0;i<n;i++){
     const side=i%2,x=side?94+(i%3)*1.5:1+(i%3)*1.5;
     make('cm-bubble',{x:x+'%',y:(6+(i*37)%91)+'%',size:(6+(i*7)%11)+'px',duration:(8+(i*3)%7)+'s',delay:(-i*1.73)+'s',sway:((side?-1:1)*(5+i%5*3))+'px'});
   }
   for(let i=0;i<(compact?7:12);i++){
     const x=i<4?12+i*24:(i%2?96:2);
     make('cm-snow',{x:x+'%',y:(i<4?2+(i%2)*3:8+(i*29)%82)+'%',size:(2+i%3)+'px',duration:(9+i%5)+'s',delay:(-i*2.3)+'s',sway:((i%2?1:-1)*12)+'px'});
   }
   const points=[[5,4],[24,2],[76,3],[96,11],[3,24],[97,35],[2,51],[97,64],[3,80],[96,87],[24,96],[49,97],[75,95]];
   for(const [i,[x,y]] of points.entries()){
     if(compact&&i%2)continue;
     make('cm-glint',{x:x+'%',y:y+'%',size:(8+i%3*4)+'px',duration:(4+i%4)+'s',delay:(-i*.83)+'s',glow:i%3===0?'#ffe29b':'#e7faff'});
   }
 }
 function update(){
   frame=0;
   const christmas=window.FinnieCVTheme?.active==='christmas',allow=christmas&&!reduced.matches;
   toggle.hidden=!allow;
   toggle.setAttribute('aria-pressed',String(enabled));
   toggle.textContent=enabled?'Hiệu ứng: Bật':'Hiệu ứng: Tắt';
   scroller.classList.toggle('christmas-water',christmas);
   const w=paper.offsetWidth,h=paper.offsetHeight,show=allow&&enabled&&w>0&&h>0&&paper.height>200;
   layer.hidden=!show;
   if(show){populate();layer.style.left=paper.offsetLeft+'px';layer.style.top=paper.offsetTop+'px';layer.style.width=w+'px';layer.style.height=h+'px';}
   layer.toggleAttribute('data-paused',!show||!inView||document.hidden);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update);}
 toggle.addEventListener('click',()=>{enabled=!enabled;schedule();});
 for(const e of ['resize','cv-preview-rendered','cv-view-changed'])window.addEventListener(e,schedule);
 document.addEventListener('visibilitychange',schedule);
 const listen=(mq,fn)=>{if(mq.addEventListener)mq.addEventListener('change',fn);else mq.addListener?.(fn);};
 listen(reduced,schedule);listen(small,()=>{layer.replaceChildren();populated=false;schedule();});
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(schedule);observer.observe(paper);observer.observe(wrap);}
 if(typeof IntersectionObserver!=='undefined'){const observer=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??true;schedule();});observer.observe(paper);}
 window.FinnieCVTheme?.ready?.then(schedule,schedule);schedule();
})();
