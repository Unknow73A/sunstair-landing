/* SunStair : bandeau d'information cookies (aucun traceur, donc rien à accepter). Il ne bloque pas la page.
   Elle revient à chaque nouvelle ouverture du site (mémoire de session seulement). */
(function () {
  var CLE = 'sunstair-cookies-vu';
  var css = '.ck-fond{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;justify-content:center;padding:0 12px calc(12px + env(safe-area-inset-bottom,0px));pointer-events:none}' +
    '.ck{pointer-events:auto;width:100%;max-width:760px;background:#fff;color:#141414;border:1px solid #E5E5E5;border-radius:16px;padding:14px 16px;box-shadow:0 8px 28px rgba(0,0,0,.18);font:15px/1.45 Inter,system-ui,sans-serif;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}' +
    '.ck h2{margin:0;font-size:16px;line-height:1.3;display:flex;align-items:center;gap:8px;flex:1 1 100%}' +
    '.ck p{margin:0;color:#3D3D3D;flex:1 1 320px}.ck b{color:#141414}' +
    '.ck-b{display:flex;gap:8px;flex:0 0 auto}' +
    '.ck-b button,.ck-b a{min-height:44px;padding:0 16px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;font:700 16px/1 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
    '.ck-ok{background:#FFB020;color:#141414;border:0}.ck-plus{background:#fff;color:#141414;border:1.5px solid #141414}' +
    '.ck-b button:focus-visible,.ck-b a:focus-visible{outline:3px solid #1F5A43;outline-offset:2px}';
  function ouvrir(focus) {
    if (document.querySelector('.ck-fond')) return;
    if (!document.getElementById('ck-css')) { var s = document.createElement('style'); s.id = 'ck-css'; s.textContent = css; document.head.appendChild(s); }
    var f = document.createElement('div'); f.className = 'ck-fond';
    f.innerHTML = '<div class="ck" role="region" aria-labelledby="ck-t">' +
      '<h2 id="ck-t"><span aria-hidden="true">🍪</span> Cookies</h2>' +
      '<p><b>Aucun cookie publicitaire, aucun suivi.</b> Seuls vos choix dans les démos restent sur votre appareil.</p>' +
            '<div class="ck-b"><a class="ck-plus" href="cookies.html">En savoir plus</a><button type="button" class="ck-ok">J\u2019ai compris</button></div></div>';
    function fermer() { var r = f.contains(document.activeElement); try { sessionStorage.setItem(CLE, '1'); } catch (e) {} f.remove(); document.removeEventListener('keydown', esc); if (r) { var m = document.getElementById('contenu'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } } }
    function esc(e) { if (e.key === 'Escape') fermer(); }
    f.querySelector('.ck-ok').addEventListener('click', fermer);
    document.addEventListener('keydown', esc);
    /* Jamais dans #dc-root : le moteur de la page reconstruirait tout à chaque mise à jour. */
    var sk = document.querySelector('.saut'), dr = document.getElementById('dc-root');
    if (dr && dr.parentNode) dr.parentNode.insertBefore(f, dr.nextSibling);
    else if (sk && sk.parentNode) sk.parentNode.insertBefore(f, sk.nextSibling); else document.body.insertBefore(f, document.body.firstChild);
    if (focus) f.querySelector('.ck-ok').focus();
  }
  window.SunStairCookies = ouvrir;
  /* Le lien « Cookies » du pied de page ouvre la fenêtre */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="cookies.html"]');
    if (a && !a.closest('.ck')) { e.preventDefault(); ouvrir(true); }
  });
  var vu = false; try { vu = sessionStorage.getItem(CLE) === '1'; } catch (e) {}
  if (!vu) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(ouvrir, 600); }); else setTimeout(ouvrir, 600); }
})();
