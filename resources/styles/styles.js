// ---- Footer Year ----
(function () {
  var el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
})();

// ---- Scroll Animations ----
(function () {
  function init() {
    var targets = document.querySelectorAll('.quarto-post, .quarto-grid-item, .work-card');
    if (!targets.length || !window.IntersectionObserver) return;
    targets.forEach(function (el, i) {
      el.classList.add('animate-on-scroll');
      el.style.setProperty('--anim-delay', Math.min(i * 22, 100) + 'ms');
    });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.classList.add('is-visible');
          obs.unobserve(el);
          // The reveal is one-shot. Once it finishes, drop the animation classes
          // so they stop owning `transform`/`transition` on the card — otherwise
          // `.is-visible { transform: translateY(0) }` overrides the hover/active
          // transforms (the press-shrink never shows) and the animation's
          // transition list (opacity/transform only) suppresses the glow easing.
          var cleanup = function () {
            el.removeEventListener('transitionend', cleanup);
            el.classList.remove('animate-on-scroll', 'is-visible');
            el.style.removeProperty('--anim-delay');
          };
          el.addEventListener('transitionend', cleanup);
          setTimeout(cleanup, 1200);
        }
      });
    }, { threshold: 0.08 });
    targets.forEach(function (el) { obs.observe(el); });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ---- Listing Authors ----
// A blog card's foot names its authors in one run, "A, B". Each name is put
// in a box of its own (with its comma), so where the run takes two lines it
// breaks between names and never inside one (styles.scss, Blog Listing Cards).
(function () {
  function init() {
    document.querySelectorAll('.quarto-post .listing-author').forEach(function (el) {
      if (el.children.length) return;
      var names = el.textContent.trim().split(/,\s*/).filter(Boolean);
      if (names.length < 2) return;
      el.textContent = '';
      names.forEach(function (name, i) {
        var box = document.createElement('span');
        box.className = 'listing-author-name';
        box.textContent = name + (i < names.length - 1 ? ',' : '');
        el.appendChild(box);
        if (i < names.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ---- Works Category Locator ----
// Scoped to the Works page (only runs when `.pres-filter` exists).
// Acts like a table of contents: clicking a category smooth-scrolls to its
// section, and scrolling highlights whichever section is currently in view.
(function () {
  function init() {
    var nav = document.querySelector('.pres-filter');
    if (!nav) return;
    var items = Array.prototype.slice.call(nav.querySelectorAll('.pres-filter-btn'))
      .map(function (link) {
        return { link: link, el: document.getElementById(link.getAttribute('data-target')) };
      })
      .filter(function (it) { return it.el; });
    if (!items.length) return;

    function navOffset() {
      var bar = document.querySelector('.navbar');
      var barH = bar ? bar.offsetHeight : 60;
      var base = barH + 16;
      // On mobile the filter is a sticky top bar overlapping the content, so its
      // height must be cleared too (for both scroll-spy and click-scroll).
      if (window.innerWidth <= 1080 && nav && getComputedStyle(nav).position === 'sticky') {
        base += nav.offsetHeight;
      }
      // A hidden navbar stays hidden during a click-glide (headroom is frozen
      // for its duration), so it occupies no space above the content.
      var header = document.getElementById('quarto-header');
      if (header && header.classList.contains('headroom--unpinned')) {
        base -= barH;
      }
      return base;
    }

    // Focus glider: a single accent pill that slides behind the active button
    // (vertically in the desktop sidebar, horizontally in the mobile bar).
    // Rather than a CSS transition to a fixed endpoint, JS "chases" the active
    // button's live geometry each frame with an exponential ease — so on
    // mobile it stays glued to a pill whose label is mid-expansion while the
    // row reflows around it. The variant class swap morphs its tint via CSS.
    var list = nav.querySelector('.pres-filter-list');
    var glider = document.createElement('span');
    glider.className = 'pres-filter-glider';
    glider.setAttribute('aria-hidden', 'true');
    if (list) list.insertBefore(glider, list.firstChild);
    var VARIANT = /pres-(violet|teal|rose|blue|amber)/;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    var activeLink = null;
    var pos = null;   // glider's current geometry (animated by the chase loop)
    var rafId = null;

    function targetOf(link) {
      return { x: link.offsetLeft, y: link.offsetTop, w: link.offsetWidth, h: link.offsetHeight };
    }
    function paint() {
      glider.style.width = pos.w + 'px';
      glider.style.height = pos.h + 'px';
      glider.style.transform = 'translate(' + pos.x + 'px, ' + pos.y + 'px)';
    }
    function tint(link) {
      var m = link.className.match(VARIANT);
      glider.className = 'pres-filter-glider is-ready' + (m ? ' ' + m[0] : '');
    }
    function snap(link) {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = null; }
      tint(link);
      pos = targetOf(link);
      paint();
    }
    function glide(link) {
      if (!pos || (reduceMotion && reduceMotion.matches)) { snap(link); return; }
      tint(link);
      if (rafId) window.cancelAnimationFrame(rafId);
      var last = performance.now();
      function step(now) {
        var dt = Math.min(now - last, 64); // clamp tab-switch gaps
        last = now;
        var t = targetOf(link); // re-read: the pill may still be growing
        var k = 1 - Math.exp(-dt / 90); // ~95% of the way in ~270ms
        pos.x += (t.x - pos.x) * k;
        pos.y += (t.y - pos.y) * k;
        pos.w += (t.w - pos.w) * k;
        pos.h += (t.h - pos.h) * k;
        var settled = Math.abs(t.x - pos.x) < 0.5 && Math.abs(t.y - pos.y) < 0.5 &&
                      Math.abs(t.w - pos.w) < 0.5 && Math.abs(t.h - pos.h) < 0.5;
        if (settled) { pos = t; paint(); rafId = null; return; }
        paint();
        rafId = window.requestAnimationFrame(step);
      }
      rafId = window.requestAnimationFrame(step);
    }
    // Layout shifts (viewport resize, icon-font load) invalidate the stored
    // geometry — re-anchor instantly rather than animating the correction.
    function resync() {
      if (list && activeLink) snap(activeLink);
    }

    // Mobile name slot: a fixed-width box at the left end of the bar showing
    // the active section's name, so the icon row never has to make room for
    // a label. Sized in `ch` from the longest label (exact — Maple Mono is
    // monospace, plus the divider breathing room the spans reserve). The text
    // rolls vertically on change: up when moving forward through the
    // sections, down when moving back. Hidden on desktop via CSS, but its
    // content is kept fresh there so a resize into mobile shows the right name.
    var slot = document.createElement('div');
    slot.className = 'pres-filter-current';
    slot.setAttribute('aria-hidden', 'true');
    nav.insertBefore(slot, nav.firstChild);
    var maxChars = 0;
    items.forEach(function (it) {
      var s = it.link.querySelector('span');
      if (s) maxChars = Math.max(maxChars, s.textContent.trim().length);
    });
    slot.style.width = 'calc(' + maxChars + 'ch + 9px)';

    var nameSpan = null;
    var nameIdx = -1;
    function setName(link, idx) {
      var label = link.querySelector('span');
      var m = link.className.match(VARIANT);
      var span = document.createElement('span');
      if (m) span.className = m[0];
      span.textContent = label ? label.textContent.trim() : '';
      var dir = (nameIdx >= 0 && idx < nameIdx) ? -1 : 1;
      nameIdx = idx;
      var old = nameSpan;
      nameSpan = span;
      var animate = old && !(reduceMotion && reduceMotion.matches) &&
                    getComputedStyle(slot).display !== 'none';
      if (!animate) {
        slot.textContent = '';
        slot.appendChild(span);
        return;
      }
      span.style.transform = 'translateY(' + (dir * 100) + '%)';
      span.style.opacity = '0';
      slot.appendChild(span);
      void span.offsetWidth; // commit the start position before releasing it
      span.style.transform = '';
      span.style.opacity = '';
      old.style.transform = 'translateY(' + (-dir * 100) + '%)';
      old.style.opacity = '0';
      setTimeout(function () {
        if (old.parentNode === slot) slot.removeChild(old);
      }, 360);
    }

    function setActive(link) {
      if (link === activeLink) return;
      activeLink = link;
      var idx = 0;
      items.forEach(function (it, i) {
        it.link.classList.toggle('is-active', it.link === link);
        if (it.link === link) idx = i;
      });
      setName(link, idx);
      if (list) glide(link);
    }

    // While a click-initiated smooth scroll is in flight, the scroll-spy
    // would re-highlight every section the viewport passes through — the
    // name ticker visibly rolled back to the departing section before
    // rolling to the clicked one. Lock the spy on click and release it once
    // scroll events go quiet for a beat (which also covers the user
    // interrupting the glide with their own scroll).
    var spyLocked = false;
    var spyLockTimer = null;
    function bumpSpyLock() {
      window.clearTimeout(spyLockTimer);
      spyLockTimer = window.setTimeout(function () {
        spyLocked = false;
        unfreezeNavbar();
        update();
      }, 200);
    }
    function lockSpy() {
      spyLocked = true;
      bumpSpyLock();
    }

    // A click-glide would also pin/unpin the navbar (headroom reads the fake
    // scroll as hand motion) — two simultaneous animations for one click.
    // Freeze headroom for the glide's duration so only real scrolling moves
    // the navbar. quartoToggleHeadroom is Quarto's freeze/unfreeze toggle;
    // navFrozen mirrors its internal state so the pair always rebalances.
    var navFrozen = false;
    function freezeNavbar() {
      if (navFrozen) return;
      if (typeof window.quartoToggleHeadroom !== 'function') return;
      window.quartoToggleHeadroom();
      navFrozen = true;
    }
    function unfreezeNavbar() {
      if (!navFrozen) return;
      window.quartoToggleHeadroom();
      navFrozen = false;
    }

    // Smooth-scroll to the section, accounting for the fixed navbar.
    items.forEach(function (it) {
      it.link.addEventListener('click', function (e) {
        e.preventDefault();
        freezeNavbar();
        var y = it.el.getBoundingClientRect().top + window.pageYOffset - navOffset();
        window.scrollTo({ top: y, behavior: 'smooth' });
        setActive(it.link);
        lockSpy();
      });
    });

    // Scroll-spy: highlight the last section whose top has crossed the line
    // just below the navbar (and the final section once scrolled to the bottom).
    var ticking = false;
    function update() {
      ticking = false;
      var line = navOffset() + 12;
      var tops = items.map(function (it) { return it.el.getBoundingClientRect().top; });
      var k = 0;
      for (var i = 0; i < items.length; i++) {
        if (tops[i] <= line) k = i;
      }
      // Sections side by side (Workshops and Storybooks) share a top: keep
      // whichever of them is active (a click picks it), else the first.
      var row = items.filter(function (it, i) { return Math.abs(tops[i] - tops[k]) < 1; });
      var current = row.filter(function (it) { return it.link === activeLink; })[0] || row[0];
      if (window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 2) {
        current = items[items.length - 1];
      }
      setActive(current.link);
    }
    function onScroll() {
      if (spyLocked) { bumpSpyLock(); return; } // keep the lock alive while gliding
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { resync(); onScroll(); });
    // Font load changes button widths — re-anchor the glider once settled.
    window.addEventListener('load', resync);
    update();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ---- Works Cite Buttons ----
// A paper's "Cite" pill copies its APA reference (kept in data-cite) and
// reads "Copied" for a moment.
(function () {
  function init() {
    var btns = document.querySelectorAll('.work-cite');
    if (!btns.length) return;

    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }

    btns.forEach(function (btn) {
      var label = btn.querySelector('span:not(.glyph)');
      var icon = btn.querySelector('.glyph');
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-cite');
        var confirm = function () {
          btn.classList.add('is-copied');
          if (label) label.textContent = 'Copied';
          if (icon) icon.className = 'glyph glyph-check';
          setTimeout(function () {
            btn.classList.remove('is-copied');
            if (label) label.textContent = 'Cite';
            if (icon) icon.className = 'glyph glyph-quote';
          }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(confirm).catch(function () { fallbackCopy(text); confirm(); });
        } else {
          fallbackCopy(text);
          confirm();
        }
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ---- Intro Button Equalize ----
// When buttons stack, equalizes widths and pins all to the first button's
// left position — so floated images don't shift the lower buttons.
(function () {
  function updateIntroBtns() {
    document.querySelectorAll('.intro-links').forEach(function (container) {
      var btns = Array.from(container.querySelectorAll('.intro-btn'));
      if (btns.length < 2) return;

      // Reset for fresh measurement
      container.style.textAlign = '';
      btns.forEach(function (b) { b.style.width = ''; b.style.marginLeft = ''; });

      // Detect full stacking: every button is on its own row
      var tops = btns.map(function (b) { return Math.round(b.getBoundingClientRect().top); });
      var uniqueTops = tops.filter(function (t, i) { return tops.indexOf(t) === i; });
      var isFullyStacked = uniqueTops.length === btns.length;

      if (isFullyStacked) {
        // Equalize widths
        var maxW = Math.max.apply(null, btns.map(function (b) { return b.offsetWidth; }));
        btns.forEach(function (b) { b.style.width = maxW + 'px'; });

        // Pin all buttons to the first button's left position so they align
        // consistently even when a floated image narrows the container above
        var containerLeft = container.getBoundingClientRect().left;
        var targetLeft = btns[0].getBoundingClientRect().left - containerLeft;
        container.style.textAlign = 'left';
        btns.forEach(function (b) { b.style.marginLeft = targetLeft + 'px'; });
      }
    });
  }
  document.fonts.ready.then(updateIntroBtns);
  window.addEventListener('resize', updateIntroBtns);
})();

// ---- Subpage Back Button ----
// On any subpage under /<section>/... inject a "Back to <Section>" pill
// above the page title. Section title and href are read from the navbar —
// both top-level nav links and items nested inside a dropdown menu.
(function () {
  function findSectionLink(section) {
    var links = document.querySelectorAll('.navbar-nav .nav-link, .navbar-nav .dropdown-item');
    for (var i = 0; i < links.length; i++) {
      var hrefAttr = links[i].getAttribute('href') || '';
      var basename = hrefAttr.split('/').pop().split('?')[0].split('#')[0].replace(/\.html$/, '');
      if (basename === section) {
        var menu = links[i].querySelector('.menu-text');
        var title = menu ? menu.textContent.trim() : links[i].textContent.trim();
        return { href: hrefAttr, title: title };
      }
    }
    return null;
  }
  // Per-section back-button label overrides (section slug -> full label).
  // Sections not listed fall back to "Back to <navbar title>".
  var BACK_LABELS = {
    recipes: '菜谱',
    cocktails: '鸡尾酒'
  };
  function addBackButton() {
    var match = window.location.pathname.match(/^\/([^\/]+)\/.+/);
    if (!match) return;
    var nav = findSectionLink(match[1]);
    if (!nav) return;
    var header = document.getElementById('title-block-header');
    if (!header || header.previousElementSibling && header.previousElementSibling.classList.contains('subpage-back-btn')) return;
    var label = BACK_LABELS[match[1]] || ('Back to ' + nav.title);
    var btn = document.createElement('a');
    btn.className = 'subpage-back-btn';
    btn.href = nav.href;
    btn.innerHTML = '<i class="nav-arrow" aria-hidden="true">←</i><span>' + label + '</span>';
    header.parentNode.insertBefore(btn, header);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addBackButton);
  } else {
    addBackButton();
  }
})();

// ---- Subpage Prev / Next Buttons ----
// For any subpage that appears in /listings.json, append a row of prev (left)
// and next (right) buttons at the end of <main.content>. Items in listings.json
// follow the listing's own sort order.
//
// "Next" (right) always means "forward through the listing as displayed", i.e.
// items[idx + 1], and "prev" (left) means items[idx - 1]. But blog/research are
// sorted DESC (newest first), so forward-through-the-list means going to older
// posts — and the established, desired behavior there is the reverse: next =
// newer = items[idx - 1]. Recipes/cocktails are sorted ASC, where the intuitive
// "next" is simply the following item, items[idx + 1].
//
// So: ASC sections (recipes, cocktails) map idx-1 -> prev, idx+1 -> next;
// DESC sections (blog, research, default) map idx-1 -> next, idx+1 -> prev.
// Hidden when there is no neighbor on that side.
var ASC_SECTIONS = /^\/(recipes|cocktails)\//;
(function () {
  function currentItemPath() {
    var path = window.location.pathname;
    if (path.charAt(path.length - 1) === '/') path += 'index.html';
    return path;
  }
  function loadJSON(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function buildTitleMap(searchData) {
    var map = {};
    if (!Array.isArray(searchData)) return map;
    // Recipe pages start with raw HTML (link/script) and have no free prose
    // before the first ## heading, so Quarto only emits per-section entries
    // (href like "recipes/foo/index.html#食材"). Strip the anchor to recover
    // the page-level key; the entry's title is still the page title.
    // Prefer entries without an anchor when both exist for the same page.
    searchData.forEach(function (entry) {
      if (!entry || !entry.href) return;
      var hasAnchor = entry.href.indexOf('#') !== -1;
      var pageHref = hasAnchor ? entry.href.split('#')[0] : entry.href;
      var key = pageHref.charAt(0) === '/' ? pageHref : '/' + pageHref;
      if (!map[key] || !hasAnchor) {
        map[key] = entry.title;
      }
    });
    return map;
  }
  function makeBtn(href, direction, title) {
    var btn = document.createElement('a');
    btn.className = 'post-nav-btn post-nav-' + direction;
    btn.href = href;
    var arrow = '<i class="nav-arrow" aria-hidden="true">' + (direction === 'prev' ? '←' : '→') + '</i>';
    var titleHtml = '<span class="post-nav-title">' + (title || '') + '</span>';
    btn.innerHTML = direction === 'prev' ? arrow + titleHtml : titleHtml + arrow;
    return btn;
  }
  function renderNav(prevHref, nextHref, titleMap) {
    if (!prevHref && !nextHref) return;
    var main = document.querySelector('main.content');
    if (!main) return;
    var nav = document.createElement('nav');
    nav.className = 'post-nav';
    nav.setAttribute('aria-label', 'Post navigation');
    var prevSlot = document.createElement('div');
    prevSlot.className = 'post-nav-slot post-nav-slot-prev';
    var nextSlot = document.createElement('div');
    nextSlot.className = 'post-nav-slot post-nav-slot-next';
    if (prevHref) prevSlot.appendChild(makeBtn(prevHref, 'prev', titleMap[prevHref]));
    if (nextHref) nextSlot.appendChild(makeBtn(nextHref, 'next', titleMap[nextHref]));
    nav.appendChild(prevSlot);
    nav.appendChild(nextSlot);
    main.appendChild(nav);
  }
  function init() {
    if (!document.getElementById('title-block-header')) return;
    if (!document.querySelector('main.content')) return;
    Promise.all([loadJSON('/listings.json'), loadJSON('/search.json')]).then(function (results) {
      var listings = results[0];
      var titleMap = buildTitleMap(results[1]);
      if (!Array.isArray(listings)) return;
      var current = currentItemPath();
      var hit = null;
      for (var i = 0; i < listings.length; i++) {
        var idx = listings[i].items ? listings[i].items.indexOf(current) : -1;
        if (idx !== -1) { hit = { items: listings[i].items, idx: idx }; break; }
      }
      if (!hit) return;
      var earlier = hit.idx > 0 ? hit.items[hit.idx - 1] : null;          // items[idx - 1]
      var later = hit.idx < hit.items.length - 1 ? hit.items[hit.idx + 1] : null; // items[idx + 1]
      var prevHref, nextHref;
      if (ASC_SECTIONS.test(current)) {
        prevHref = earlier; nextHref = later;   // ascending: next = following item
      } else {
        prevHref = later; nextHref = earlier;   // descending: next = newer item
      }
      renderNav(prevHref, nextHref, titleMap);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ---- Navbar Section Highlighting ----
// Quarto only marks the navbar link active for top-level pages. For any
// subpage under /<section>/... mark the navbar link whose href is
// <section>.html active too. Generic across all navbar entries.
(function () {
  function highlightSectionNav() {
    var match = window.location.pathname.match(/^\/([^\/]+)\/.+/);
    if (!match) return;
    var section = match[1];
    document.querySelectorAll('.navbar-nav .nav-link').forEach(function (link) {
      var href = link.getAttribute('href') || '';
      var basename = href.split('/').pop().split('?')[0].split('#')[0].replace(/\.html$/, '');
      if (basename === section) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', highlightSectionNav);
  } else {
    highlightSectionNav();
  }
})();

// ---- Phone Menu ----
// The hamburger's menu slides out from under the bar by `transform` (see
// styles.scss, The open menu), and the header keeps its height while it
// moves. The page moves with it here: the content slides down by the menu's
// height, the same time and easing, also by `transform`, so no frame lays
// the page out. At the motion's end the real layout is taken once: the body's
// top padding is set to the header's new height (as Quarto's own observer
// then sets it again, with the sidebars) and the slide is dropped in the same
// task, so nothing jumps. Closing is the reverse: the padding goes back
// first, the content starts from where it stood and slides up.
(function () {
  var menu = document.getElementById('navbarCollapse');
  var header = document.getElementById('quarto-header');
  var content = document.getElementById('quarto-content');
  if (!menu || !header || !content || !content.animate) return;
  var root = document.documentElement;
  var slide = null;

  function collapsed() {
    var toggler = header.querySelector('.navbar-toggler');
    return !!toggler && getComputedStyle(toggler).display !== 'none';
  }
  // The menu's own transition, so the page and the menu share one timing.
  function timing() {
    var cs = getComputedStyle(menu);
    return {
      duration: (parseFloat(cs.transitionDuration) || 0) * 1000,
      easing: cs.transitionTimingFunction.split(/,(?![^(]*\))/)[0].trim() || 'ease'
    };
  }
  function drop() { if (slide) { slide.cancel(); slide = null; } }
  function offset(px) { document.body.style.paddingTop = px + 'px'; }

  menu.addEventListener('show.bs.collapse', function (e) {
    if (e.target !== menu || !collapsed()) return;
    root.classList.add('menu-in-play');
    // After Bootstrap's own synchronous steps, in the same task: the menu
    // is laid out (hung from the bar) and can be measured.
    queueMicrotask(function () {
      var nav = menu.offsetParent;
      if (!nav) return;
      var h = menu.offsetTop + menu.offsetHeight - nav.offsetHeight;
      var t = timing();
      drop();
      if (h > 0 && t.duration > 0) {
        slide = content.animate(
          [{ transform: 'none' }, { transform: 'translateY(' + h + 'px)' }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
      }
    });
  });
  menu.addEventListener('shown.bs.collapse', function (e) {
    if (e.target !== menu) return;
    offset(header.clientHeight);
    drop();
  });
  menu.addEventListener('hide.bs.collapse', function (e) {
    if (e.target !== menu || !collapsed()) return;
    // Before Bootstrap takes the menu out of the flow: the header still has
    // its open height.
    var open = header.clientHeight;
    queueMicrotask(function () {
      var h = open - header.clientHeight;
      var t = timing();
      offset(header.clientHeight);
      drop();
      if (h > 0 && t.duration > 0) {
        slide = content.animate(
          [{ transform: 'translateY(' + h + 'px)' }, { transform: 'none' }],
          { duration: t.duration, easing: t.easing }
        );
      }
    });
  });
  menu.addEventListener('hidden.bs.collapse', function (e) {
    if (e.target !== menu) return;
    drop();
    root.classList.remove('menu-in-play');
  });
})();

// ---- Code Window Language Labels ----
(function () {
  function initCodeWindows() {
    document.querySelectorAll('div.sourceCode').forEach(function (div) {
      var pre = div.querySelector('pre.sourceCode');
      if (!pre) return;
      var lang = Array.from(pre.classList).find(function (c) { return c !== 'sourceCode'; }) || '';
      var label = document.createElement('span');
      label.className = 'code-window-lang';
      label.textContent = lang.toUpperCase();
      div.insertBefore(label, div.firstChild);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeWindows);
  } else {
    initCodeWindows();
  }
})();

// ---- Step Timer ----
// Recipe/cocktail step cards show a `.step-time` pill (e.g. "40 分", "30 秒",
// "60–90 分钟"). Make each pill clickable to launch a single floating countdown
// timer. Ranges use the larger bound; a beep + flash fire when it reaches zero.
(function () {
  // Parse a duration string into seconds. Returns null when no number is found.
  function parseSeconds(text) {
    var nums = text.match(/\d+/g);
    if (!nums || !nums.length) return null;
    var value = parseInt(nums[nums.length - 1], 10); // larger end of a range
    var isSeconds = /秒/.test(text) && !/分/.test(text);
    return isSeconds ? value : value * 60;
  }

  // The timer's icons are the site's glyphs (Tabler, in the $glyphs map).
  function glyph(name) { return '<span class="glyph glyph-' + name + '" aria-hidden="true"></span>'; }
  var ICON_PLAY = glyph('player-play');
  var ICON_PAUSE = glyph('player-pause');
  var ICON_RESET = glyph('refresh');
  var ICON_TIMER = glyph('stopwatch');

  function format(totalSeconds) {
    var s = Math.max(0, Math.round(totalSeconds));
    var m = Math.floor(s / 60);
    var sec = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  // One reusable AudioContext, unlocked on the first click (a user gesture) so
  // the completion beep is allowed to play later.
  var audioCtx = null;
  function unlockAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { audioCtx = null; }
  }
  // Oscillators scheduled by the most recent beep(), so stopBeep() can cut the
  // sound the instant the timer is closed/reset instead of letting the queued
  // tones play out.
  var activeBeeps = [];
  function stopBeep() {
    for (var i = 0; i < activeBeeps.length; i++) {
      try { activeBeeps[i].stop(); activeBeeps[i].disconnect(); } catch (e) {}
    }
    activeBeeps = [];
  }
  function beep(times) {
    if (!audioCtx) return;
    stopBeep();
    for (var i = 0; i < times; i++) {
      var start = audioCtx.currentTime + i * 0.7;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.start(start);
      osc.stop(start + 0.5);
      activeBeeps.push(osc);
    }
  }

  function init() {
    // Recipes only. Cocktails share the same step-card markup but are quick to
    // make, so their time pills stay non-interactive.
    if (!/^\/recipes\//.test(window.location.pathname)) return;
    var pills = document.querySelectorAll('.step-card .step-time');
    if (!pills.length) return;

    // Wrap each step card in a positioned `.step-row` so the timer can attach to
    // it: on wide screens it floats out past the card's right edge; on narrow
    // screens it drops below in normal flow and nudges the next card down. The
    // card itself has `overflow: hidden`, so the panel can't live inside it.
    document.querySelectorAll('.step-card').forEach(function (card) {
      var parent = card.parentElement;
      if (parent && parent.classList.contains('step-row')) return;
      var row = document.createElement('div');
      row.className = 'step-row';
      card.parentNode.insertBefore(row, card);
      row.appendChild(card);
    });

    // Single shared timer panel, moved into the active card's row on open.
    // `.recipe-timer-clip` masks the inner content during the grow/collapse
    // animation; `.recipe-timer-inner` carries the visible card so its fixed
    // size never reflows mid-animation.
    var panel = document.createElement('div');
    panel.className = 'recipe-timer';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '计时器');
    panel.innerHTML =
      '<div class="recipe-timer-clip"><div class="recipe-timer-inner">' +
        '<div class="recipe-timer-head">' +
          '<span class="recipe-timer-step"></span>' +
          '<button class="recipe-timer-close" type="button" aria-label="关闭计时器">&times;</button>' +
        '</div>' +
        '<div class="recipe-timer-display" aria-live="polite">00:00</div>' +
        '<div class="recipe-timer-controls">' +
          '<button class="recipe-timer-btn rt-toggle" type="button" aria-label="暂停">' + ICON_PAUSE + '</button>' +
          '<button class="recipe-timer-btn rt-reset" type="button" aria-label="重置">' + ICON_RESET + '</button>' +
        '</div>' +
        '<div class="recipe-timer-track" role="slider" tabindex="0" aria-label="调整剩余时间" ' +
          'aria-valuemin="0" aria-valuenow="0"><div class="recipe-timer-progress">' +
          '<div class="recipe-timer-bar"><div class="recipe-timer-fill"></div></div>' +
          '<div class="recipe-timer-thumb"></div></div></div>' +
      '</div></div>';
    document.body.appendChild(panel);

    var stepEl = panel.querySelector('.recipe-timer-step');
    var displayEl = panel.querySelector('.recipe-timer-display');
    var fillEl = panel.querySelector('.recipe-timer-fill');
    var thumbEl = panel.querySelector('.recipe-timer-thumb');
    var trackEl = panel.querySelector('.recipe-timer-track');
    var toggleBtn = panel.querySelector('.rt-toggle');
    var resetBtn = panel.querySelector('.rt-reset');
    var closeBtn = panel.querySelector('.recipe-timer-close');
    var innerEl = panel.querySelector('.recipe-timer-inner');

    var STEP = 5; // scrub/keyboard resolution, in seconds
    function snap(seconds) {
      var s = Math.round(seconds / STEP) * STEP;
      return Math.max(0, Math.min(state.total, s));
    }

    function setToggleIcon(isRunning) {
      toggleBtn.innerHTML = isRunning ? ICON_PAUSE : ICON_PLAY;
      toggleBtn.setAttribute('aria-label', isRunning ? '暂停' : '继续');
    }

    var state = {
      tick: null,        // interval id
      endTime: 0,        // ms timestamp when running
      remaining: 0,      // seconds left when paused
      total: 0,          // original seconds (for reset)
      running: false,
      done: false,
      pill: null         // the .step-time element currently driving the timer
    };

    function clearTick() {
      if (state.tick) { clearInterval(state.tick); state.tick = null; }
    }

    function setActivePill(pill) {
      var prevCard = state.pill ? state.pill.closest('.step-card') : null;
      if (state.pill && state.pill !== pill) state.pill.classList.remove('is-timing');
      state.pill = pill;
      if (pill) pill.classList.add('is-timing');
      // Glow the card whose timer is currently open so the active step is obvious
      // at a glance. The open drawer carries a matching glow via `.is-open` in CSS.
      var nextCard = pill ? pill.closest('.step-card') : null;
      if (prevCard && prevCard !== nextCard) prevCard.classList.remove('is-timing-card');
      if (nextCard) nextCard.classList.add('is-timing-card');
    }

    // What was last written, so a tick writes only what changed: the digits change once a second, the bar's share a little at each tick.
    var shown = { text: null, progress: null, now: null };
    function render(seconds) {
      var text = format(seconds);
      if (text !== shown.text) { displayEl.textContent = text; shown.text = text; }
      var progress = state.total > 0 ? Math.max(0, Math.min(1, seconds / state.total)) : 0;
      progress = Math.round(progress * 10000) / 10000;
      if (progress !== shown.progress) {
        fillEl.style.setProperty('--progress', progress);
        thumbEl.style.setProperty('--progress', progress);
        shown.progress = progress;
      }
      var now = Math.round(seconds);
      if (now !== shown.now) { trackEl.setAttribute('aria-valuenow', now); shown.now = now; }
    }

    function finish() {
      clearTick();
      state.running = false;
      state.done = true;
      state.remaining = 0;
      panel.classList.remove('is-running');
      render(0);
      panel.classList.add('is-done');
      setToggleIcon(false);
      beep(3);
    }

    // The tick keeps time while the drawer is off screen, to beep at zero, and draws only while it can be seen.
    function loop() {
      var left = (state.endTime - Date.now()) / 1000;
      if (left <= 0) { finish(); return; }
      if (panelVisible) render(left);
    }

    function start(seconds) {
      stopBeep();
      panel.classList.remove('is-done');
      panel.classList.add('is-running');
      state.done = false;
      state.endTime = Date.now() + seconds * 1000;
      state.running = true;
      setToggleIcon(true);
      render(seconds);
      clearTick();
      state.tick = setInterval(loop, 250);
    }

    function pause() {
      if (!state.running) return;
      state.remaining = Math.max(0, (state.endTime - Date.now()) / 1000);
      state.running = false;
      clearTick();
      panel.classList.remove('is-running');
      render(state.remaining);
      setToggleIcon(false);
    }

    function openFor(pill, seconds) {
      setActivePill(pill);
      stepEl.textContent = pillStepTitle(pill);
      state.total = seconds;
      trackEl.setAttribute('aria-valuemax', seconds);

      // Mount the panel into this card's row so it extends from the card itself.
      var card = pill.closest('.step-card');
      var row = card ? card.closest('.step-row') : null;
      if (row && panel.parentElement !== row) row.appendChild(panel);

      // Force a reflow before flipping `.is-open` so the grow animation runs even
      // when the panel was just moved or is opening for the first time.
      void panel.offsetWidth;
      panel.classList.add('is-open');

      start(seconds);
      centerOnActive(card);
      updateJumpBtn();
    }

    // Scroll the active card + the timer that expands below it into view. The
    // timer starts collapsed, so measure its final height from `.recipe-timer-inner`
    // (its own offsetHeight is the natural height, unaffected by the clip) and fold
    // that into the block we move. Doing this up front lets the scroll and the open
    // animation run together instead of the scroll target shifting as the panel grows.
    //
    // Desktop centers the whole block in the viewport. Mobile instead pins the
    // bottom of the timer drawer near the bottom of the viewport, so the full
    // timing window is visible while keeping as much of the step card above it as
    // fits (on a narrow screen the card is taller, so centering would push the
    // timer's controls off-screen).
    var TIMER_MOBILE_BREAKPOINT = 600; // matches the `.step-card` single-column query
    var TIMER_TUCK = 14;               // `.recipe-timer` margin-top:-14px tuck behind the card
    var TIMER_BOTTOM_GAP = 12;         // gap between the drawer's bottom and the fixed footer
    var TIMER_PLACED_SLACK = 12;       // tolerance so re-toggling a placed timer doesn't re-nudge
    function centerOnActive(card) {
      if (!card || !card.getBoundingClientRect) return;
      var cardRect = card.getBoundingClientRect();
      var viewport = window.innerHeight;
      var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;

      // Work in ABSOLUTE document coordinates, not viewport-relative deltas. `top +
      // scrollY` and the inner's natural `offsetHeight` are both invariant to an
      // in-flight smooth scroll or a half-open/half-closed drawer, so every call
      // aims at the SAME target and rapid re-toggling converges instead of drifting.
      // The drawer's visible flow height is the inner height minus the 14px it tucks
      // behind the card.
      var drawerHeight = (innerEl && innerEl.offsetHeight) ? innerEl.offsetHeight - TIMER_TUCK : 0;
      var cardTopDoc = cardRect.top + scrollY;
      var blockBottomDoc = cardTopDoc + cardRect.height + drawerHeight;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var isMobile = window.matchMedia &&
        window.matchMedia('(max-width: ' + TIMER_MOBILE_BREAKPOINT + 'px)').matches;

      var target;
      if (isMobile) {
        // The page footer is fixed to the bottom of the viewport and paints over
        // content, so the usable bottom edge sits above it. Pin the drawer's bottom
        // just above the footer so the whole timing window shows.
        var footer = document.querySelector('.nav-footer');
        var footerH = (footer && footer.offsetHeight) ? footer.offsetHeight : 0;
        target = blockBottomDoc - (viewport - footerH - TIMER_BOTTOM_GAP);
      } else {
        // Desktop: center the card + timer block in the viewport.
        target = (cardTopDoc + (cardRect.height + drawerHeight) / 2) - viewport / 2;
      }
      if (target < 0) target = 0;

      // Already there (within tolerance)? Do nothing — this is what stops a placed
      // timer from being re-nudged each time it is toggled.
      if (Math.abs(target - scrollY) <= TIMER_PLACED_SLACK) return;
      window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    }

    function pillStepTitle(pill) {
      var head = pill.closest('.step-head');
      var title = head ? head.querySelector('.step-title') : null;
      return title ? title.textContent.trim() : '计时器';
    }

    toggleBtn.addEventListener('click', function () {
      unlockAudio();
      if (state.done) { start(state.total); return; }
      if (state.running) { pause(); }
      else { start(state.remaining || state.total); }
    });

    resetBtn.addEventListener('click', function () {
      unlockAudio();
      clearTick();
      stopBeep();
      panel.classList.remove('is-done', 'is-running');
      state.done = false;
      state.running = false;
      state.remaining = state.total;
      render(state.total);
      setToggleIcon(false);
    });

    // ---- Scrubbing the progress bar ----
    // Drag / click / wheel / arrow keys set the remaining time, snapped to STEP
    // seconds and bounded by the step's total. Works whether running or paused.
    function liveRemaining() {
      if (state.running) return Math.max(0, (state.endTime - Date.now()) / 1000);
      return state.remaining;
    }

    function setRemaining(seconds) {
      var snapped = snap(seconds);
      panel.classList.remove('is-done');
      state.done = false;
      if (state.running) {
        state.endTime = Date.now() + snapped * 1000;
      } else {
        state.remaining = snapped;
      }
      render(snapped);
    }

    function seekFromEvent(e) {
      if (!state.total) return;
      var rect = trackEl.getBoundingClientRect();
      var frac = (e.clientX - rect.left) / rect.width;
      setRemaining(frac * state.total);
    }

    var dragging = false;
    var wasRunning = false;
    trackEl.addEventListener('pointerdown', function (e) {
      if (!state.total) return;
      unlockAudio();
      dragging = true;
      wasRunning = state.running;
      state.running = false; // freeze while scrubbing; resume on release
      clearTick();
      panel.classList.add('is-scrubbing');
      document.documentElement.classList.add('rt-scrubbing'); // suppress page text selection
      try { trackEl.setPointerCapture(e.pointerId); } catch (_) {}
      seekFromEvent(e);
    });
    trackEl.addEventListener('pointermove', function (e) {
      if (dragging) seekFromEvent(e);
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      panel.classList.remove('is-scrubbing');
      document.documentElement.classList.remove('rt-scrubbing');
      try { trackEl.releasePointerCapture(e.pointerId); } catch (_) {}
      if (wasRunning && state.remaining > 0) start(state.remaining);
      else setToggleIcon(false);
    }
    trackEl.addEventListener('pointerup', endDrag);
    trackEl.addEventListener('pointercancel', endDrag);

    trackEl.addEventListener('wheel', function (e) {
      if (!state.total) return;
      e.preventDefault();
      unlockAudio();
      setRemaining(liveRemaining() + (e.deltaY < 0 ? STEP : -STEP));
    }, { passive: false });

    trackEl.addEventListener('keydown', function (e) {
      if (!state.total) return;
      var step = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') step = STEP;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') step = -STEP;
      else return;
      e.preventDefault();
      unlockAudio();
      setRemaining(liveRemaining() + step);
    });

    function close() {
      clearTick();
      stopBeep();
      state.running = false;
      panel.classList.remove('is-open', 'is-done', 'is-running');
      setActivePill(null);
      updateJumpBtn();
    }
    closeBtn.addEventListener('click', close);

    // ---- Jump-to-timer button ----
    // A floating control that surfaces only when a timer is open AND its drawer
    // has scrolled out of view — so a timer set then scrolled past is one tap
    // away. Clicking it runs the SAME scroll as opening the timer (desktop
    // centers the active card; mobile pins the drawer's bottom above the footer)
    // by reusing centerOnActive — no destination is redefined here.
    var jumpBtn = document.createElement('button');
    jumpBtn.className = 'recipe-timer-jump';
    jumpBtn.type = 'button';
    jumpBtn.setAttribute('aria-label', '回到计时器');
    jumpBtn.innerHTML = ICON_TIMER;
    document.body.appendChild(jumpBtn);

    var panelVisible = true; // kept in sync by the observer below
    function updateJumpBtn() {
      var show = panel.classList.contains('is-open') && !panelVisible;
      jumpBtn.classList.toggle('is-visible', show);
    }
    jumpBtn.addEventListener('click', function () {
      var card = state.pill ? state.pill.closest('.step-card') : null;
      if (card) centerOnActive(card);
    });
    // The observer fires on every scroll that crosses the drawer's edges, so the
    // button's visibility tracks the viewport without a manual scroll listener.
    // The panel re-parents between rows on open, but the observer follows the
    // element itself, so this keeps working across cards.
    if (window.IntersectionObserver) {
      var jumpObs = new IntersectionObserver(function (entries) {
        var was = panelVisible;
        panelVisible = entries[entries.length - 1].isIntersecting;
        if (panelVisible && !was && state.running) render(liveRemaining());
        updateJumpBtn();
      }, { threshold: 0 });
      jumpObs.observe(panel);
    }

    // Wire each pill that carries a parseable duration.
    pills.forEach(function (pill) {
      var seconds = parseSeconds(pill.textContent);
      if (!seconds) return;
      pill.classList.add('timer-enabled');
      pill.setAttribute('role', 'button');
      pill.setAttribute('tabindex', '0');
      pill.setAttribute('aria-label', '开始计时 ' + pill.textContent.trim());

      function activate() {
        unlockAudio();
        // Clicking the pill whose timer is already open closes it — running,
        // paused, or finished alike. Any other case (different pill, or this
        // pill while its panel is closed) (re)starts the timer.
        if (pill === state.pill && panel.classList.contains('is-open')) {
          close();
        } else {
          openFor(pill, seconds);
        }
      }
      pill.addEventListener('click', activate);
      pill.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ---- Code Copy Button ----
// Suppress "Copied!" tooltip — checkmark icon is sufficient feedback
document.addEventListener('show.bs.tooltip', function (e) {
  if (e.target.classList.contains('code-copy-button')) e.preventDefault();
});

// Remove focus ring after click
document.addEventListener('click', function (e) {
  if (e.target.closest('.code-copy-button')) e.target.closest('.code-copy-button').blur();
});

// ---- Back to top ----
// Quarto puts the button in the page's words, fixed to the window; Safari lifts the whole page into a layer with what is fixed there, each time it shows. At the body's end it takes only its own few layers.
(function () {
  var button = document.getElementById('quarto-back-to-top');
  if (!button) return;
  if (button.parentNode !== document.body) document.body.appendChild(button);
  // Its arrow is the site's glyph, as every icon on the page is.
  var arrow = button.querySelector('.bi');
  if (arrow) { var g = document.createElement('span'); g.className = 'glyph glyph-arrow-up'; arrow.replaceWith(g); }
})();
