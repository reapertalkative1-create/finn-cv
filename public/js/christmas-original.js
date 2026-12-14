/* Original Christmas raster template; coordinates normalized to reference 1101 x 1376. */
(function(){'use strict';
 const bannerCache=new WeakMap();
 // Seasonal preview only. Never assign this image to the candidate's portrait input.
 let emptyPortrait=null, emptyPortraitPromise=null;
 function preparePortrait(){
   if(!emptyPortraitPromise){
     emptyPortraitPromise=new Promise(resolve=>{
       const img=new Image();
       img.onload=()=>{emptyPortrait=img;resolve();};
       img.onerror=()=>{emptyPortraitPromise=null;resolve();};
       img.src='/assets/template/avatar-noel.webp';
     });
   }
   return emptyPortraitPromise;
 }
 // The path traces the actual opening, excluding the ribbon, snow and foreground mascot.
 const portraitOpening='M 48 334 L 60 309 Q 91 296 119 285 L 128 299 L 131 275 Q 153 272 179 274 Q 202 282 222 273 Q 244 270 268 277 Q 295 279 315 274 Q 349 280 357 309 L 357 612 Q 356 645 329 656 L 286 661 Q 270 650 254 660 L 220 664 L 226 620 Q 227 614 218 615 L 191 620 L 205 608 Q 211 601 203 594 Q 196 588 187 603 L 184 606 L 190 585 Q 189 576 181 578 Q 176 579 174 590 L 169 608 L 163 610 Q 169 597 164 583 Q 161 570 144 562 Q 121 548 100 543 Q 86 534 69 536 Q 56 536 47 545 L 48 334 Z';
 // Preserve the original PNG artwork. Only the existing photo opening is editable.
 function openingPath(extra){
   if(!extra)return new Path2D(portraitOpening);
   const tokens=portraitOpening.match(/[MLQZ]|\d+(?:\.\d+)?/g);
   const points=[];let x=0,y=0,i=0;
   const mapY=v=>v<=300?v:300+(v-300)*(400+extra)/400;
   function add(nx,ny){
     if(points.length&&(y<300&&ny>300||y>300&&ny<300)){
       points.push('L '+(x+(nx-x)*(300-y)/(ny-y))+' 300');
     }
     points.push((points.length?'L ':'M ')+nx+' '+mapY(ny));x=nx;y=ny;
   }
   while(i<tokens.length){
     const op=tokens[i++];
     if(op==='M'||op==='L'){add(+tokens[i++],+tokens[i++]);}
     else if(op==='Q'){
       const ax=x,ay=y,cx=+tokens[i++],cy=+tokens[i++],bx=+tokens[i++],by=+tokens[i++];
       for(let n=1;n<=32;n++){const t=n/32,u=1-t;add(u*u*ax+2*u*t*cx+t*t*bx,u*u*ay+2*u*t*cy+t*t*by);}
     }else if(op==='Z')break;
   }
   return new Path2D(points.join(' ')+' Z');
 }
 function drawPortrait(c,photo,extra){
   if(!photo?.naturalWidth||!photo.naturalHeight)return;
   const x=45,y=272,w=315,h=394+extra;
   const r=Math.max(w/photo.naturalWidth,h/photo.naturalHeight),iw=photo.naturalWidth*r,ih=photo.naturalHeight*r;
   c.save();c.clip(openingPath(extra));
   c.drawImage(photo,x+(w-iw)/2,y+(h-ih)/2,iw,ih);c.restore();
 }
 function cleanBanner(image){
   if(bannerCache.has(image))return bannerCache.get(image);
   const x=320,y=136,w=470,h=75,q=2;
   const patch=document.createElement('canvas');patch.width=w*q;patch.height=h*q;
   const pc=patch.getContext('2d');pc.drawImage(image,x*image.naturalWidth/1101,y*image.naturalHeight/1376,w*image.naturalWidth/1101,h*image.naturalHeight/1376,0,0,w*q,h*q);
   const mask=document.createElement('canvas');mask.width=w*q;mask.height=h*q;const mc=mask.getContext('2d');
   const outline=[[323,149],[350,147],[389,144],[450,141],[472,138],[510,138],[540,139],[650,139],[710,138],[738,137],[753,145],[779,150],[781,205],[747,207],[730,199],[704,194],[678,198],[650,202],[470,202],[447,198],[420,195],[396,200],[382,209],[346,209],[325,206]];
   mc.filter='blur(3px)';mc.beginPath();outline.forEach(([px,py],i)=>i?mc.lineTo((px-x)*q,(py-y)*q):mc.moveTo((px-x)*q,(py-y)*q));mc.closePath();mc.fill();
   const pixels=pc.getImageData(0,0,w*q,h*q),a=pixels.data,m=mc.getImageData(0,0,w*q,h*q).data;
   const stops=[[136,140,22,43],[140,180,34,50],[145,226,46,55],[150,228,45,55],[155,222,39,53],[160,218,31,49],[165,215,24,46],[170,210,18,44],[175,205,12,42],[180,201,6,40],[185,197,2,37],[190,192,1,35],[195,190,1,32],[200,186,1,31],[205,194,2,34],[211,210,7,37]];
   for(let j=0;j<h*q;j++){
     const py=y+j/q;let k=0;while(k<stops.length-2&&py>stops[k+1][0])k++;const lo=stops[k],hi=stops[k+1],t=(py-lo[0])/(hi[0]-lo[0]);const rgb=lo.slice(1).map((v,i)=>v+(hi[i+1]-v)*t);
     for(let i=0;i<w*q;i++){
       const p=(j*w*q+i)*4;let alpha=m[p+3]/255;if(!alpha)continue;
       const r=a[p],g=a[p+1],b=a[p+2];if((py<141||py>199)&&(b>r*1.03||(g>200&&b>g*.94&&r<g*1.04)))continue;
       const falloff=((x+i/q-550)/235)**2;for(let c=0;c<3;c++)a[p+c]=Math.round(a[p+c]*(1-alpha)+(rgb[c]-[22,3,8][c]*falloff)*alpha);
     }
   }
   pc.putImageData(pixels,0,0);bannerCache.set(image,patch);return patch;
 }
 function drawBannerTitle(c,image,role){
   if(!role||role==='VỊ TRÍ ỨNG TUYỂN')return;
   c.save();c.drawImage(cleanBanner(image),320,136,470,75);
   let n=49;const font=()=>{c.font='900 '+n+'px "Nunito Sans", Arial, sans-serif';};font();while(n>12&&c.measureText(role).width>424){n--;font();}
   c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineCap='round';
   const x=552,y=174;
   c.strokeStyle='#650b0d';c.fillStyle='#650b0d';c.lineWidth=6;c.strokeText(role,x,y+3.5);c.fillText(role,x,y+3.5);
   c.strokeStyle='#a33c16';c.lineWidth=3.6;c.strokeText(role,x,y);
   const gold=c.createLinearGradient(0,y-n*.46,0,y+n*.46);gold.addColorStop(0,'#fffce0');gold.addColorStop(.36,'#fff0b0');gold.addColorStop(1,'#ffbf48');c.fillStyle=gold;c.fillText(role,x,y);
   c.strokeStyle='#ffdf83';c.lineWidth=.8;c.strokeText(role,x,y);c.restore();
 }
 function render(canvas,model,avatar,scale,measureOnly,image){
 const c=canvas.getContext('2d'),v=model.values,W=1024,k=W/1101;
 const s=x=>String(x??'').trim(),font=(n,b=800)=>{c.font=b+' '+n+'px "Nunito Sans", Arial, sans-serif';};
 function wrap(t,w,n){font(n);const out=[];for(const p of s(t).split(/\n/)){let l='';for(const ch of Array.from(p)){if(l&&c.measureText(l+ch).width>w){out.push(l.trim());l='';}l+=ch;}if(l.trim())out.push(l.trim());}return out;}
 const rows=[['HỌ VÀ TÊN',v.fullname],['NGÀY SINH',v.birthdate],['QUỐC TỊCH',v.country],['SỐ ĐIỆN THOẠI',v.phone],['ĐỊA CHỈ',v.address],['GIỚI TÍNH',v.gender],['DÂN TỘC',v.folk],['EMAIL / TELEGRAM',v.email]].filter((r,i)=>i<5||s(r[1]));
 const edu=[v.degree,v.school,[v.fromYear,v.toYear].filter(Boolean).join(' – '),v.major,v.classification].filter(Boolean).join(' · ');
 const jobs=(model.experiences||[]).filter(e=>Object.values(e).some(s)).flatMap((e,i)=>{const period=[e.fromMonth,e.fromYear].filter(Boolean).join('/')+' – '+(e.toYear==='Hiện tại'?'Hiện tại':[e.toMonth,e.toYear].filter(Boolean).join('/'));return [...wrap('KINH NGHIỆM '+(i+1)+' · '+s(e.companyName)+' · '+s(e.positionAgo),930,22),...wrap(period,930,21),...wrap(e.desPositionAgo,930,21),''];});
 const extra=[s(v.additionalSkills),...(model.languages||[])].filter(Boolean);if(extra.length)jobs.push(...wrap('KỸ NĂNG & NGOẠI NGỮ: '+extra.join(' · '),930,21));
 const rowLines=rows.map(r=>wrap(r[1]||'—',340,22));const rowH=rowLines.map(l=>Math.max(69,l.length*27+24));const personalExtra=Math.max(0,rowH.reduce((a,b)=>a+b,0)-345);
 const eduLines=wrap(edu||'—',970,23),eduExtra=Math.max(0,eduLines.length*29-29);
 const jobExtra=Math.max(0,jobs.length*28+30-150),H=Math.ceil((1376+personalExtra+eduExtra+jobExtra)*k);
 if(measureOnly)return {width:W,height:H};
 if(![1,2,4].includes(scale)||H*scale>16384||W*H*scale*scale>32e6)throw Error('CV quá dài. Hãy chọn độ phân giải thấp hơn.');
 canvas.width=W*scale;canvas.height=H*scale;c.scale(k*scale,k*scale);c.textBaseline='middle';c.imageSmoothingQuality='high';
 const sx=image.naturalWidth/1101,sy=image.naturalHeight/1376;
 function crop(x,y,w,h,dx=x,dy=y,dw=w,dh=h){c.drawImage(image,x*sx,y*sy,w*sx,h*sy,dx,dy,dw,dh);}
 function text(t,x,y,n=22,color='#102e59',align='left'){font(n);c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y);}
 function patch(x,y,w,h){const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#e8f4ff');g.addColorStop(1,'#cce6f8');c.fillStyle=g;c.fillRect(x,y,w,h);}
 crop(0,0,1101,700,0,0,1101,700+personalExtra);
 // Keep top decoration unchanged; extend only the area below the heading.
 if(personalExtra){crop(0,0,1101,300);crop(0,300,1101,400,0,300,1101,400+personalExtra);}
 // Replace the preprinted job title, retaining the red banner border.
 drawBannerTitle(c,image,s(v.position).toLocaleUpperCase('vi'));
 // Use the same real opening for uploaded, pasted and placeholder portraits.
 drawPortrait(c,avatar?.naturalWidth&&avatar.naturalHeight?avatar:emptyPortrait,personalExtra);
 let y=303;
 rows.forEach((row,i)=>{const h=rowH[i];crop(418,304+Math.min(i,4)*69,641,65,418,y,641,h-3);if(i>=5){patch(470,y+7,580,h-17);text(row[0]+':',472,y+h/2,20);}else patch(688,y+7,350,h-17);rowLines[i].forEach((l,j)=>text(l,700,y+h/2+(j-(rowLines[i].length-1)/2)*27,22));y+=h;});
 const ey=700+personalExtra;crop(0,700,1101,174,0,ey,1101,174+eduExtra);patch(55,807+personalExtra,970,32+eduExtra);eduLines.forEach((l,j)=>text(l,63,823+personalExtra+j*29,23));
 const jy=874+personalExtra+eduExtra;crop(0,874,1101,272,0,jy,1101,272+jobExtra);if(jobs.length){patch(73,jy+86,955,150+jobExtra);jobs.forEach((l,j)=>text(l,85,jy+100+j*28,21));}
 crop(0,1146,1101,230,0,jy+272+jobExtra,1101,230);
 if(s(v.introducer)&&s(v.introducer).toUpperCase()!=='FINNIE'){patch(400,jy+319+jobExtra,410,52);let hr='HR HỖ TRỢ '+s(v.introducer).toUpperCase();let n=30;font(n);while(n>12&&c.measureText(hr).width>400)font(--n);text(hr,605,jy+345+jobExtra,n,'#102e59','center');}
 return {width:canvas.width,height:canvas.height};
 }
 window.FinnieChristmasOriginal={render,preparePortrait};
})();
