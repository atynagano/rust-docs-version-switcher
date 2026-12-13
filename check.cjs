const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els={};for(const id of ['version','path','address','error','open','frame','version-status'])els[id]={value:'',replaceChildren(...options){this.options=options},getAttribute(k){return this[k]}};
const buttons=['std','core','alloc'].map(v=>({dataset:{path:v+'/index.html'},setAttribute(k,v){this[k]=v}}));
let linkNavigate;
class Viewer{constructor(frame,navigate){this.frame=frame;linkNavigate=navigate}load(url){this.frame.src=url}}
const context={document:{getElementById:id=>els[id],querySelectorAll:()=>buttons},DocsViewer:Viewer,window:{addEventListener(){}},Option:function(label,value){this.value=value},URL,URLSearchParams,AbortSignal,fetch:async()=>({ok:true,text:async()=> 'Version 1.101.0 (future)\nVersion 1.100.0 (today)\nVersion 1.99.0 (old)'}),history:{replaceState(){},pushState(){}},location:{hash:''}};
vm.createContext(context);for(const file of ['versions.js','app.js'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,file),'utf8'),context);
assert.equal(els.frame.src,'https://doc.rust-lang.org/1.100.0/std/index.html');
setImmediate(()=>{
 assert.equal(els.frame.src,'https://doc.rust-lang.org/1.101.0/std/index.html');assert.equal(els.version.value,'1.101.0');
 linkNavigate('https://doc.rust-lang.org/1.100.0/core/index.html');linkNavigate('https://doc.rust-lang.org/1.100.0/core/primitive.bool.html');linkNavigate('https://doc.rust-lang.org/1.100.0/core/primitive.bool.html#method.then');
 assert.equal(els.version.value,'1.100.0');assert.equal(els.frame.src,els.path.value);
 els.version.value='1.99.0';els.version.onchange();assert.equal(els.open.href,'https://doc.rust-lang.org/1.99.0/core/primitive.bool.html#method.then');assert.equal(els.frame.src,els.open.href);
 buttons[2].onclick();assert.equal(els.frame.src,'https://doc.rust-lang.org/1.99.0/alloc/index.html');
 els.path.value='https://example.com/std/';els.address.onsubmit({preventDefault(){}});assert.ok(els.error.textContent);assert.equal(els.frame.src,els.open.href);
 assert.equal(linkNavigate('https://example.com/'),false);
 console.log('PASS: latest default, link navigation, selected version, anchor preservation, library buttons, invalid origin');
});
