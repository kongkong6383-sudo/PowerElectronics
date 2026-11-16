(function () {
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* Theme + accent (same localStorage keys as the main site) */
  function syncSwatches() {
    document.querySelectorAll('[data-accent-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.accentSet === root.dataset.accent));
    });
  }
  syncSwatches();
  document.querySelectorAll('[data-accent-set]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.dataset.accent = b.dataset.accentSet; store.set('accent', root.dataset.accent); syncSwatches();
    });
  });
  var themeBtn = document.getElementById('theme-btn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', root.dataset.theme);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    if (!store.get('theme')) root.dataset.theme = e.matches ? 'dark' : 'light';
  });

  /* Mobile menu */
  var menu = document.getElementById('menu-btn');
  if (menu) menu.addEventListener('click', function () {
    var open = document.body.dataset.nav !== 'open';
    document.body.dataset.nav = open ? 'open' : '';
    menu.setAttribute('aria-expanded', String(open));
  });

  /* "On this page": built from the headings, with scroll-spy */
  var content = document.getElementById('content');
  var heads = content ? Array.prototype.slice.call(content.querySelectorAll('h2, h3')) : [];
  var slug = function (t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var contents = document.getElementById('contents');
  if (contents) {
    contents.classList.add('inline-contents');
    var list = contents.nextElementSibling;
    while (list && list.tagName !== 'UL') list = list.nextElementSibling;
    if (list) list.classList.add('inline-contents');
  }
  heads = heads.filter(function (h) { return h.id !== 'contents'; });
  heads.forEach(function (h) { if (!h.id) h.id = slug(h.textContent); });

  var toc = document.getElementById('toc');
  if (toc && heads.length > 1) {
    var parent = null, links = {};
    heads.forEach(function (h) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent;
      li.appendChild(a); links[h.id] = a;
      if (h.tagName === 'H2') { toc.appendChild(li); parent = li; }
      else {
        if (!parent) { toc.appendChild(li); return; }
        var sub = parent.querySelector('ul');
        if (!sub) { sub = document.createElement('ul'); parent.appendChild(sub); }
        sub.appendChild(li);
      }
    });
    document.getElementById('toc-nav').hidden = false;

    var current = null;
    var setActive = function (id) {
      if (id === current) return; current = id;
      Object.keys(links).forEach(function (k) { links[k].classList.toggle('active', k === id); });
    };
    if ('IntersectionObserver' in window) {
      var seen = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
        // The last heading above the middle band wins; fall back to the first visible one.
        var active = null;
        heads.forEach(function (h) { if (seen[h.id]) active = active || h.id; });
        if (active) setActive(active);
      }, { rootMargin: '-' + 70 + 'px 0px -65% 0px' });
      heads.forEach(function (h) { io.observe(h); });
      // Short last sections never reach the trigger band: at the very bottom, pick the last heading.
      window.addEventListener('scroll', function () {
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) setActive(heads[heads.length - 1].id);
      }, { passive: true });
    }
  }

  /* Long file listings start collapsed */
  document.querySelectorAll('#content pre').forEach(function (pre) {
    // Drop the common leading indentation left over from the Markdown source.
    var code = pre.querySelector('code') || pre;
    var rows = code.textContent.replace(/\s+$/, '').split('\n');
    var indent = Math.min.apply(null, rows.filter(function (r) { return r.trim(); }).map(function (r) { return r.match(/^\s*/)[0].length; }));
    if (indent > 0 && isFinite(indent)) code.textContent = rows.map(function (r) { return r.slice(indent); }).join('\n');
    var lines = pre.textContent.replace(/\s+$/, '').split('\n').length;
    if (lines <= 8) return;
    pre.classList.add('collapsed');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pre-toggle';
    var show = 'Show all ' + lines + ' files', hide = 'Show less';
    btn.textContent = show; btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var collapsed = pre.classList.toggle('collapsed');
      btn.textContent = collapsed ? show : hide;
      btn.setAttribute('aria-expanded', String(!collapsed));
    });
    pre.parentNode.insertBefore(btn, pre.nextSibling);
  });
})();
