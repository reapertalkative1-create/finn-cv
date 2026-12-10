import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const window={};vm.runInNewContext(readFileSync(new URL('../public/js/text-format.js',import.meta.url),'utf8'),{window});
const {format,bind}=window.FinnieTextFormat;
const f=(s,mode,complete=false)=>format(s,s.length,s.length,mode,complete);
test('Education capitalizes completed words with accents, preserves acronyms and unfinished words',()=>{
 assert.equal(f('trường thpt nguyễn du ','education').value,'Trường THPT Nguyễn Du ');
 assert.equal(f('công nghệ thông tin','education').value,'Công Nghệ Thông tin');
 assert.equal(f('công nghệ thông tin','education',true).value,'Công Nghệ Thông Tin');
});
test('Skills sentence capitalization, comma spacing, pasted decimals and caret',()=>{
 for(const [input,expected] of [['giao tiếp tốt,làm việc nhóm.tin học.','Giao tiếp tốt, làm việc nhóm. Tin học. '],['đọc,  viết','Đọc, viết'],['đọc\nviết','Đọc\nViết'],['điểm 8.5, tốt','Điểm 8.5, tốt'],['giao tiếp.','Giao tiếp. ']]){const r=f(input,'skills');assert.equal(r.value,expected);assert.equal(r.start,expected.length);}
 const r=format('abc,def',4,4,'skills');assert.equal(r.value,'Abc, def');assert.equal(r.start,5);
});
test('Composition is deferred, deletion allowed, and untouched admin values preserved',()=>{
 const events={};const el={value:'nguyễn',selectionStart:6,selectionEnd:6,maxLength:700,addEventListener(n,fn){events[n]=fn;},setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;}};
 bind(el,'education');events.blur();assert.equal(el.value,'nguyễn');events.compositionstart();el.value='nguyễn ';events.input({isComposing:true});assert.equal(el.value,'nguyễn ');events.compositionend();assert.equal(el.value,'Nguyễn ');
 const skills={...el,value:'giao tiếp.',addEventListener(n,fn){events[n]=fn;}};bind(skills,'skills');events.input({inputType:'deleteContentBackward'});assert.equal(skills.value,'giao tiếp.');
});
