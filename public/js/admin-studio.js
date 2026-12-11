/* FINNIE Admin Studio — presentation only, reuses existing authenticated admin operations. */
(function(){'use strict';
 const $=id=>document.getElementById(id),records=$('asRecords'),integrations=$('asIntegrations'),listTab=$('asRecordsTab'),integrationsTab=$('asIntegrationsTab'),grid=$('asRecordGrid'),detail=$('detail'),back=$('asBack'),cloud=document.querySelector('.as-cloud-card'),mobile=matchMedia('(max-width:900px)');
 if(!records||!integrations||!grid||!detail||!back||!cloud)return;
 let selected=false,view='records';
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 function enter(el){el.removeAttribute('data-as-enter');if(reduced())return;void el.offsetWidth;el.setAttribute('data-as-enter','');}
 function reveal(el){const top=el.getBoundingClientRect().top;if(top<80||top>innerHeight-100)el.scrollIntoView({block:'start',behavior:'instant'});}
 function tab(next){if(view===next)return;view=next;records.hidden=next!=='records';integrations.hidden=next!=='integrations';listTab.setAttribute('aria-pressed',String(next==='records'));integrationsTab.setAttribute('aria-pressed',String(next==='integrations'));enter(next==='records'?records:integrations);}
 listTab.addEventListener('click',()=>tab('records'));integrationsTab.addEventListener('click',()=>tab('integrations'));
 function pane(next,focus=false){grid.dataset.mobilePane=next;records.dataset.mobilePane=next;if(!mobile.matches||view!=='records')return;const card=grid.querySelector(next==='detail'?'.as-detail-card':'.as-list-card');enter(card);reveal(card);if(focus){const target=next==='detail'?back:grid.querySelector('.record[aria-pressed="true"]')||$('search');target?.focus({preventScroll:true});}}
 back.addEventListener('click',()=>pane('list',true));
 new MutationObserver(()=>{const visible=!detail.hidden;if(visible!==selected){selected=visible;pane(visible?'detail':'list',visible);}}).observe(detail,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(()=>{integrationsTab.querySelector('.as-alert-dot').hidden=!cloud.classList.contains('warning');}).observe(cloud,{attributes:true,attributeFilter:['class']});
})();
