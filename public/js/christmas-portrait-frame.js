/* Christmas only: the supplied transparent SVG is the foreground layer. */
(function(){'use strict';
 const URL='/assets/template/noel-portrait-frame.svg', SW=1105, SH=1424;
 // Account for the transparent padding of the supplied SVG (artwork ends at y=1343).
 const X=0,Y=208,W=428,K=W/SW,KY=(700-Y-2)/1343;
 // Contour extracted from the actual alpha channel; 4 source pixels overlap under the frame.
 const OPEN='M 165 267 L 144 289 L 128 317 L 120 342 L 116 371 L 115 897 L 117 914 L 125 914 L 155 901 L 183 896 L 206 897 L 229 901 L 268 915 L 319 945 L 356 963 L 371 975 L 423 999 L 441 1014 L 455 1038 L 458 1051 L 458 1068 L 454 1084 L 441 1108 L 441 1113 L 455 1126 L 463 1142 L 474 1143 L 610 1122 L 623 1125 L 628 1132 L 627 1143 L 585 1257 L 587 1263 L 637 1264 L 653 1256 L 678 1255 L 688 1250 L 705 1236 L 728 1229 L 746 1230 L 760 1234 L 778 1245 L 784 1251 L 804 1254 L 819 1263 L 879 1263 L 916 1253 L 930 1246 L 946 1234 L 961 1218 L 975 1193 L 980 1179 L 984 1154 L 983 347 L 981 300 L 978 281 L 972 263 L 955 234 L 926 208 L 890 193 L 868 189 L 370 188 L 355 189 L 338 195 L 335 231 L 328 259 L 303 221 L 290 210 L 248 236 L 220 245 L 194 250 L 179 257 Z';
 let frame=null,pending=null;
 function prepare(){
   if(frame)return Promise.resolve(true);
   if(!pending){pending=new Promise(resolve=>{
     const img=new Image();img.onload=()=>{if(img.naturalWidth===SW&&img.naturalHeight===SH)frame=img;resolve(!!frame);};
     img.onerror=()=>resolve(false);img.src=URL;
   }).then(ok=>{if(!ok)pending=null;return ok;});}
   return pending;
 }
 function draw(c,photo,extra=0){
   if(!frame)return false;
   extra=Math.max(0,Number(extra)||0);
   const opening=new Path2D(OPEN), base=c.getTransform();
   // Only extend the straight sides. The bell, snow and mascot keep their proportions.
   const slices=[{a:0,b:400,y:Y,h:400*KY},{a:400,b:850,y:Y+400*KY,h:450*KY+extra},{a:850,b:SH,y:Y+850*KY+extra,h:(SH-850)*KY}];
   c.save();c.beginPath();c.rect(0,Y,410,700+extra-Y);c.clip();
   const bg=c.createLinearGradient(12,225,390,700+extra);bg.addColorStop(0,'#1465a7');bg.addColorStop(.5,'#80b9e3');bg.addColorStop(1,'#d2ecff');c.fillStyle=bg;c.fillRect(0,Y,410,700+extra-Y);
   if(photo?.naturalWidth&&photo.naturalHeight){
     const px=X+115*K,py=Y+188*KY,pw=870*K,ph=1077*KY+extra,r=Math.max(pw/photo.naturalWidth,ph/photo.naturalHeight),iw=photo.naturalWidth*r,ih=photo.naturalHeight*r;
     for(const {a,b,y,h} of slices){
       c.save();c.beginPath();c.rect(X,y,W,h);c.clip();
       c.translate(X,y);c.scale(K,h/(b-a));c.translate(0,-a);c.clip(opening);c.setTransform(base);
       c.drawImage(photo,px+(pw-iw)/2,py+(ph-ih)/2,iw,ih);c.restore();
     }
   }
   // Paint the exact supplied artwork last: real transparency preserves every edge.
   for(const {a,b,y,h} of slices)c.drawImage(frame,0,a,SW,b-a,X,y,W,h);
   c.restore();return true;
 }
 window.FinnieChristmasPortraitFrame={prepare,draw};
})();
