/* main.js — القائمة والأنيميشن والكاونتر واللايت بوكس (بدون أي مكتبات خارجية) */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ─── هيدر عند التمرير ─────────────────
  var header = document.getElementById('siteHeader');
  function onScroll() {
    if (window.scrollY > 40) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ─── قائمة الدروبداون (ديسكتوب) ─────────
  document.querySelectorAll('.nav-has-drop').forEach(function (drop) {
    var btn = drop.querySelector('.nav-drop-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = drop.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!drop.contains(e.target)) {
        drop.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // ─── قائمة الموبايل ─────────────────
  var navToggle = document.getElementById('navToggle');
  var mobileNav = document.getElementById('mobileNav');
  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // ─── الظهور عند التمرير ─────────────
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  // ─── الكاونترات ─────────────────
  function animateCounter(el) {
    var target = +(el.getAttribute('data-target') || 0);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    el.style.minWidth = (prefix + target + suffix).length + 'ch';
    el.style.display = 'inline-block';
    if (reduceMotion) {
      el.textContent = prefix + target + suffix;
      el.classList.add('glow-finish');
      return;
    }
    var duration = 2200;
    var start = performance.now();
    function tick(now) {
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.floor(eased * target) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else {
        el.textContent = prefix + target + suffix;
        el.classList.add('glow-finish');
      }
    }
    requestAnimationFrame(tick);
  }
  var counters = document.querySelectorAll('.counter');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && en.target.dataset.counted !== 'true') {
            en.target.dataset.counted = 'true';
            animateCounter(en.target);
            cio.unobserve(en.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCounter);
  }

  // ─── اللايت بوكس للمعرض ─────────────
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = document.getElementById('lbImg');
    var lbCount = document.getElementById('lbCount');
    var items = Array.prototype.slice.call(document.querySelectorAll('.gallery-item'));
    var current = 0;
    function openLb(i) {
      current = i;
      showImg();
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    function showImg() {
      var img = items[current].querySelector('img');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCount.textContent = current + 1 + ' / ' + items.length;
    }
    function closeLb() {
      lb.hidden = true;
      document.body.style.overflow = '';
    }
    function step(dir) {
      // في RTL: زر اللي قبل الصورة هو يمين الشاشة
      current = (current + dir + items.length) % items.length;
      showImg();
    }
    items.forEach(function (item, i) {
      item.addEventListener('click', function () { openLb(i); });
    });
    document.getElementById('lbClose').addEventListener('click', closeLb);
    document.getElementById('lbPrev').addEventListener('click', function () { step(-1); });
    document.getElementById('lbNext').addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') step(1);
      if (e.key === 'ArrowRight') step(-1);
    });
  }

  console.log('A⁴ — Ahmed AI Automation Agency | شغال');
})();
