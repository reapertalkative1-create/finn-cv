/* FINNIE: responsive, independent header light string. */
(function(){'use strict';
 const header=document.querySelector('.cv-editor .pu-header');if(!header||header.querySelector('.noel-string'))return;
 const string=document.createElement('div');string.className='noel-string';string.setAttribute('aria-hidden','true');
 const colors=['#ffe18a','#ff6477','#8cecff','#8ff2ab','#fff1bf','#ffb06c'];
 let last=0;
 function resize(){const count=Math.max(12,Math.min(160,Math.round(header.clientWidth/17)));if(count===last)return;last=count;const fragment=document.createDocumentFragment();for(let i=0;i<count;i++){const bulb=document.createElement('i');bulb.className='noel-bulb';bulb.style.setProperty('--bulb',colors[i%colors.length]);bulb.style.setProperty('--delay',(-((i%12)*.23+Math.floor(i/12)%2*.11))+'s');fragment.append(bulb);}string.replaceChildren(fragment);}
 header.append(string);header.classList.add('has-noel-string');resize();
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(resize);observer.observe(header);}else window.addEventListener('resize',resize);
})();
