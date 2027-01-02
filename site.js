(function () {
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  // 1. Scroll-triggered stagger on index.html
  var revealItems = document.querySelectorAll('.shots > *, .feat > *, .features > *, .grid > *');
  if (revealItems.length) {
    revealItems.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (i * 70) + 'ms';
    });
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var revealObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      revealItems.forEach(function (el) { revealObs.observe(el); });
    }
  }

  // 2. Interactive Practise quiz on index.html
  var quiz = document.querySelector('.shots .quiz');
  if (quiz) {
    var opts = Array.prototype.slice.call(quiz.querySelectorAll('.opt'));
    var phone = quiz.closest('.phone');
    var chip = phone ? phone.querySelector('.chip') : null;
    if (phone && opts.length) {
      if (phone.getAttribute('role') === 'img') {
        phone.setAttribute('role', 'region');
      }
      var live = document.createElement('div');
      live.setAttribute('aria-live', 'polite');
      live.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
      phone.insertAdjacentElement('afterend', live);

      if (chip) {
        chip.addEventListener('animationend', function () {
          chip.classList.remove('is-pop');
        });
      }

      opts.forEach(function (opt, idx) {
        var isRight = opt.classList.contains('ok') || idx === 1;
        opt.classList.add('quiz-opt');
        opt.setAttribute('role', 'button');
        opt.setAttribute('tabindex', '0');

        function choose() {
          opts.forEach(function (o) {
            o.classList.remove('is-selected-right', 'is-selected-wrong', 'ok');
          });
          if (isRight) {
            opt.classList.add('is-selected-right');
            if (chip) {
              chip.classList.remove('is-pop');
              void chip.offsetWidth;
              chip.classList.add('is-pop');
            }
            live.textContent = 'Correct! A right-of-use asset and a lease liability.';
          } else {
            opt.classList.add('is-selected-wrong');
            live.textContent = 'Not quite — try another answer.';
          }
        }

        opt.addEventListener('click', choose);
        opt.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            choose();
          }
        });
      });
    }
  }

  // 3, 4, 5, 7. TOC-page enhancements
  var toc = document.querySelector('.toc');
  if (toc) {
    // 3. Reading progress bar
    var progress = document.createElement('div');
    progress.className = 'read-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.insertAdjacentElement('afterbegin', progress);

    var ticking = false;
    function updateScrollUI() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      progress.style.width = pct + '%';
      if (toTopBtn) {
        toTopBtn.classList.toggle('is-shown', window.scrollY > 400);
      }
    }
    function requestScrollUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollUI);
      }
    }

    // 4. TOC scroll-spy
    var tocLinks = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var linkById = {};
    var targets = [];
    tocLinks.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var target = id ? document.getElementById(id) : null;
      if (target) {
        linkById[id] = a;
        targets.push(target);
      }
    });
    if (targets.length && 'IntersectionObserver' in window) {
      var spyObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var activeLink = linkById[entry.target.id];
            if (activeLink) {
              tocLinks.forEach(function (a) { a.classList.remove('is-active'); });
              activeLink.classList.add('is-active');
            }
          }
        });
      }, { rootMargin: '-15% 0px -70% 0px' });
      targets.forEach(function (t) { spyObs.observe(t); });
    }

    // 5. Copyable # section links
    var headings = document.querySelectorAll('#main section[id] > h2, #main h2[id], #main h3[id]');
    headings.forEach(function (h) {
      var sec = h.closest('section[id]');
      var id = h.id || (sec ? sec.id : '');
      if (!id || h.querySelector('.anchor-link')) return;
      var link = document.createElement('a');
      link.className = 'anchor-link';
      link.href = '#' + id;
      link.setAttribute('aria-label', 'Copy link to section');
      link.setAttribute('title', 'Copy link to section');
      link.textContent = '#';
      var resetTimer;
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var url = window.location.href.split('#')[0] + '#' + id;
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#' + id);
        }
        copyText(url).then(function () {
          link.textContent = 'Copied';
          link.classList.add('is-copied');
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            link.textContent = '#';
            link.classList.remove('is-copied');
          }, 1400);
        });
      });
      h.appendChild(link);
    });

    // 7. Floating Back to top button
    var toTopBtn = document.createElement('button');
    toTopBtn.type = 'button';
    toTopBtn.className = 'to-top';
    toTopBtn.setAttribute('aria-label', 'Back to top');
    toTopBtn.setAttribute('title', 'Back to top');
    toTopBtn.textContent = '\u2191';
    toTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(toTopBtn);

    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('resize', requestScrollUpdate, { passive: true });
    updateScrollUI();
  }

  // 6. Copy-email button on help.html and deletion.html
  var emailLinks = document.querySelectorAll('#contact a[href^="mailto:support@ifrsapp.zohodesk.eu"]:not(.btn), #ask-us-by-email a[href^="mailto:support@ifrsapp.zohodesk.eu"]:not(.btn)');
  var seenSections = [];
  emailLinks.forEach(function (a) {
    var sec = a.closest('section') || document.body;
    if (seenSections.indexOf(sec) !== -1) return;
    seenSections.push(sec);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-email';
    btn.textContent = 'Copy email';
    var timer;
    btn.addEventListener('click', function () {
      copyText('support@ifrsapp.zohodesk.eu').then(function () {
        btn.textContent = 'Copied!';
        btn.classList.add('is-copied');
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          btn.textContent = 'Copy email';
          btn.classList.remove('is-copied');
        }, 1600);
      });
    });
    a.insertAdjacentElement('afterend', btn);
  });
})();
