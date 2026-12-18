/* SunStair : « Être rappelé » s'ouvre dans une fenêtre flottante au lieu de descendre en bas de la page.
   Sans JavaScript, les liens gardent leur comportement normal (#inscription). */
(function(){
'use strict';
if(typeof HTMLDialogElement==='undefined')return;
var dlg=null, retour=null;
var css='dialog.ss-rappel{font-family:Inter,system-ui,sans-serif;color:#101010;line-height:1.45;padding:0;border:0;background:transparent;width:min(940px,94vw);max-width:none;max-height:92vh;overflow:auto;overscroll-behavior:contain}'+
 'dialog.ss-rappel::backdrop{background:rgba(0,0,0,.6)}dialog.ss-rappel .ss-in{position:relative}'+
 'dialog.ss-rappel .ss-in>*:first-child{margin:0!important}'+
 'dialog.ss-rappel h2{padding-right:48px}'+
 '.ss-x{position:absolute;top:12px;right:12px;z-index:2;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#101010;font:700 22px/1 Inter,system-ui,sans-serif;cursor:pointer;display:grid;place-items:center}'+
 '.ss-x:focus-visible{outline:3px solid #FFC21A;outline-offset:3px}';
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
  d.addEventListener('lead-ok',function(){setTimeout(function(){d.close()},50)});
  document.body.appendChild(d);return d;
}
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('a[href="#inscription"],[data-vers="inscription"]'):null;
  if(!t||t.closest('#inscription')||t.closest('dialog'))return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.button>0)return;
  if(!dlg||!dlg.isConnected)dlg=creer(); if(!dlg)return;
  e.preventDefault();e.stopPropagation();retour=t;
  dlg.showModal();var i=dlg.querySelector('input');if(i&&matchMedia('(pointer:fine)').matches)i.focus();
},true);
})();
