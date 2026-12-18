/* SunStair : « Être rappelé » s'ouvre dans une fenêtre flottante au lieu de descendre en bas de la page.
   Sans JavaScript, les liens gardent leur comportement normal (#inscription). */
(function(){
'use strict';
if(typeof HTMLDialogElement==='undefined')return;
var dlg=null, retour=null;
var css='dialog.ss-rappel{font-family:Inter,system-ui,sans-serif;color:#101010;line-height:1.45;padding:0;border:0;background:#101010;border-radius:16px;width:min(360px,calc(100vw - 16px));max-width:none;max-height:calc(100vh - 16px);overflow:visible;margin:0;position:fixed;inset:auto}'+
 'dialog.ss-rappel::before{content:"";position:absolute;top:-8px;left:var(--px,50%);width:16px;height:16px;margin-left:-8px;background:#101010;transform:rotate(45deg);border-radius:3px}'+
 'dialog.ss-rappel.ss-haut::before{top:auto;bottom:-8px}'+
 'dialog.ss-rappel .ss-in{max-height:calc(100vh - 16px);overflow:auto;overscroll-behavior:contain;border-radius:16px}'+
 'dialog.ss-rappel::backdrop{background:rgba(0,0,0,.25)}dialog.ss-rappel .ss-in{position:relative}'+
 /* version compacte : une seule colonne, textes plus petits */
 'dialog.ss-rappel .ss-in>*:not(.ss-x){margin:0!important;display:flex!important;flex-direction:column!important;gap:12px!important;padding:20px!important;border-radius:16px!important;box-shadow:0 14px 40px rgba(0,0,0,.35)}'+
 'dialog.ss-rappel .ss-in>*:not(.ss-x)>*{flex:none!important;width:100%;gap:10px!important}'+
 'dialog.ss-rappel h2{font-size:21px!important;line-height:1.15!important;padding-right:40px;margin:0!important}'+
 'dialog.ss-rappel p{font-size:14px!important;margin:6px 0 0!important}'+
 'dialog.ss-rappel label{font-size:14px!important;gap:4px!important}'+
 'dialog.ss-rappel input{padding:10px 12px!important;font-size:16px!important}'+
 'dialog.ss-rappel button[data-lead-send]{padding:12px 16px!important;font-size:15px!important;margin-top:2px!important}'+
 'dialog.ss-rappel form span{font-size:12px!important}'+
 '.ss-x{position:absolute;top:10px;right:10px;z-index:2;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#101010;font:700 22px/1 Inter,system-ui,sans-serif;cursor:pointer;display:grid;place-items:center}'+
 '.ss-x:focus-visible{outline:3px solid #FFC21A;outline-offset:3px}';
/* place la fenêtre juste sous le bouton cliqué, alignée sur lui, sans sortir de l'écran */
function placer(d,t){
  var r=t.getBoundingClientRect(),w=d.offsetWidth,h=d.offsetHeight,vw=innerWidth,vh=innerHeight;
  /* sous le bouton, alignée sur son bord gauche, avec une petite pointe vers lui */
  var left=Math.min(Math.max(8,r.left-16),vw-w-8), top=r.bottom+12, haut=false;
  if(top+h>vh-8){top=Math.max(8,r.top-h-12);haut=true}
  if(top+h>vh-8)top=Math.max(8,vh-h-8);
  d.style.left=left+'px';d.style.top=top+'px';
  d.style.setProperty('--px',Math.min(Math.max(20,r.left+r.width/2-left),w-20)+'px');d.classList.toggle('ss-haut',haut);
}
function creer(){
  var src=document.querySelector('#inscription'); if(!src)return null;
  var bloc=src.firstElementChild; if(!bloc||!bloc.querySelector('form[data-lead]'))return null;
  if(!document.getElementById('ss-rappel-css')){var s=document.createElement('style');s.id='ss-rappel-css';s.textContent=css;document.head.appendChild(s)}
  var d=document.createElement('dialog');d.className='ss-rappel';d.setAttribute('aria-labelledby','ss-rappel-t');
  var w=document.createElement('div');w.className='ss-in '+(src.className||'');
  var c=bloc.cloneNode(true);c.querySelectorAll('[id]').forEach(function(n){n.removeAttribute('id')});
  var h=c.querySelector('h2');if(h)h.id='ss-rappel-t';
  var x=document.createElement('button');x.type='button';x.className='ss-x';x.setAttribute('aria-label','Fermer');x.textContent='×';
  x.addEventListener('click',function(){d.close()});
  w.appendChild(c);w.appendChild(x);d.appendChild(w);
  d.addEventListener('click',function(e){if(e.target===d)d.close()});
  d.addEventListener('close',function(){var t=document.getElementById('lead-toast');if(t&&d.contains(t))document.body.appendChild(t);if(retour&&retour.focus)retour.focus()});
  addEventListener('resize',function(){if(d.open&&retour)placer(d,retour)});
  d.addEventListener('lead-ok',function(){setTimeout(function(){d.close()},50)});
  document.body.appendChild(d);return d;
}
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('a[href="#inscription"],[data-vers="inscription"]'):null;
  if(!t||t.closest('#inscription')||t.closest('dialog'))return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.button>0)return;
  if(!dlg||!dlg.isConnected)dlg=creer(); if(!dlg)return;
  e.preventDefault();e.stopPropagation();retour=t;
  dlg.showModal();placer(dlg,t);var i=dlg.querySelector('input');if(i&&matchMedia('(pointer:fine)').matches)i.focus();
},true);
})();
