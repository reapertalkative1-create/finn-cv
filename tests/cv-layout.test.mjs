import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('CV form: removed fields, four steps, two default experience entries and reset',()=>{
 const html=read('public/index.html'),app=read('public/js/app.js'),admin=read('public/admin.html');
 assert.equal((html.match(/role="tab" id="tab-/g)||[]).length,4);
 assert.equal((html.match(/role="tabpanel"/g)||[]).length,4);
 assert.doesNotMatch(html,/id="(?:identify|purposeList|hobbyList)"|data-select="martialStatus"/);
 assert.doesNotMatch(admin,/id="identify"/);
 assert.doesNotMatch(app,/state\.(?:hobbies|purposes)|selects\.martialStatus|v\.identify/);
 assert.match(app,/\$\("#addExpBtn"\)\.addEventListener\("click", addExperience\);\s*addExperience\(\);\s*addExperience\(\);/);
 assert.match(app,/if\(!state\.experiences\.length\)\{addExperience\(\);addExperience\(\);\}/);
 assert.match(app,/Kinh nghiệm '\s*\+\s*\(index \+ 1\)/);
 assert.match(html,/id="step-3"[\s\S]*id="introducer"/);
});
test('Canvas rendering: removed legacy fields never appear; education and two experiences remain',()=>{
 const painted=[];const gradient={addColorStop(){}};
 const ctx=new Proxy({font:'700 20px Arial',measureText(t){const px=Number(this.font.match(/(\d+)px/)?.[1]||20);return {width:[...String(t)].length*px*.48,actualBoundingBoxLeft:0,actualBoundingBoxRight:px*.48,actualBoundingBoxAscent:px*.75,actualBoundingBoxDescent:px*.2};},fillText(t){painted.push(String(t));},createLinearGradient(){return gradient;}},{get(o,k){return k in o?o[k]:()=>{};}});
 const canvas={width:0,height:0,getContext:()=>ctx};const window={};
 vm.runInNewContext(read('public/js/image-export.js'),{window,document:{createElement:()=>canvas},Intl,Promise});
 const renderer=window.FinnieImageCV;
 const model={values:{fullname:'NGUYỄN MINH AN',position:'HR',gender:'Nam',birthdate:'15/05/2000',country:'Việt Nam',folk:'Kinh',address:'TP. Hồ Chí Minh',phone:'0900000000',email:'demo@example.invalid',degree:'Đại học',school:'Trường Minh Họa',major:'Kinh doanh',classification:'Giỏi',fromYear:'2018',toYear:'2022',word:'Tốt',excel:'Tốt',identify:'LEGACY-ID',martialStatus:'LEGACY-MARRIAGE'},hobbies:['LEGACY-HOBBY'],purposes:['LEGACY-PURPOSE'],languages:['Tiếng Anh'],experiences:[{companyName:'CÔNG TY A',positionAgo:'HR',fromMonth:'1',fromYear:'2022',toMonth:'12',toYear:'2023',desPositionAgo:'Mô tả A'},{companyName:'CÔNG TY B',positionAgo:'HR',fromMonth:'1',fromYear:'2024',toMonth:'12',toYear:'2025',desPositionAgo:'Mô tả B'}]};
 const masked=renderer.maskedModel(model);assert.equal(masked.values.identify,undefined);assert.equal(masked.values.martialStatus,undefined);
 const measured=renderer.measure(masked);const result=renderer.render(canvas,masked,null,1);
 assert.equal(result.height,measured.height);assert.equal(result.width,1024);
 const output=painted.join(' ');for(const t of ['TRÌNH ĐỘ HỌC VẤN','CÔNG TY A','CÔNG TY B','KỸ NĂNG & NGOẠI NGỮ'])assert.ok(output.includes(t),t);
 assert.doesNotMatch(output,/LEGACY-|CCCD|HỘ CHIẾU|HÔN NHÂN|MỤC TIÊU NGHỀ NGHIỆP|SỞ THÍCH/);
});

test('School levels: all 12 grades require school only and render the correct school label',()=>{
 const painted=[],gradient={addColorStop(){}};
 const ctx=new Proxy({font:'700 20px Arial',measureText(t){const px=Number(this.font.match(/(\d+)px/)?.[1]||20);return {width:[...String(t)].length*px*.48,actualBoundingBoxLeft:0,actualBoundingBoxRight:px*.48,actualBoundingBoxAscent:px*.75,actualBoundingBoxDescent:px*.2};},fillText(t){painted.push(String(t));},createLinearGradient(){return gradient;}},{get(o,k){return k in o?o[k]:()=>{};}});
 const canvas={width:0,height:0,getContext:()=>ctx},window={};
 vm.runInNewContext(read('public/js/image-export.js'),{window,document:{createElement:()=>canvas},Intl,Promise});
 const renderer=window.FinnieImageCV;
 const model={values:{school:'Nguyễn Du',fromYear:'1990',toYear:'1995',major:'LEGACY-MAJOR',classification:'LEGACY-RANK'},experiences:[],languages:[]};
 for(let n=1;n<=12;n++){
  const degree=n+'/12',label=n<=5?'Trường tiểu học':n<=9?'Trường THCS':'Trường THPT';
  assert.equal(renderer.schoolLabel(degree),label);painted.length=0;
  renderer.render(canvas,{...model,values:{...model.values,degree}},null,1);
  const output=painted.join(' ');assert.ok(output.includes(degree));assert.ok(output.includes(label.toLocaleUpperCase('vi')+':'));assert.ok(output.includes('Nguyễn Du'));
  assert.doesNotMatch(output,/1990|1995|LEGACY-MAJOR|LEGACY-RANK|CHUYÊN NGÀNH|XẾP LOẠI TỐT NGHIỆP|THỜI GIAN:/);
 }
 for(const degree of ['Đại học','Cao đẳng']){
  assert.equal(renderer.schoolLabel(degree),'Trường học');painted.length=0;renderer.render(canvas,{...model,values:{...model.values,degree}},null,1);
  const output=painted.join(' ');for(const t of ['TRƯỜNG HỌC','THỜI GIAN','CHUYÊN NGÀNH','XẾP LOẠI TỐT NGHIỆP','LEGACY-MAJOR','LEGACY-RANK'])assert.ok(output.includes(t),t);
 }
 for(const bad of ['','0/12','13/12','other'])assert.equal(renderer.schoolLabel(bad),'');
});

test('Education controls: grade changes show required school and hide advanced fields, including draft restore and export validation',()=>{
 const html=read('public/index.html'),app=read('public/js/app.js'),css=read('public/css/style.css');
 const window={};vm.runInNewContext(read('public/js/image-export.js'),{window,document:{},Intl,Promise});
 const elements=Object.fromEntries(['educationDetails','schoolLabel','educationNote','school','major'].map(id=>['#'+id,{value:'',hidden:false,required:false,disabled:false}]));
 const advanced=Array.from({length:3},()=>({hidden:false}));
 const selects={degree:{value:''}};
 for(const key of ['fromYear','toYear','classification']){
  const button={required:null,setAttribute(k,v){if(k==='aria-required')this.required=v;}};
  elements[`[data-select="${key}"]`]={querySelector:()=>button};
  selects[key]={value:'',disabled:false,disable(){this.disabled=true;this.value='';},enable(){this.disabled=false;}};
 }
 const $=sel=>elements[sel],$$=sel=>sel==='[data-education-advanced]'?advanced:[];
 const slice=app.slice(app.indexOf('  function advancedEducation()'),app.indexOf('  syncEducation();',app.indexOf('  function advancedEducation()')));
 const sync=vm.runInNewContext(slice+'\nsyncEducation',{window,selects,$,$$});
 sync();assert.equal(elements['#educationDetails'].hidden,true);
 for(let n=1;n<=12;n++){
  selects.degree.value=n+'/12';elements['#major'].value='old major';selects.fromYear.value='2001';sync();
  assert.equal(elements['#educationDetails'].hidden,false);assert.equal(elements['#school'].required,true);assert.equal(elements['#school'].disabled,false);assert.equal(elements['#schoolLabel'].textContent,window.FinnieImageCV.schoolLabel(n+'/12'));
  assert.ok(advanced.every(a=>a.hidden));assert.equal(elements['#major'].required,false);assert.equal(elements['#major'].disabled,true);assert.equal(elements['#major'].value,'');assert.ok(['fromYear','toYear','classification'].every(k=>selects[k].disabled&&!selects[k].value));
 }
 for(const degree of ['Đại học','Cao đẳng']){
  selects.degree.value=degree;sync();assert.ok(advanced.every(a=>!a.hidden));assert.equal(elements['#major'].required,true);assert.equal(elements['#major'].disabled,false);assert.equal(selects.fromYear.disabled,false);assert.equal(selects.classification.disabled,false);
  selects.fromYear.value='2001';sync();assert.equal(selects.toYear.disabled,false);
 }
 assert.equal((html.match(/data-education-advanced>/g)||[]).length,3);
 assert.match(css,/\.education-details > \[hidden\]\s*\{display:none!important;\}/);
 assert.match(app,/if \(window\.FinnieImageCV\.schoolLabel\(v\.degree\) && !v\.school\) fail\(\$\("#school"\)/);
 assert.match(app,/school: window\.FinnieImageCV\.schoolLabel\(selects\.degree\.value\) \? val\("school"\) : ""/);
 assert.match(app,/selects\.degree\.setValue\(degree\);\s*if \(window\.FinnieImageCV\.schoolLabel\(degree\)\) \$\("#school"\)\.value = clean\(raw\.fields\.school\)/);
});
