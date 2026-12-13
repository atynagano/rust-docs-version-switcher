(() => {
const $ = id => document.getElementById(id);
const version=$('version'), address=$('path'), frame=$('frame'), status=$('version-status');
const channels=['stable','beta','nightly'];
let releases=[...RUST_VERSIONS], current=RUST_VERSIONS[0], path='std/index.html', latest=RUST_VERSIONS[0], userChanged=false;
const viewer=new DocsViewer(frame,url=>{
 try{parse(url);navigate(url);return true}catch{return false}
},(error,isDirectPreview)=>$('error').textContent=isDirectPreview?error:`Unable to load ${current}: ${error}`);
function options(){
 const values=[...new Set([...channels,...releases,current])];
 version.replaceChildren(...values.map(v=>new Option(v==='stable'?'stable (latest)':v,v)));
 version.value=current;
}
function parse(value){
 let s=value.trim(), v;
 if(/^https?:/i.test(s)){
  const url=new URL(s);
  if(url.origin!=='https://doc.rust-lang.org')throw Error('Use a doc.rust-lang.org URL.');
  s=url.pathname+url.search+url.hash;
 }
 s=s.replace(/^\/+/, '');
 const m=s.match(/^(stable|beta|nightly|\d+\.\d+\.\d+)\//);
 if(m){v=m[1];s=s.slice(m[0].length)}
 const base=s.split(/[?#]/)[0];
 if(!/^(std|core|alloc|proc_macro|test|std_detect|src)(\/|$)/.test(base)||s.includes('\\')||/(^|\/)\.\.(\/|$)/.test(base)||/[\x00-\x20]/.test(s))throw Error('Enter a documentation URL or path.');
 return {path:s,version:v};
}
function render(push=false){
 const url=`https://doc.rust-lang.org/${current}/${path}`;
 version.value=current;
 address.value=url;
 $('open').href=url;
 viewer.load(url);
 document.querySelectorAll('[data-path]').forEach(b=>b.setAttribute('aria-pressed',String(path.split('/')[0]===b.dataset.path.split('/')[0])));
 try{const hash=`#${new URLSearchParams({v:current,p:path})}`;if(location.hash!==hash)history[push?'pushState':'replaceState'](null,'',hash)}catch{}
}
function navigate(value){
 try{const parsed=parse(value);path=parsed.path;if(parsed.version)current=parsed.version==='stable'&&latest?latest:parsed.version;userChanged=true;options();$('error').textContent='';render(true)}
 catch(e){$('error').textContent=e.message}
}
 $('address').onsubmit=e=>{e.preventDefault();navigate(address.value)};
 version.onchange=()=>{
  const selected=version.value;
  try{const edited=parse(address.value);path=edited.path;}catch(e){$('error').textContent=e.message;version.value=current;return}
  current=selected==='stable'&&latest?latest:selected;userChanged=true;options();$('error').textContent='';render(true);
 };
 document.querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>navigate(b.dataset.path));
 function restore(){
  const params=new URLSearchParams(location.hash.slice(1));
  const requested=params.get('v');
  if(requested&&(channels.includes(requested)||/^\d+\.\d+\.\d+$/.test(requested))){current=requested==='stable'?latest:requested;userChanged=requested!=='stable'}else{current=latest;userChanged=false}
  path='std/index.html';if(params.get('p')){try{path=parse(params.get('p')).path}catch{}}
  options();$('error').textContent='';render();
 }
 window.addEventListener('popstate',restore);restore();
 async function refreshVersions(){
  try{
   const response=await fetch('https://raw.githubusercontent.com/rust-lang/rust/stable/RELEASES.md',{cache:'no-cache',signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const all=[...new Set([...((await response.text()).matchAll(/^Version (1\.\d+\.\d+)\s/mg))].map(m=>m[1]))].sort((a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]});
   if(!all.length)throw Error('No releases');
   releases=all;latest=all[0];
   if(!userChanged && current!==latest && address.value===`https://doc.rust-lang.org/${current}/${path}`){current=latest;options();render()}else options();
   status.textContent='Latest '+latest;status.title='Release list retrieved from Rust';
  }catch{status.textContent='Offline list';status.title='Could not refresh the release list; using bundled versions';}
 }
 refreshVersions();
})();
