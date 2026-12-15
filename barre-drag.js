/* SunStair : glisser la barre flottante (tablette). Maintenir « Déplacer », tirer, lâcher près d'un bord. */
(function () {
  function init(cfg) {
    var drag = null, bloquerClic = false;
    var css = document.createElement('style');
    css.textContent =
      '.sbd-zone{position:fixed;z-index:9998;border:3px dashed rgba(29,42,36,.35);border-radius:16px;background:rgba(255,255,255,.35);pointer-events:none;display:flex;align-items:center;justify-content:center;font:700 15px system-ui,sans-serif;color:#1D2A24;transition:background .12s}' +
      '.sbd-zone.on{background:rgba(31,107,74,.28);border-color:#1F6B4A;border-style:solid}' +
      '.sbd-zone span{background:#FFFFFF;padding:6px 10px;border-radius:10px;box-shadow:0 4px 12px rgba(0,0,0,.18)}' +
      '.sbd-fantome{position:fixed;z-index:9999;pointer-events:none;opacity:.92;transform:scale(.9);box-shadow:0 18px 40px rgba(0,0,0,.35)!important;margin:0!important}' +
      cfg.poignee + '{touch-action:none;user-select:none;-webkit-user-select:none}';
    document.head.appendChild(css);

    function boite() {
      var r = document.querySelector(cfg.boite).getBoundingClientRect();
      var t = Math.max(r.top, 0), b = Math.min(r.bottom, innerHeight);
      return { l: r.left, r: r.right, t: t, b: b, w: r.width, h: Math.max(b - t, 1) };
    }
    function zones(B) {
      var e = 96, f = 84;
      return {
        gauche: [B.l, B.t, e, B.h], droite: [B.r - e, B.t, e, B.h],
        haut: [B.l, B.t, B.w, f], bas: [B.l, B.b - f, B.w, f]
      };
    }
    function proche(x, y, B) {
      var d = { gauche: (x - B.l) / B.w, droite: (B.r - x) / B.w, haut: (y - B.t) / B.h, bas: (B.b - y) / B.h }, m = 'gauche';
      for (var k in d) if (d[k] < d[m]) m = k;
      return m;
    }
    var noms = { gauche: 'À gauche', droite: 'À droite', haut: 'En haut', bas: 'En bas' };

    function commencer() {
      var B = boite(), Z = zones(B);
      drag.zones = {};
      for (var k in Z) {
        var z = document.createElement('div');
        z.className = 'sbd-zone';
        z.style.cssText = 'left:' + Z[k][0] + 'px;top:' + Z[k][1] + 'px;width:' + Z[k][2] + 'px;height:' + Z[k][3] + 'px';
        z.innerHTML = '<span>' + noms[k] + '</span>';
        document.body.appendChild(z);
        drag.zones[k] = z;
      }
      var barre = document.querySelector(cfg.barre);
      if (barre) {
        var r = barre.getBoundingClientRect(), g = barre.cloneNode(true);
        g.className += ' sbd-fantome';
        g.removeAttribute('id');
        g.setAttribute('aria-hidden', 'true');
        g.style.width = r.width + 'px';
        g.style.height = r.height + 'px';
        drag.dx = drag.x0 - r.left; drag.dy = drag.y0 - r.top;
        (document.querySelector(cfg.boite) || document.body).appendChild(g);
        drag.fantome = g;
        barre.style.opacity = '.3';
        drag.barre = barre;
      }
      drag.actif = true;
      try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    }
    function bouger(x, y) {
      if (drag.fantome) { drag.fantome.style.left = (x - drag.dx) + 'px'; drag.fantome.style.top = (y - drag.dy) + 'px'; }
      var p = proche(x, y, boite());
      drag.pos = p;
      for (var k in drag.zones) drag.zones[k].classList.toggle('on', k === p);
    }
    function nettoyer() {
      if (!drag) return;
      for (var k in drag.zones || {}) drag.zones[k].remove();
      if (drag.fantome) drag.fantome.remove();
      if (drag.barre) drag.barre.style.opacity = '';
      clearTimeout(drag.minuteur);
      drag = null;
    }

    document.addEventListener('pointerdown', function (e) {
      var h = e.target.closest && e.target.closest(cfg.poignee);
      if (!h) { var ef = document.elementFromPoint(e.clientX, e.clientY); h = ef && ef.closest && ef.closest(cfg.poignee); }
      if (!h || e.button > 0) return;
      drag = { x0: e.clientX, y0: e.clientY, id: e.pointerId, actif: false };
      // appui long (doigt) : la barre se détache sans bouger
      drag.minuteur = setTimeout(function () { if (drag && !drag.actif) { commencer(); bouger(drag.x0, drag.y0); } }, 350);
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.actif) {
        if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 10) return;
        clearTimeout(drag.minuteur);
        commencer();
      }
      e.preventDefault();
      bouger(e.clientX, e.clientY);
    }, { capture: true, passive: false });
    function fin(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.actif && e.type === 'pointerup' && drag.pos) {
        bloquerClic = true;
        setTimeout(function () { bloquerClic = false; }, 400);
        var p = drag.pos;
        nettoyer();
        try { localStorage.setItem('sunstair-barre', p); } catch (x) {}
        cfg.appliquer(p);
      } else {
        if (drag.actif) { bloquerClic = true; setTimeout(function () { bloquerClic = false; }, 400); }
        nettoyer();
      }
    }
    document.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { capture: true, passive: false });
    document.addEventListener('pointerup', fin, true);
    document.addEventListener('pointercancel', fin, true);
    window.addEventListener('click', function (e) {
      if (bloquerClic && e.target.closest && e.target.closest(cfg.poignee)) { e.stopPropagation(); e.preventDefault(); bloquerClic = false; }
    }, true);
    window.addEventListener('contextmenu', function (e) {
      if (e.target.closest && e.target.closest(cfg.poignee)) e.preventDefault();
    }, true);
  }
  window.SunStairBarreDrag = init;
})();
