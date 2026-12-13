// ==UserScript==
// @name Rust Docs Version Switcher
// @namespace rust-docs-switcher
// @version 1.1.0
// @description Switch Rust documentation versions while keeping the current page.
// @match https://doc.rust-lang.org/*
// @grant none
// ==/UserScript==
(() => {
'use strict';
const RUST_VERSIONS = ["1.100.0","1.99.1","1.99.0","1.98.1","1.98.0","1.97.1","1.97.0","1.96.1","1.96.0","1.95.0","1.94.1","1.94.0","1.93.1","1.93.0","1.92.0","1.91.1","1.91.0","1.90.0","1.89.0","1.88.0","1.87.0","1.86.0","1.85.1","1.85.0","1.84.1","1.84.0","1.83.0","1.82.0","1.81.0","1.80.1","1.80.0","1.79.0","1.78.0","1.77.2","1.77.1","1.77.0","1.76.0","1.75.0","1.74.1","1.74.0","1.73.0","1.72.1","1.72.0","1.71.1","1.71.0","1.70.0","1.69.0","1.68.2","1.68.1","1.68.0","1.67.1","1.67.0","1.66.1","1.66.0","1.65.0","1.64.0","1.63.0","1.62.1","1.62.0","1.61.0","1.60.0","1.59.0","1.58.1","1.58.0","1.57.0","1.56.1","1.56.0","1.55.0","1.54.0","1.53.0","1.52.1","1.52.0","1.51.0","1.50.0","1.49.0","1.48.0","1.47.0","1.46.0","1.45.2","1.45.1","1.45.0","1.44.1","1.44.0","1.43.1","1.43.0","1.42.0","1.41.1","1.41.0","1.40.0","1.39.0","1.38.0","1.37.0","1.36.0","1.35.0","1.34.2","1.34.1","1.34.0","1.33.0","1.32.0","1.31.1","1.31.0","1.30.1","1.30.0","1.29.2","1.29.1","1.29.0","1.28.0","1.27.2","1.27.1","1.27.0","1.26.2","1.26.1","1.26.0","1.25.0","1.24.1","1.24.0","1.23.0","1.22.1","1.22.0","1.21.0","1.20.0","1.19.0","1.18.0","1.17.0","1.16.0","1.15.1","1.15.0","1.14.0","1.13.0","1.12.1","1.12.0","1.11.0","1.10.0","1.9.0","1.8.0","1.7.0","1.6.0","1.5.0","1.4.0","1.3.0","1.2.0","1.1.0","1.0.0"];

const parts = location.pathname.split('/').filter(Boolean);
const hasVersion = /^(stable|beta|nightly|\d+\.\d+\.\d+)$/.test(parts[0]);
const current = hasVersion ? parts.shift() : 'stable';
if (!['std','core','alloc','proc_macro','test'].includes(parts[0])) return;
const box=document.createElement('div');
box.style.cssText='position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#17202e;color:white;padding:10px 14px;border:1px solid #718096;border-radius:10px;box-shadow:0 4px 20px #0004;font:14px system-ui';
const label=document.createElement('label');label.textContent='Rust ';
const select=document.createElement('select');select.setAttribute('aria-label','Rust version');
for(const v of [...new Set(['stable','beta','nightly',current,...RUST_VERSIONS])])select.add(new Option(v,v));
select.value=current;
select.onchange=()=>{const next=new URL(location.href);next.pathname='/'+select.value+'/'+parts.join('/')+(location.pathname.endsWith('/')?'/':'');location.assign(next.href)};
label.append(select);box.append(label);document.body.append(box);
fetch('https://raw.githubusercontent.com/rust-lang/rust/stable/RELEASES.md',{cache:'no-cache',signal:AbortSignal.timeout(15000)})
 .then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.text()})
 .then(text=>{
  const releases=[...new Set([...text.matchAll(/^Version (1\.\d+\.\d+)\s/mg)].map(m=>m[1]))].sort((a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]});
  if(!releases.length)return;
  const selected=select.value;
  select.replaceChildren(...[...new Set(['stable','beta','nightly',...releases,selected])].map(v=>new Option(v,v)));
  select.value=selected;
 }).catch(()=>{});
})();
