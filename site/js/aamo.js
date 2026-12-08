/* AAMO — comportements. Tout le contenu reste lisible sans ce script. */
(function () {
  var REFS = window.AAMO_REFS || {};
  var CATS = window.AAMO_CATS || {};
  var root = document.documentElement.getAttribute('data-root') || '';

  /* Menu mobile */
  var tog = document.querySelector('.menu-toggle');
  var nav = document.getElementById('nav');
  if (tog && nav) {
    tog.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      tog.setAttribute('aria-expanded', open ? 'true' : 'false');
      tog.textContent = open ? 'Fermer' : 'Menu';
    });
  }

  /* Entrées des sections */
  var rev = document.querySelectorAll('[data-reveal]');
  rev.forEach(function (el) { Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--r', i); }); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px 12% 0px', threshold: 0 });
    rev.forEach(function (el) { io.observe(el); });
    var sweep = function () { rev.forEach(function (el) { if (!el.classList.contains('in') && el.getBoundingClientRect().top < window.innerHeight * 1.1) el.classList.add('in'); }); };
    window.addEventListener('scroll', sweep, { passive: true }); window.addEventListener('load', sweep);
  } else { rev.forEach(function (el) { el.classList.add('in'); }); }

  /* La couronne : pointer une mission la nomme sous le titre */
  var hero = document.querySelector('.ring-hero');
  if (hero) {
    var out = hero.querySelector('[data-project]');
    var show = function (a) {
      var r = REFS[a.getAttribute('data-ref')]; if (!r) return;
      out.innerHTML = '<strong>' + esc(r.objet) + '</strong><br>' + esc(r.annee) + ' · ' + esc(r.lieu || r.client);
      hero.classList.add('dim');
    };
    hero.querySelectorAll('.ring a').forEach(function (a) {
      a.addEventListener('mouseenter', function () { show(a); });
      a.addEventListener('focus', function () { show(a); });
      a.addEventListener('mouseleave', function () { hero.classList.remove('dim'); });
      a.addEventListener('blur', function () { hero.classList.remove('dim'); });
    });
  }

  /* L'atlas : filtres par métier et fiche de la mission pointée */
  document.querySelectorAll('.atlas').forEach(function (atlas) {
    var detail = atlas.querySelector('.detail');
    var pts = atlas.querySelectorAll('.pt');
    var current = null;
    function fill(id) {
      var r = REFS[id]; if (!r || !detail) return;
      var c = CATS[r.cat];
      detail.style.setProperty('--c', 'var(--' + r.cat + ')');
      detail.innerHTML =
        '<img src="' + root + 'img/refs/' + id + '.jpg" alt="' + esc(r.objet) + '" width="400" height="300">' +
        '<div class="meta"><p class="years"><span class="sw"></span><span class="num">' + esc(r.annee) + '</span> · ' + esc(r.lieu || '') + '</p>' +
        '<p class="dt">' + esc(r.objet) + '</p><p class="client">' + esc(r.client) + '</p><p class="mission">' + esc(r.mission) + '</p>' +
        '<a class="link" href="' + root + 'nos-references/' + c.slug + '/index.html#' + id + '">Lire la fiche ' + (c.short || '') + ' <span class="arrow">→</span></a></div>';
      pts.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-ref') === id); });
      current = id;
    }
    pts.forEach(function (p) {
      var id = p.getAttribute('data-ref');
      p.addEventListener('mouseenter', function () { fill(id); });
      p.addEventListener('focus', function () { fill(id); });
      p.addEventListener('click', function (e) { if (current !== id || window.matchMedia('(hover: none)').matches) { e.preventDefault(); fill(id); detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
    });
    atlas.querySelectorAll('.filter').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        var active = {};
        atlas.querySelectorAll('.filter').forEach(function (f) { active[f.getAttribute('data-cat')] = f.getAttribute('aria-pressed') === 'true'; });
        var shown = 0;
        pts.forEach(function (p) { var vis = active[p.getAttribute('data-cat')]; if (vis) { p.removeAttribute('hidden'); shown++; } else p.setAttribute('hidden', ''); });
        var tot = atlas.querySelector('[data-total]'); if (tot) tot.textContent = shown;
      });
    });
    var first = atlas.getAttribute('data-first'); if (first) fill(first);
  });

  /* Trois métiers : la définition s'affiche dans la colonne de droite */
  var trades = document.querySelector('.trades');
  if (trades) {
    var ex = trades.querySelector('.explain');
    var def = ex.innerHTML;
    trades.querySelectorAll('li button').forEach(function (b) {
      var put = function () {
        trades.querySelectorAll('li button.on').forEach(function (o) { o.classList.remove('on'); });
        b.classList.add('on');
        ex.innerHTML = '<p class="title">' + esc(b.textContent) + '</p><p>' + esc(b.getAttribute('data-def')) + '</p>';
      };
      b.addEventListener('mouseenter', put); b.addEventListener('focus', put);
    });
    trades.addEventListener('mouseleave', function () { trades.querySelectorAll('li button.on').forEach(function (o) { o.classList.remove('on'); }); ex.innerHTML = def; });
  }

  /* En cours : l'image de la mission survolée */
  var peek = document.querySelector('.current .peek');
  if (peek) {
    var pimg = peek.querySelector('img'), pcap = peek.querySelector('figcaption');
    document.querySelectorAll('.current li a').forEach(function (a) {
      var put = function () { var id = a.getAttribute('data-ref'); var r = REFS[id]; if (!r) return; pimg.src = root + 'img/refs/' + id + '.jpg'; pimg.alt = r.objet; pcap.textContent = r.objet + ' · ' + (r.lieu || r.client); };
      a.addEventListener('mouseenter', put); a.addEventListener('focus', put);
    });
  }

  /* Planche-contact : nommer la vignette pointée dans la barre fixe */
  document.querySelectorAll('.sheet').forEach(function (sheet) {
    var bar = sheet.querySelector('.sheet-bar'); if (!bar) return;
    var def = bar.innerHTML;
    sheet.querySelectorAll('.frames a').forEach(function (a) {
      var put = function () { var r = REFS[a.getAttribute('data-ref')]; if (!r) return; sheet.classList.add('dim'); bar.innerHTML = '<span class="y num">' + esc(r.annee) + '</span><span class="t">' + esc(r.objet) + '</span><span class="c">' + esc(r.client) + '<br>' + esc(r.mission) + '</span>'; };
      var off = function () { sheet.classList.remove('dim'); bar.innerHTML = def; };
      a.addEventListener('mouseenter', put); a.addEventListener('focus', put);
      a.addEventListener('mouseleave', off); a.addEventListener('blur', off);
    });
  });

  /* Composeurs : un message prêt à envoyer, sans serveur */
  document.querySelectorAll('form[data-mailto]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var el = f.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      var subj = v('sujet') || ('Projet' + (v('organisation') ? ' — ' + v('organisation') : ''));
      var body = 'Bonjour,\n\n' + (v('message') || v('sujet') || '') + '\n\n' + (v('nom') ? v('nom') : '') + (v('organisation') ? '\n' + v('organisation') : '');
      window.location.href = 'mailto:contact@aamo.fr?subject=' + encodeURIComponent('[aamo.fr] ' + subj) + '&body=' + encodeURIComponent(body);
    });
  });

  /* Heure de Lyon dans le pied de page */
  var t = document.querySelector('[data-time]');
  if (t) {
    var tick = function () { try { t.textContent = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date()); } catch (e) {} };
    tick(); setInterval(tick, 30000);
  }

  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
})();
