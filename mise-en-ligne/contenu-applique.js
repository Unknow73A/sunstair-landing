/* SunStair : applique les textes et photos modifiés dans l'espace « Modifier le site » (admin/).
   Chargé juste après contenu.js et avant dc-mini.js. Sans contenu.js, la page reste telle quelle. */
(function () {
  'use strict';
  var norm = function (t) { return String(t).replace(/\s+/g, ' ').trim(); };
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\?.*$/, '');
  if (!/\.html$/.test(page)) page = page ? page + '.html' : 'index.html';

  function appliquer(C) {
    if (!C || typeof C !== 'object') return;
    var P = (C.pages && C.pages[page]) || {};
    var textes = P.textes || {}, photos = P.photos || {};
    var co = C.coord || {};
    var rempl = [];
    if (co.tel) rempl.push(['[VOTRE TÉLÉPHONE]', co.tel]);
    if (co.email) rempl.push(['[VOTRE E-MAIL]', co.email]);
    if (co.siret) rempl.push(['[À COMPLÉTER]', co.siret]);

    var tpl = document.getElementById('dc-tpl');
    var racine = tpl ? tpl.content : document.body;
    if (!racine) return;

    var w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, null);
    var n, liste = [];
    while ((n = w.nextNode())) liste.push(n);
    liste.forEach(function (t) {
      var p = t.parentNode && t.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE') return;
      var brut = t.data, cle = norm(brut);
      if (!cle || cle.indexOf('{{') >= 0) return;
      var neuf = brut;
      if (Object.prototype.hasOwnProperty.call(textes, cle) && typeof textes[cle] === 'string') {
        var debut = /^\s/.test(brut) ? ' ' : '', fin = /\s$/.test(brut) ? ' ' : '';
        neuf = debut + textes[cle] + fin;
      }
      rempl.forEach(function (r) { neuf = neuf.split(r[0]).join(r[1]); });
      if (neuf !== brut) t.data = neuf;
    });

    Array.prototype.forEach.call(racine.querySelectorAll('img[src]'), function (im) {
      var s = im.getAttribute('src');
      var o = photos[s];
      if (o && typeof o === 'object' && o.src) {
        im.setAttribute('src', o.src);
        if (typeof o.alt === 'string' && o.alt) im.setAttribute('alt', o.alt);
      }
    });

    /* Questions fréquentes de la page restaurants : liste dans le script du composant */
    var sc = document.querySelector('script[data-dc-script]');
    if (sc && Array.isArray(P.faq) && P.faq.length) {
      var faq = P.faq.filter(function (q) { return q && norm(q.q) && norm(q.r); })
        .map(function (q) { return { q: String(q.q), r: String(q.r) }; });
      if (faq.length) {
        var js = sc.textContent;
        var nv = js.replace(/faq: \[\n[\s\S]*?\n\]/, function () { return 'faq: ' + JSON.stringify(faq); });
        if (nv !== js) sc.textContent = nv;
      }
    }
    if (sc && rempl.length) {
      var js2 = sc.textContent, nv2 = js2;
      rempl.forEach(function (r) { nv2 = nv2.split(r[0]).join(r[1]); });
      if (nv2 !== js2) sc.textContent = nv2;
    }
  }

  window.SunStairContenu = { appliquer: appliquer };
  var apercu = /[?&]apercu=1\b/.test(location.search);
  if (apercu && document.currentScript) {
    /* Aperçu du brouillon : réservé à la personne connectée à l'espace admin */
    var base = document.currentScript.src.replace(/[^\/]*$/, '');
    document.write('<script src="' + base + 'admin/brouillon.php?t=' + Date.now() + '"><\/script>' +
      '<script>SunStairContenu.appliquer(window.CONTENU_BROUILLON)<\/script>');
  } else {
    appliquer(window.CONTENU);
  }
})();
