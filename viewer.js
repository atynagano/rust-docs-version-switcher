// Display public Rustdoc content with scripts disabled; the outer app owns navigation.
class DocsFetchError extends Error {}

class DocsViewer {
 constructor(frame, onNavigate, onError){
  this.frame=frame;this.onNavigate=onNavigate;this.onError=onError;
  this.indicator=document.getElementById('loading');this.staging=null;
  this.serial=0;this.loaded=null;this.pending=null;this.indexCache=new Map();
 }
 static origin='https://doc.rust-lang.org';
 static policy="default-src 'none'; style-src 'unsafe-inline' https://doc.rust-lang.org; font-src https://doc.rust-lang.org; img-src https://doc.rust-lang.org data:; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";
 static resolve(value,base){
  try{const u=new URL(value,base);return ['http:','https:'].includes(u.protocol)?u:null}catch{return null}
 }
 static async fetchPage(raw,signal){
  const url=new URL(raw);
  let response;
  try{
   response=await fetch(url.href,{credentials:'omit',cache:'no-store',signal});
  }catch(error){
   if(signal?.aborted)throw error;
   throw new DocsFetchError('Direct preview: navigation inside this page does not update the version selector.');
  }
  if(!response.ok)throw Error(`HTTP ${response.status}`);
  if(new URL(response.url).origin!==DocsViewer.origin)throw Error('Unexpected documentation origin');
  return {url:response.url,html:await response.text()};
 }
 static parse(html,base){
  const doc=new DOMParser().parseFromString(html,'text/html');
  // Keep only passive document content, with an additional browser-enforced sandbox/CSP.
  doc.querySelectorAll('script,iframe,frame,object,embed,base,meta[http-equiv],form,portal,template,svg,math,link:not([rel="stylesheet"])').forEach(el=>el.remove());
  for(const el of doc.querySelectorAll('*')){
   for(const attr of [...el.attributes]){
    const n=attr.name.toLowerCase();
    if(n.startsWith('on')||['srcdoc','srcset','ping','action','formaction','background','poster','target','download','autofocus'].includes(n)){el.removeAttribute(attr.name);continue}
    if(n==='href'||n==='src'){
     const url=DocsViewer.resolve(attr.value,base);
     const valid=url&&(el.tagName==='A'&&n==='href'||url.origin===DocsViewer.origin);
     if(valid)el.setAttribute(n,url.href);else el.removeAttribute(n);
    }
   }
  }
  doc.querySelectorAll('noscript').forEach(el=>el.remove());
  const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content=DocsViewer.policy;doc.head.prepend(csp);
  doc.documentElement.dataset.theme='dark';
  const css=doc.createElement('style');css.textContent='html {color-scheme: dark;} #switcher-search{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px} #switcher-search input{min-width:150px;flex:1;padding:7px} #switcher-search-results:empty{display:none} #switcher-search-results{max-height:35vh;overflow:auto;padding:8px 20px;border:1px solid #777} #switcher-search-results li{margin:4px 0} .sidebar-resizer{display:none} rustdoc-toolbar{display:none}';doc.head.append(css);
  return doc;
 }
 async load(raw){
  const url=new URL(raw),key=url.origin+url.pathname+url.search;
  const serial=++this.serial;
  this.controller?.abort();this.staging?.remove();this.staging=null;
  if(this.loaded?.key===key&&this.frame.contentDocument){this.pending=null;this.indicator.hidden=true;this.anchor(url);return}
  this.controller=new AbortController();this.pending=url;this.indicator.hidden=false;
  try{
   const response=await DocsViewer.fetchPage(key,this.controller.signal);
   if(serial!==this.serial)return;
   const base=new URL(response.url);base.search=url.search;base.hash=url.hash;
   const doc=DocsViewer.parse(response.html,base);
   const page='<!doctype html>'+doc.documentElement.outerHTML;
   // Load in an invisible buffer, including styles, before replacing the visible page.
   const next=this.frame.cloneNode(false);
   next.removeAttribute('id');next.removeAttribute('src');next.removeAttribute('srcdoc');next.classList.add('staging');next.setAttribute('aria-hidden','true');
   this.staging=next;
   next.onload=()=>{
    if(serial!==this.serial||this.staging!==next)return;
    const inside=next.contentDocument;
    if(!inside?.querySelector('meta[http-equiv="Content-Security-Policy"]'))return;
    next.onload=null;this.frame.remove();this.frame=next;this.staging=null;
    next.id='frame';next.classList.remove('staging');next.removeAttribute('aria-hidden');
    this.loaded={key,base};this.pending=null;
    this.connect(inside,base);this.anchor(url);
    this.indicator.hidden=true;
   };
   next.srcdoc=page;this.frame.parentElement.insertBefore(next,this.indicator);
  }catch(error){
   if(serial!==this.serial||error.name==='AbortError')return;
   this.pending=null;this.loaded=null;this.staging?.remove();this.staging=null;this.indicator.hidden=true;
   if(error instanceof DocsFetchError&&url.origin===DocsViewer.origin){
    this.frame.src=url.href;
    this.frame.removeAttribute('srcdoc');
    this.onError(error.message,true);
    return;
   }
   this.frame.removeAttribute('src');
   this.frame.srcdoc='<!doctype html><meta charset="utf-8"><style>body{background:#242424;color:#eee;font:16px system-ui;padding:24px}</style><h2>Documentation unavailable</h2><p>Try another version or open the official page.</p>';
   this.onError(error.message);
  }
 }
 anchor(url){
  const doc=this.frame.contentDocument;if(!doc)return;
  let id=url.hash.slice(1);try{id=decodeURIComponent(id)}catch{}
  const target=id&&(doc.getElementById(id)||[...doc.getElementsByName(id)][0]);
  if(target){for(let p=target;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;target.scrollIntoView({block:'start'});}
  else this.frame.contentWindow.scrollTo(0,0);
  if(this.loaded)this.loaded.base.hash=url.hash;
 }
 connect(doc,base){
  const origin=DocsViewer.origin;
  doc.addEventListener('click',event=>{
   const link=event.target.closest?.('a[href]');if(!link)return;
   const url=DocsViewer.resolve(link.getAttribute('href'),base);if(!url)return;
   event.preventDefault();
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||url.origin!==origin||!this.onNavigate(url.href))window.open(url.href,'_blank','noopener');
  });
  this.addSearch(doc,base);
 }
 addSearch(doc,base){
  const match=base.pathname.match(/^\/(?:stable|beta|nightly|\d+\.\d+\.\d+)\/(std|core|alloc|proc_macro|test)\//);
  const content=doc.querySelector('#main-content,main');if(!match||!content)return;
  const crate=match[1],version=base.pathname.split('/')[1],indexUrl=`${DocsViewer.origin}/${version}/${crate}/all.html`;
  const bar=doc.createElement('div');bar.id='switcher-search';
  const input=doc.createElement('input');input.type='search';input.placeholder=`Search ${crate} items`;input.setAttribute('aria-label',`Search ${crate} items`);
  const button=doc.createElement('button');button.textContent='Search';
  const results=doc.createElement('ul');results.id='switcher-search-results';
  bar.append(input,button);content.prepend(bar,results);
  let searchSerial=0;
  const run=async()=>{
   const serial=++searchSerial,query=input.value.trim().toLowerCase();results.replaceChildren();if(!query)return;
   const note=doc.createElement('li');note.textContent='Searching…';results.append(note);
   try{
    if(!this.indexCache.has(indexUrl)){
     const response=await DocsViewer.fetchPage(indexUrl);
     const listing=new DOMParser().parseFromString(response.html,'text/html');
     const entries=[...listing.querySelectorAll('ul.all-items a[href], #main-content .item-table a[href]')].map(a=>({name:a.textContent.trim(),url:DocsViewer.resolve(a.getAttribute('href'),indexUrl)})).filter(a=>a.url?.origin===DocsViewer.origin);
     this.indexCache.set(indexUrl,entries);
    }
    if(serial!==searchSerial)return;
    const entries=this.indexCache.get(indexUrl).filter(e=>e.name.toLowerCase().includes(query));
    entries.sort((a,b)=>Number(b.name.split('::').at(-1).toLowerCase()===query)-Number(a.name.split('::').at(-1).toLowerCase()===query)||a.name.length-b.name.length);
    results.replaceChildren();for(const item of entries.slice(0,100)){const li=doc.createElement('li'),a=doc.createElement('a');a.href=item.url.href;a.textContent=item.name;li.append(a);results.append(li)}
    if(!entries.length){const li=doc.createElement('li');li.textContent='No matching items.';results.append(li)}
   }catch{if(serial===searchSerial)note.textContent='Search index unavailable. Use Open official page for full Rustdoc search.';}
  };
  button.onclick=run;input.addEventListener('keydown',e=>{if(e.key==='Enter')run()});
 }
}
