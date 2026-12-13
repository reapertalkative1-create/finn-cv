/* Original Christmas raster template; coordinates normalized to reference 1101 x 1376. */
(function(){'use strict';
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
 c.save();c.beginPath();c.rect(322,145,460,54);c.clip();crop(320,197,460,8,322,145,460,54);let role=s(v.position).toLocaleUpperCase('vi')||'VỊ TRÍ ỨNG TUYỂN',n=44;font(n,900);while(n>12&&c.measureText(role).width>450){font(--n,900);}c.textAlign='center';c.fillStyle='#fff2a0';c.strokeStyle='#8e160a';c.lineWidth=3;c.strokeText(role,552,174);c.fillText(role,552,174);c.restore();
 if(avatar?.naturalWidth){const x=48,y=280,w=310,h=380+personalExtra,r=Math.max(w/avatar.naturalWidth,h/avatar.naturalHeight);c.save();c.beginPath();c.roundRect(x,y,w,h,38);c.clip();c.drawImage(avatar,x+(w-avatar.naturalWidth*r)/2,y+(h-avatar.naturalHeight*r)/2,avatar.naturalWidth*r,avatar.naturalHeight*r);c.restore();crop(0,540,235,158,0,540+personalExtra,235,158);}
 let y=303;
 rows.forEach((row,i)=>{const h=rowH[i];crop(418,304+Math.min(i,4)*69,641,65,418,y,641,h-3);if(i>=5){patch(470,y+7,580,h-17);text(row[0]+':',472,y+h/2,20);}else patch(688,y+7,350,h-17);rowLines[i].forEach((l,j)=>text(l,700,y+h/2+(j-(rowLines[i].length-1)/2)*27,22));y+=h;});
 const ey=700+personalExtra;crop(0,700,1101,174,0,ey,1101,174+eduExtra);patch(55,807+personalExtra,970,32+eduExtra);eduLines.forEach((l,j)=>text(l,63,823+personalExtra+j*29,23));
 const jy=874+personalExtra+eduExtra;crop(0,874,1101,272,0,jy,1101,272+jobExtra);if(jobs.length){patch(73,jy+86,955,150+jobExtra);jobs.forEach((l,j)=>text(l,85,jy+100+j*28,21));}
 crop(0,1146,1101,230,0,jy+272+jobExtra,1101,230);
 if(s(v.introducer)&&s(v.introducer).toUpperCase()!=='FINNIE'){patch(400,jy+319+jobExtra,410,52);let hr='HR HỖ TRỢ '+s(v.introducer).toUpperCase();let n=30;font(n);while(n>12&&c.measureText(hr).width>400)font(--n);text(hr,605,jy+345+jobExtra,n,'#102e59','center');}
 return {width:canvas.width,height:canvas.height};
 }
 window.FinnieChristmasOriginal={render};
})();
