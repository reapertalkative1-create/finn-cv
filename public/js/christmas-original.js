/* Original Christmas raster template; coordinates normalized to reference 1101 x 1376. */
(function(){'use strict';
 const bannerCache=new WeakMap();
 let emptyPortrait=null, portraitMask=null, pending=null, maskCache=null;
 function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Không tải được '+url));img.src=url;});}
 function preparePortrait(){
   if(!pending)pending=Promise.all([
     loadImage('/assets/template/avatar-noel.webp').catch(()=>null),
     loadImage('/assets/template/noel-original-photo-mask.png')
   ]).then(([photo,mask])=>{if(mask.naturalWidth!==2048||mask.naturalHeight!==2559)throw Error('Mặt nạ ảnh Noel không đúng kích thước.');emptyPortrait=photo;portraitMask=mask;}).catch(e=>{pending=null;throw e;});
   return pending;
 }
 // Raster alpha, extracted from original artwork. No Path2D or polygon clipping.
 function getMask(extra,k){
   const w=Math.ceil(410*k),h=Math.ceil((700+extra)*k);
   if(maskCache?.extra===extra&&maskCache.k===k)return maskCache.canvas;
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const p=canvas.getContext('2d');p.imageSmoothingQuality='high';
   const sx=portraitMask.naturalWidth/1101,sy=portraitMask.naturalHeight/1376;
   const split=Math.round(300*k),bottom=Math.round((700+extra)*k);
   p.drawImage(portraitMask,0,0,410*sx,300*sy,0,0,410*k,split);
   p.drawImage(portraitMask,0,300*sy,410*sx,400*sy,0,split,410*k,bottom-split);
   maskCache={extra,k,canvas};return canvas;
 }
 function drawPortrait(c,photo,extra,k){
   if(!photo?.naturalWidth||!photo.naturalHeight||!portraitMask)return;
   const mask=getMask(extra,k),layer=document.createElement('canvas');layer.width=mask.width;layer.height=mask.height;
   const p=layer.getContext('2d');p.imageSmoothingQuality='high';
   const x=34,y=258,w=342,h=414+extra;
   const r=Math.max(w/photo.naturalWidth,h/photo.naturalHeight),iw=photo.naturalWidth*r,ih=photo.naturalHeight*r;
   p.drawImage(photo,(x+(w-iw)/2)*k,(y+(h-ih)/2)*k,iw*k,ih*k);
   p.globalCompositeOperation='destination-in';p.drawImage(mask,0,0);
   c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(layer,0,0);c.restore();
   layer.width=1;layer.height=1;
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
 drawBannerTitle(c,image,s(v.position).toLocaleUpperCase('vi'));
 drawPortrait(c,avatar?.naturalWidth&&avatar.naturalHeight?avatar:emptyPortrait,personalExtra,k*scale);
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
