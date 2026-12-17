/* Petit moteur d'affichage pour la page restaurant SunStair (code maison). */
(function(){
'use strict';
var tpl=document.getElementById('dc-tpl'), src=document.querySelector('script[data-dc-script]');
var root=document.getElementById('dc-root');
if(!tpl||!src||!root)return;
var HOLE=/\{\{\s*([^}]*?)\s*\}\}/g, WHOLE=/^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
function lit(p,sc){
  if(p==='true')return true; if(p==='false')return false; if(p==='null')return null; if(p==='undefined')return undefined;
  if(/^-?\d+(\.\d+)?$/.test(p))return +p;
  var m=/^(['"])(.*)\1$/.exec(p); if(m)return m[2];
  var parts=p.split('.'), v=sc;
  for(var i=0;i<parts.length;i++){ if(v==null)return undefined; v=v[parts[i]]; }
  return v;
}
function interp(s,sc){ return s.replace(HOLE,function(_,p){var v=lit(p,sc);return v==null||v===false?'':String(v)}); }
/* helmet -> head */
var helm=tpl.content.querySelector('helmet');
if(helm){ Array.prototype.slice.call(helm.childNodes).forEach(function(n){ if(n.nodeType===1)document.head.appendChild(document.importNode(n,true)); }); helm.parentNode.removeChild(helm); }
var EV={onclick:'click',onpointerdown:'pointerdown',onpointerup:'pointerup',onpointerleave:'pointerleave',onpointercancel:'pointercancel',ontouchstart:'touchstart',ontouchend:'touchend',oncontextmenu:'contextmenu',oninput:'input',onkeydown:'keydown',onfocus:'focus',onblur:'blur',onsubmit:'submit'};
/* vnodes */
function build(t,sc,out){
  if(t.nodeType===3){ var s=t.nodeValue; out.push({t:3,v:s.indexOf('{{')<0?s:interp(s,sc)}); return; }
  if(t.nodeType!==1)return;
  var tag=t.localName;
  if(tag==='sc-if'){ var c=lit((WHOLE.exec(t.getAttribute('value')||'')||[])[1]||'',sc); if(c)kids(t,sc,out); return; }
  if(tag==='sc-for'){
    var l=lit((WHOLE.exec(t.getAttribute('list')||'')||[])[1]||'',sc), as=t.getAttribute('as')||'item';
    if(l&&l.length)for(var i=0;i<l.length;i++){ var s2=Object.create(sc); s2[as]=l[i]; s2.$index=i; kids(t,s2,out); }
    return;
  }
  var n={t:1,tag:tag,ns:t.namespaceURI,a:{},h:{},val:undefined,ch:[]};
  var at=t.attributes;
  for(var k=0;k<at.length;k++){
    var nm=at[k].name, av=at[k].value;
    if(nm.indexOf('hint-')===0)continue;
    var w=WHOLE.exec(av), v= w? lit(w[1],sc) : (av.indexOf('{{')<0?av:interp(av,sc));
    if(EV[nm]||nm==='onchange'){
      if(typeof v==='function'){
        if(nm==='onchange'){ var ty=(t.getAttribute('type')||'').toLowerCase(); n.h[(tag==='select'||ty==='file'||ty==='checkbox'||ty==='radio')?'change':'input']=v; }
        else n.h[EV[nm]]=v;
      }
      continue;
    }
    if(nm==='value'&&(tag==='input'||tag==='textarea'||tag==='select')){ n.val=v==null?'':String(v); continue; }
    if(v==null)continue;
    if(v===false){ if(nm.indexOf('aria-')===0)n.a[nm]='false'; continue; }
    if(v===true){ n.a[nm]=nm.indexOf('aria-')===0?'true':''; continue; }
    if(typeof v==='function'||typeof v==='object')continue;
    n.a[nm]=String(v);
  }
  kids(tag==='template'?t.content:t,sc,n.ch);
  out.push(n);
}
function kids(t,sc,out){ for(var c=t.firstChild;c;c=c.nextSibling)build(c,sc,out); }
/* dom */
function listen(el,type){
  el.__l=el.__l||{}; if(el.__l[type])return; el.__l[type]=1;
  el.addEventListener(type,function(e){ var f=el.__h&&el.__h[type]; if(f)f(e); });
}
function make(v){
  if(v.t===3)return document.createTextNode(v.v);
  var el=document.createElementNS(v.ns,v.tag);
  for(var k in v.a)el.setAttribute(k,v.a[k]);
  el.__h=v.h; for(var e in v.h)listen(el,e);
  for(var i=0;i<v.ch.length;i++)el.appendChild(make(v.ch[i]));
  if(v.val!==undefined)el.value=v.val;
  return el;
}
function same(d,v){ return v.t===3? d.nodeType===3 : (d.nodeType===1&&d.localName===v.tag&&d.namespaceURI===v.ns); }
function patch(el,v){
  var old=el.attributes, k;
  for(var i=old.length-1;i>=0;i--){ k=old[i].name; if(!(k in v.a)&&!(k==='open'&&el.localName==='details'))el.removeAttribute(k); }
  for(k in v.a)if(el.getAttribute(k)!==v.a[k])el.setAttribute(k,v.a[k]);
  el.__h=v.h; for(var e in v.h)listen(el,e);
  morph(el,v.ch);
  if(v.val!==undefined&&el.type!=='file'&&el.value!==v.val)el.value=v.val;
}
function morph(p,list){
  var d=p.firstChild, i=0;
  for(;i<list.length;i++){
    var v=list[i];
    if(d&&same(d,v)){
      if(v.t===3){ if(d.nodeValue!==v.v)d.nodeValue=v.v; } else patch(d,v);
      d=d.nextSibling;
    } else { var nn=make(v); p.insertBefore(nn,d||null); }
  }
  while(d){ var nx=d.nextSibling; p.removeChild(d); d=nx; }
}
/* composant */
function DCLogic(props){ this.props=props||{}; this.state={}; }
var comp, queued=false;
DCLogic.prototype.setState=function(o,cb){
  if(typeof o==='function')o=o(this.state,this.props);
  if(o)Object.assign(this.state,o);
  schedule(); if(cb)Promise.resolve().then(cb);
};
DCLogic.prototype.forceUpdate=function(cb){ schedule(); if(cb)Promise.resolve().then(cb); };
function schedule(){ if(queued)return; queued=true; Promise.resolve().then(function(){ queued=false; render(); }); }
var mounted=false;
function render(){
  var vals=comp.renderVals?comp.renderVals():{};
  var out=[]; kids(tpl.content,vals,out); morph(root,out);
  if(!mounted){ mounted=true; if(comp.componentDidMount)comp.componentDidMount(); }
  else if(comp.componentDidUpdate)comp.componentDidUpdate();
}
var props={};
try{ var dp=JSON.parse(src.getAttribute('data-props')||'{}'); for(var k in dp)if(dp[k]&&'default'in dp[k])props[k]=dp[k]['default']; }catch(e){}
var C=new Function('DCLogic',src.textContent+'\n;return Component;')(DCLogic);
comp=new C(props); if(!comp.state)comp.state={};
render();
window.__dcComp=comp;
})();
