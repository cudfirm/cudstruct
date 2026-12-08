/* CUDSTRUCT — site behaviour (vanilla JS; Lenis + Fancybox are optional enhancements) */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA_NUMBER = '2348028699824';

  var header = $('#site-header');
  var lenis = null;

  /* ---------- Theme ---------- */
  var themeBtn = $('#theme-toggle');
  var themeMeta = $('meta[name="theme-color"]');
  function applyTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (themeMeta) themeMeta.setAttribute('content', t === 'light' ? '#f2eee6' : '#111316');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    }
    if (persist) { try { localStorage.setItem('cudstruct-theme', t); } catch (e) {} }
  }
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
  if (themeBtn) themeBtn.addEventListener('click', function () {
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true);
  });

  /* ---------- Smooth scroll (Lenis, if it loaded) ---------- */
  if (!reduceMotion && typeof window.Lenis === 'function') {
    try {
      lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    } catch (e) { lenis = null; }
  }
  function headerOffset() { return -((header ? header.offsetHeight : 72) + 24); }
  function scrollToTarget(el) {
    if (lenis) lenis.scrollTo(el, { offset: headerOffset() });
    else el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var target = $(id);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
    if (history.replaceState) history.replaceState(null, '', id);
  });

  /* ---------- Header state ---------- */
  function onScroll() {
    header.classList.toggle('is-stuck', window.scrollY > 40);
    if (window.scrollY < 200 && typeof setActive === 'function') setActive(null);
    updateToTop();
  }

  /* ---------- Mobile menu ---------- */
  var burger = $('#burger');
  var mobileMenu = $('#mobile-menu');
  function setMenu(open) {
    mobileMenu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    doc.body.classList.toggle('is-locked', open);
    if (lenis) { open ? lenis.stop() : lenis.start(); }
    if (open) { var first = $('a', mobileMenu); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 350); }
  }
  burger.addEventListener('click', function () { setMenu(!mobileMenu.classList.contains('is-open')); });
  $$('a', mobileMenu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1024 && mobileMenu.classList.contains('is-open')) setMenu(false); });
  // keep keyboard focus inside the open mobile menu
  doc.addEventListener('keydown', function (e) {
    if (!mobileMenu.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setMenu(false); burger.focus(); return; }
    if (e.key !== 'Tab') return;
    var items = [burger].concat($$('a', mobileMenu));
    var i = items.indexOf(doc.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
    else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
  });

  /* ---------- Services dropdown ---------- */
  var menuWrap = $('#services-menu');
  var menuBtn = $('button', menuWrap);
  function setDropdown(open) {
    menuWrap.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  menuBtn.addEventListener('click', function () { setDropdown(!menuWrap.classList.contains('is-open')); });
  doc.addEventListener('click', function (e) { if (!menuWrap.contains(e.target)) setDropdown(false); });
  menuWrap.addEventListener('focusout', function (e) { if (!menuWrap.contains(e.relatedTarget)) setDropdown(false); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuWrap.classList.contains('is-open')) { setDropdown(false); menuBtn.focus(); } });
  $$('a', menuWrap).forEach(function (a) { a.addEventListener('click', function () { setDropdown(false); }); });

  /* ---------- Active section ---------- */
  var sectionIds = ['about', 'services', 'projects', 'process', 'why', 'contact'];
  var links = $$('[data-section]');
  function setActive(id) {
    links.forEach(function (l) {
      if (l.getAttribute('data-section') === id) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window) {
    var active = null;
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) active = en.target.id; });
      if (window.scrollY < 200) active = null;
      setActive(active);
    }, { rootMargin: '-45% 0px -50% 0px' });
    sectionIds.forEach(function (id) { var s = doc.getElementById(id); if (s) secObs.observe(s); });
  }

  /* ---------- Reveal on scroll + counters ---------- */
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduceMotion) { el.textContent = target; return; }
    var start = null, dur = 1400;
    el.textContent = '0';
    (function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        $$('.counter', en.target).forEach(runCounter);
        revObs.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { revObs.observe(el); });
    $$('.counter').forEach(function (c) { if (!c.closest('.reveal')) { /* standalone counters */ runCounter(c); } });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Back-to-top with progress ring ---------- */
  var toTop = $('#to-top');
  var bar = $('#to-top-bar');
  var CIRC = 163.4;
  function updateToTop() {
    var max = doc.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    bar.style.strokeDashoffset = String(CIRC - p * CIRC);
    toTop.classList.toggle('is-visible', window.scrollY > 600);
  }
  toTop.addEventListener('click', function () {
    if (lenis) lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Project filters ---------- */
  var tiles = $$('#gallery .tile');
  var gallery = $('#gallery');
  var status = $('#gallery-status');
  var chips = $$('.chip[data-filter]');
  // In a filtered view, widen the last tiles so the mosaic always ends on a full row (no holes)
  var wideMq = window.matchMedia('(min-width: 900px)');
  function fillGaps() {
    var vis = tiles.filter(function (t) { return !t.hidden; });
    tiles.forEach(function (t) { t.classList.remove('tile--grow'); });
    if (!gallery.classList.contains('is-filtered')) return;
    var cols = wideMq.matches ? 4 : 2;
    var sum = vis.reduce(function (n, t) { return n + (t.classList.contains('tile--wide') ? 2 : 1); }, 0);
    var rem = (cols - (sum % cols)) % cols;
    for (var i = vis.length - 1; i >= 0 && rem > 0; i--) {
      if (!vis[i].classList.contains('tile--wide')) { vis[i].classList.add('tile--grow'); rem--; }
    }
    for (var k = vis.length - 1; k >= 0 && rem >= 2; k--) {
      if (vis[k].classList.contains('tile--wide')) { vis[k].classList.add('tile--grow'); rem -= 2; }
    }
  }
  if (wideMq.addEventListener) wideMq.addEventListener('change', fillGaps);
  function applyFilter(f) {
    var shown = 0;
    tiles.forEach(function (t) {
      var match = f === 'all' || t.getAttribute('data-cat') === f;
      t.hidden = !match;
      // only visible tiles belong to the lightbox group
      if (match) { t.setAttribute('data-fancybox', 'gallery'); shown++; } else { t.removeAttribute('data-fancybox'); }
    });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-filter') === f ? 'true' : 'false'); });
    gallery.classList.toggle('is-filtered', f !== 'all');
    fillGaps();
    status.textContent = (f === 'all' ? 'Showing all ' : 'Showing ') + shown + (shown === 1 ? ' project type' : ' project types') + (f === 'all' ? '' : ' in ' + f) + '. Images illustrate the kinds of work CUDSTRUCT undertakes.';
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter')); }); });

  /* ---------- Lightbox ---------- */
  if (window.Fancybox && typeof window.Fancybox.bind === 'function') {
    window.Fancybox.bind('[data-fancybox]', {
      Thumbs: { type: 'modern' },
      Toolbar: { display: { left: ['infobar'], middle: [], right: ['slideshow', 'thumbs', 'close'] } },
      on: {
        init: function () { if (lenis) lenis.stop(); },
        destroy: function () { if (lenis && !mobileMenu.classList.contains('is-open')) lenis.start(); }
      }
    });
  }

  /* ---------- Preselect service from card buttons ---------- */
  var serviceSelect = $('#f-service');
  $$('[data-service]').forEach(function (a) {
    a.addEventListener('click', function () { serviceSelect.value = a.getAttribute('data-service'); });
  });

  /* ---------- Enquiry form ---------- */
  var form = $('#contactForm');
  var submitBtn = $('#form-submit');
  var errorNote = $('#form-error');
  var okNote = $('#form-success');
  var waFallback = $('#wa-fallback');
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var rules = {
    name: function (v) { return v.trim().length < 2 ? 'Please enter your full name.' : ''; },
    email: function (v) { return !v.trim() ? 'Please enter your email address.' : (!emailRe.test(v.trim()) ? 'That email address does not look right. Example: name@example.com' : ''); },
    details: function (v) { return v.trim().length < 10 ? 'Please describe your project in at least 10 characters.' : ''; }
  };
  function setError(input, msg) {
    var field = input.closest('.field');
    var out = $('.field__error span', field);
    field.classList.toggle('has-error', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (out) out.textContent = msg;
  }
  function validateField(input) {
    var fn = rules[input.name];
    if (!fn) return true;
    var msg = fn(input.value);
    setError(input, msg);
    return !msg;
  }
  ['name', 'email', 'details'].forEach(function (n) {
    var el = form.elements[n];
    el.addEventListener('blur', function () { validateField(el); });
    el.addEventListener('input', function () {
      if (el.getAttribute('aria-invalid') === 'true') validateField(el);
      errorNote.classList.remove('is-visible');
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    okNote.classList.remove('is-visible');
    var firstBad = null;
    ['name', 'email', 'details'].forEach(function (n) {
      var el = form.elements[n];
      if (!validateField(el) && !firstBad) firstBad = el;
    });
    if (firstBad) { errorNote.classList.add('is-visible'); firstBad.focus(); return; }
    errorNote.classList.remove('is-visible');

    var f = form.elements;
    var text =
      'Hello CUDSTRUCT, I would like to make an enquiry.\n' +
      'Name: ' + f.name.value.trim() + '\n' +
      'Email: ' + f.email.value.trim() + '\n' +
      'Service: ' + (f.service.value || 'Not specified') + '\n' +
      'Details: ' + f.details.value.trim();
    var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
    waFallback.setAttribute('href', url);

    submitBtn.setAttribute('aria-busy', 'true');
    submitBtn.disabled = true;
    $('span', submitBtn).textContent = 'Opening WhatsApp…';
    setTimeout(function () {
      window.open(url, '_blank', 'noopener');
      submitBtn.removeAttribute('aria-busy');
      submitBtn.disabled = false;
      $('span', submitBtn).textContent = 'Send via WhatsApp';
      okNote.classList.add('is-visible');
      form.reset();
      ['name', 'email', 'details'].forEach(function (n) { setError(form.elements[n], ''); });
    }, 450);
  });

  /* ---------- Footer year ---------- */
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
