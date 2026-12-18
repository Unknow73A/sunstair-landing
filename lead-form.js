/* Formulaire « Être rappelé » : enregistre la demande dans la liste privée de SunStair. */
(function(){
'use strict';
var dbP=null;
function db(){ if(!dbP){ dbP=(window.claude&&window.claude.use)?Promise.race([window.claude.use('db'),new Promise(function(r){setTimeout(function(){r(null)},12000)})]):Promise.resolve(null); } return dbP; }
function toast(txt,ok){
  var t=document.getElementById('lead-toast');
  if(!t){ t=document.createElement('div'); t.id='lead-toast'; t.setAttribute('role','status'); t.setAttribute('aria-live','polite');
    t.style.cssText='position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;max-width:min(92vw,460px);padding:14px 18px;border-radius:12px;font:600 15px/1.4 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);text-align:center';
    document.body.appendChild(t); }
  var hote=document.querySelector('dialog[open]')||document.body; if(t.parentNode!==hote)hote.appendChild(t);
  t.textContent=txt; t.style.background=ok?'#1F5A43':'#FFFFFF'; t.style.color=ok?'#FFFFFF':'#101010'; t.style.border=ok?'0':'2px solid #C8312B';
  clearTimeout(t._h); t._h=setTimeout(function(){ if(t.parentNode)t.parentNode.removeChild(t); },ok?7000:9000);
}
function id(){ var a=new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2)}).join(''); }
var occupe=false;
function envoyer(f){
  var b=f.querySelector('[data-lead-send]'); if(!b||occupe)return;
  var ins=f.querySelectorAll('input'), nom=(ins[0].value||'').trim(), tel=(ins[1].value||'').trim();
  if(nom.length<2){ toast('Indiquez le nom de votre commerce.',false); ins[0].focus(); return; }
  var chiffres=tel.replace(/[^0-9]/g,'');
  if(!/^\+?[0-9 .\-()]{9,22}$/.test(tel)||chiffres.length<9||chiffres.length>15){ toast('Indiquez un numéro de téléphone valide, par exemple 06 12 34 56 78.',false); ins[1].focus(); return; }
  if(document.documentElement.hasAttribute('data-prototype')){ ins[0].value=''; ins[1].value=''; f.dispatchEvent(new CustomEvent('lead-ok',{bubbles:true})); toast('Prototype : rien n’est envoyé ni enregistré. Utilisez seulement des données fictives.',true); return; }
  occupe=true; var lib=b.textContent; b.textContent='Envoi…'; b.disabled=true;
  db().then(function(d){
    if(!d)throw new Error('indisponible');
    return d.doc('demandes/'+id()).set({type:f.getAttribute('data-lead')||'', commerce:nom.slice(0,60), telephone:tel.slice(0,22), date:new Date().toISOString(), statut:'a-rappeler'});
  }).then(function(){
    ins[0].value=''; ins[1].value='';
    f.dispatchEvent(new CustomEvent('lead-ok',{bubbles:true}));
    toast('Merci ! Votre demande est bien reçue. Je vous rappelle sous 48 h ouvrées.',true);
  }).catch(function(){
    toast('L’envoi n’a pas marché. Réessayez dans quelques minutes.',false);
  }).then(function(){ occupe=false; b.textContent=lib; b.disabled=false; });
}
/* accès discret à la liste : 5 appuis rapides sur le logo SunStair */
var taps=[];
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('header a[href="#haut"], .hd img'):null; if(!t)return;
  var n=Date.now(); taps=taps.filter(function(x){return n-x<4000}); taps.push(n);
  if(taps.length>=5){ taps=[]; e.preventDefault(); location.href='demandes.html'; }
},true);
document.addEventListener('submit',function(e){ var f=e.target; if(!(f&&f.hasAttribute&&f.hasAttribute('data-lead')))return; e.preventDefault(); envoyer(f); },true);
})();
