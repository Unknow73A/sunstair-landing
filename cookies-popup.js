/* SunStair : fenêtre d'information cookies (aucun traceur, donc rien à accepter).
   Elle revient à chaque nouvelle ouverture du site (mémoire de session seulement). */
(function () {
  var CLE = 'sunstair-cookies-vu';
  var css = '.ck-fond{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));background:rgba(16,16,16,.35)}' +
    '.ck{width:100%;max-width:520px;background:#fff;color:#141414;border-radius:20px;padding:20px 20px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font:16px/1.5 Inter,system-ui,sans-serif}' +
    '.ck h2{margin:0 0 8px;font-size:20px;line-height:1.25;display:flex;align-items:center;gap:10px}' +
    '.ck p{margin:0 0 10px;color:#3D3D3D}.ck b{color:#141414}' +
    '.ck-b{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}' +
    '.ck-b button,.ck-b a{flex:1 1 150px;min-height:48px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;font:700 16px/1 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
    '.ck-ok{background:#FFB020;color:#141414;border:0}.ck-plus{background:#fff;color:#141414;border:1.5px solid #141414}' +
    '.ck-b button:focus-visible,.ck-b a:focus-visible{outline:3px solid #1F5A43;outline-offset:2px}';
  function ouvrir() {
    if (document.querySelector('.ck-fond')) return;
    if (!document.getElementById('ck-css')) { var s = document.createElement('style'); s.id = 'ck-css'; s.textContent = css; document.head.appendChild(s); }
    var f = document.createElement('div'); f.className = 'ck-fond';
    f.innerHTML = '<div class="ck" role="dialog" aria-modal="true" aria-labelledby="ck-t">' +
      '<h2 id="ck-t"><span aria-hidden="true">🍪</span> Cookies</h2>' +
      '<p><b>Aucun cookie publicitaire, aucun suivi de vos visites.</b> Rien n\u2019est envoyé à Google ni à une autre société.</p>' +
      '<p>Votre navigateur garde seulement vos choix dans les démos et une copie du site pour l\u2019ouvrir sans internet. Ces données restent sur votre appareil.</p>' +
      '<div class="ck-b"><a class="ck-plus" href="cookies.html">En savoir plus</a><button type="button" class="ck-ok">J\u2019ai compris</button></div></div>';
    function fermer() { try { sessionStorage.setItem(CLE, '1'); } catch (e) {} f.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') fermer(); }
    f.querySelector('.ck-ok').addEventListener('click', fermer);
    f.addEventListener('click', function (e) { if (e.target === f) fermer(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(f);
    f.querySelector('.ck-ok').focus();
  }
  window.SunStairCookies = ouvrir;
  /* Le lien « Cookies » du pied de page ouvre la fenêtre */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="cookies.html"]');
    if (a && !a.closest('.ck')) { e.preventDefault(); ouvrir(); }
  });
  var vu = false; try { vu = sessionStorage.getItem(CLE) === '1'; } catch (e) {}
  if (!vu) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(ouvrir, 600); }); else setTimeout(ouvrir, 600); }
})();
