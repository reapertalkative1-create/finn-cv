import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Mobile export dock preserves controls and reserves scrolling space',()=>{
 const html=read('public/index.html'),css=read('public/css/style.css'),js=read('public/js/layout.js');
 for(const id of ['imageFormat','imageScale','exportHint','prevStepBtn','nextStepBtn','submitBtn']) assert.equal([...html.matchAll(new RegExp(`id="${id}"`,'g'))].length,1);
 assert.match(css,/\.cv-editor \.submit-bar\{\s*position:fixed/);
 assert.match(css,/body\.cv-editor\{padding-bottom:var\(--mobile-export-space/);
 assert.match(css,/scroll-padding-bottom:calc\(var\(--mobile-export-space/);
 assert.match(css,/safe-area-inset-bottom/);
 assert.match(js,/new ResizeObserver\(measureDock\)\.observe\(dock\)/);
 assert.match(html,/style\.css\?rev=mobile-export-dock/);
 assert.match(html,/layout\.js\?rev=mobile-export-dock/);
 assert.match(html,/Xuất ảnh sẽ lưu hồ sơ tại FINNIE HR/);
});
