/* Marrow Calendar — movimiento de la web. Sin librerías: todo es JS corriente.
   Sin JS (o con «reducir movimiento») la página se ve completa y quieta. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  // ---- barra de progreso + navegación + barra fija del móvil ----
  var bar = $('.progress'), nav = $('header.top'), sticky = $('.sticky-cta'), hero = $('.hero');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || 0, max = (d.documentElement.scrollHeight - innerHeight) || 1;
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, y / max) + ')';
    if (nav) nav.classList.toggle('scrolled', y > 24);
    if (sticky && hero) sticky.classList.toggle('show', y > hero.offsetHeight * 0.7);
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---- entradas al hacer scroll ----
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }
  if (hero) requestAnimationFrame(function () { setTimeout(function () { hero.classList.add('go'); }, 60); });

  // ---- inclinación 3D siguiendo el ratón (héroe y tarjeta del dato) ----
  function tiltify(el) {
    if (!el || reduce || !matchMedia('(hover:hover)').matches) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--mx', 0); el.style.setProperty('--my', 0); });
  }
  tiltify($('.hero-stage'));
  tiltify($('.showcase'));

  // ---- pantalla del héroe: ciclo de capturas con su apariencia ----
  var stage = $('.hero-stage');
  if (stage) {
    var shots = $$('.screen img', stage), chip = $('.theme-chip b', stage), dot = $('.theme-chip i', stage);
    var names = (stage.getAttribute('data-names') || '').split('|'), cols = (stage.getAttribute('data-colors') || '').split('|');
    var k = 0, timer = null;
    function show(n) {
      shots.forEach(function (im, i) { im.classList.toggle('on', i === n); });
      if (chip) { chip.textContent = names[n] || ''; }
      if (dot) { dot.style.setProperty('--c', cols[n] || ''); }
      k = n;
    }
    function play() { if (reduce || timer) return; timer = setInterval(function () { show((k + 1) % shots.length); }, 3600); }
    function stop() { clearInterval(timer); timer = null; }
    show(0); play();
    d.addEventListener('visibilitychange', function () { d.hidden ? stop() : play(); });
  }

  // ---- contadores ----
  function fmt(n, loc) { return n.toLocaleString(loc); }
  var counters = $$('[data-count]');
  if (counters.length) {
    var run = function (el) {
      var to = parseFloat(el.getAttribute('data-count')), loc = root.lang || 'es', t0 = null, dur = 1700, plus = el.getAttribute('data-suffix') || '';
      if (reduce) { el.firstChild.nodeValue = fmt(to, loc); return; }
      (function step(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        el.firstChild.nodeValue = fmt(Math.round(to * e), loc);
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    };
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { run(e.target); cio.unobserve(e.target); } }); }, { threshold: .5 });
      counters.forEach(function (c) { cio.observe(c); });
    }
  }

  // ---- relato (año → mes → día): la pantalla sigue al texto ----
  var steps = $$('.step'), sShots = $$('.story-visual .screen img');
  if (steps.length && 'IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = steps.indexOf(e.target);
        steps.forEach(function (s, j) { s.classList.toggle('on', j === i); });
        sShots.forEach(function (im, j) { im.classList.toggle('on', j === i); });
      });
    }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
    steps.forEach(function (s) { sio.observe(s); });
    if (steps[0]) steps[0].classList.add('on');
    if (sShots[0]) sShots[0].classList.add('on');
  } else { sShots.forEach(function (im, j) { im.classList.toggle('on', j === 0); }); steps.forEach(function (s) { s.classList.add('on'); }); }

  // ---- estudio de apariencias ----
  var studio = $('.studio');
  if (studio) {
    var sw = $$('.sw', studio), shotsT = $$('.screen img', studio);
    var nameEl = $('.studio-name', studio), descEl = $('.studio-desc', studio), tagEl = $('.studio-tag', studio);
    var pick = function (i) {
      var b = sw[i]; if (!b) return;
      sw.forEach(function (s, j) { s.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      shotsT.forEach(function (im, j) { im.classList.toggle('on', j === i); });
      nameEl.textContent = b.getAttribute('data-name'); descEl.textContent = b.getAttribute('data-desc');
      tagEl.textContent = b.getAttribute('data-plus') === '1' ? studio.getAttribute('data-plus') : studio.getAttribute('data-free');
      studio.style.setProperty('--stage-bg', b.getAttribute('data-bg'));
      studio.style.setProperty('--stage-rgb', b.getAttribute('data-rgb'));
      studio.style.setProperty('--stage-accent', b.getAttribute('data-accent'));
      studio.style.setProperty('--stage-ink', b.getAttribute('data-ink'));
      studio.style.setProperty('--stage-ink2', b.getAttribute('data-ink2'));
    };
    sw.forEach(function (b, i) { b.addEventListener('click', function () { auto = false; pick(i); }); });
    var auto = true, n = 0;
    pick(0);
    if (!reduce && 'IntersectionObserver' in window) {
      var vis = false;
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: .35 }).observe(studio);
      setInterval(function () { if (auto && vis) { n = (n + 1) % sw.length; pick(n); } }, 3200);
    }
  }

  // ---- relojes vivos (sello «atrasada» y cuenta atrás de la sección de tareas) ----
  var late = $('[data-late]'), soon = $('[data-soon]');
  function hms(s) { s = Math.max(0, Math.floor(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  if (late || soon) {
    var t0 = Date.now(), lateStart = late ? parseFloat(late.getAttribute('data-late')) : 0, soonLeft = soon ? parseFloat(soon.getAttribute('data-soon')) : 0;
    var tick = function () {
      var el = (Date.now() - t0) / 1000;
      if (late) late.textContent = '+' + hms(lateStart + el);
      if (soon) soon.textContent = hms(((soonLeft - el) % 86400 + 86400) % 86400);
    };
    tick(); if (!reduce) setInterval(tick, 1000);
  }

  // ---- saludo que cambia de idioma ----
  var hello = $('.hello');
  if (hello) {
    var hs = $$('span', hello), hi = 0;
    hs[0].classList.add('on');
    if (!reduce) setInterval(function () {
      var cur = hs[hi]; cur.classList.remove('on'); cur.classList.add('out');
      hi = (hi + 1) % hs.length;
      var nx = hs[hi]; nx.classList.remove('out'); nx.classList.add('on');
      setTimeout(function () { cur.classList.remove('out'); }, 900);
    }, 2200);
  }

  // ---- paralaje suave de elementos marcados ----
  var par = $$('[data-par]');
  if (par.length && !reduce) {
    var pt = false;
    var doPar = function () {
      par.forEach(function (el) {
        var r = el.getBoundingClientRect(), c = r.top + r.height / 2 - innerHeight / 2;
        el.style.setProperty('--p', (-c * parseFloat(el.getAttribute('data-par'))).toFixed(1));
        el.style.setProperty('--sy', (-c * parseFloat(el.getAttribute('data-par'))).toFixed(1));
      });
      pt = false;
    };
    addEventListener('scroll', function () { if (!pt) { pt = true; requestAnimationFrame(doPar); } }, { passive: true });
    doPar();
  }

  // ---- el dato del día de HOY dentro de la tarjeta ----
  var fc = $('#fact-card');
  if (fc && window.MARROW_FACT) {
    var F = window.MARROW_FACT;
    fetch(F.url).then(function (r) { return r.json(); }).then(function (facts) {
      var now = new Date(), month = now.getMonth() + 1, day = now.getDate();
      var fact = facts.find(function (f) { return f.month === month && f.day === day; });
      if (!fact) return;
      var cat = F.categories[fact.category] || F.categories.politics;
      var year = fact.year < 0 ? (Math.abs(fact.year) + ' ' + F.bc) : fact.year;
      $('#fact-day').textContent = fact.day;
      $('#fact-month').textContent = F.months[fact.month - 1];
      $('#fact-icon').innerHTML = F.icons[fact.category] || F.icons.politics;
      $('#fact-meta').textContent = cat + ' · ' + year;
      $('#fact-title').textContent = fact.title;
      $('#fact-headline').textContent = fact.headline;
      fc.setAttribute('aria-label', F.aria + ': ' + fact.day + ' ' + F.months[fact.month - 1] + ', ' + cat + ', ' + year + ' — ' + fact.title + '.');
    }).catch(function () { /* sin conexión: se queda el ejemplo */ });
  }

  // ---- primera visita: si el navegador pide inglés, versión en inglés (una vez) ----
  try {
    var KEY = 'marrow_lang', isES = root.lang === 'es', isHome = d.body.hasAttribute('data-home');
    if (isHome) {
      if (isES) {
        if (!localStorage.getItem(KEY)) {
          var en = (navigator.language || '').toLowerCase().indexOf('en') === 0;
          localStorage.setItem(KEY, en ? 'en' : 'es');
          if (en) location.replace('en/index.html');
        }
      } else { localStorage.setItem(KEY, 'en'); }
    }
  } catch (e) { /* localStorage bloqueado */ }
})();
