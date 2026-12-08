import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
test('All application pages load shared dialogs before handlers; no native JS popup calls',()=>{
  for(const page of ['index.html','admin.html','login.html']){
    const html=read(page);
    assert.match(html,/href="css\/dialog\.css"/);
    assert.ok(html.indexOf('src="js/dialog.js"')>=0);
    assert.ok(html.indexOf('src="js/dialog.js"')<html.indexOf('src="js/api.js"'));
    assert.doesNotMatch(html,/(?<![\w.])(?:alert|confirm|prompt)\s*\(/);
  }
  for(const name of readdirSync(new URL('../public/js/',import.meta.url)).filter(n=>n.endsWith('.js'))){
    const code=read('js/'+name);
    assert.doesNotMatch(code,/(?<![\w.])(?:alert|confirm|prompt)\s*\(|\b(?:window|globalThis|self)\s*\.\s*(?:alert|confirm|prompt)\s*\(/,name);
  }
});
