/* Loop City in one language at a time (shared copy, 4 Dec 2026).

   Inside the London 2100 shell the language is the shell's 中文 / EN: the shell writes it to localStorage
   'loopCity.lang' before this test build opens and posts {type: 'l2100:lang'} when it changes. The top page
   hands it on to its frames, and each frame to its own (the wool thread and annealing labs inside the cell).
   A page opened on its own takes ?lang=zh|en, else the last language, else English.

   Two ways a page uses it:
     LC_LANG.pairs([[en, zh], ...])  the page already carries both languages, an English element with its Chinese
                                     beside it (the loop page's .bi spans): only one of the two is shown.
     LC_LANG.dict({English: 中文})    the page is English only (the wool and annealing labs, translated from his
                                     Chinese originals): in 中文 its English phrases are put back into Chinese.
   Neither changes the page's own code; switching back restores exactly what was there. */
(function () {
  'use strict';
  if (window.LC_LANG) return;
  var KEY = 'loopCity.lang', listeners = [], lang;

  function norm(l) { return l === 'zh' ? 'zh' : l === 'en' ? 'en' : null; }
  function initial() {
    var l = null;
    try { l = norm(new URLSearchParams(location.search).get('lang')); } catch (e) { /* none */ }
    if (!l) try { if (window.parent !== window && window.parent.LC_LANG) l = window.parent.LC_LANG.get(); } catch (e) { /* other origin */ }
    if (!l) try { l = norm(localStorage.getItem(KEY)); } catch (e) { /* private mode */ }
    return l || 'en';
  }
  lang = initial();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

  function forward() {
    for (var i = 0; i < window.frames.length; i++) {
      try { window.frames[i].postMessage({ type: 'l2100:lang', lang: lang }, '*'); } catch (e) { /* gone */ }
    }
  }
  function set(l) {
    l = norm(l);
    if (!l || l === lang) { forward(); return; }
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ }
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
    listeners.forEach(function (fn) { try { fn(l); } catch (e) { console.error(e); } });
    forward();
  }
  addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.type !== 'l2100:lang') return;
    if (e.source !== window.parent && e.origin !== location.origin) return;
    set(d.lang);
  });

  /* ---------------------------------------------------------------- watching the page */
  var jobs = [], obs = null, busy = false;
  function run(root) { busy = true; try { jobs.forEach(function (j) { j(root); }); } finally { busy = false; } }
  function watch() {
    if (obs || !document.body) return;
    obs = new MutationObserver(function (recs) {
      if (busy) return;
      busy = true;
      try {
        recs.forEach(function (r) {
          var n = r.type === 'childList' ? null : r.target;
          if (n) jobs.forEach(function (j) { j(n.nodeType === 3 ? n.parentNode || n : n, true); });
          else r.addedNodes.forEach(function (a) { jobs.forEach(function (j) { j(a.nodeType === 3 ? a.parentNode || a : a); }); });
        });
      } finally { busy = false; }
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
  }
  function start(job) {
    jobs.push(job);
    function go() { watch(); run(document.body); }
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }
  listeners.push(function () { if (document.body) run(document.body); });

  /* ---------------------------------------------------------------- 1. pairs */
  var style = document.createElement('style');
  style.textContent = '.lc-off{display:none!important}';
  (document.head || document.documentElement).appendChild(style);
  var shown = new WeakMap();      // English element -> {en: its English, put: the Chinese written into it}
  function pairs(list) {
    start(function (root) {
      if (!root || root.nodeType !== 1) return;
      list.forEach(function (p) {
        var base = root.parentNode && root.parentNode.nodeType === 1 ? root.parentNode : root;   // a pair beside root too
        [].forEach.call(base.querySelectorAll(p[1]), function (zh) {
          var en = null, s = zh.parentNode && zh.parentNode.children;
          for (var i = 0; s && i < s.length; i++) if (s[i] !== zh && s[i].matches(p[0])) { en = s[i]; break; }
          if (!en) return;
          zh.classList.add('lc-off');
          var m = shown.get(en), cur = en.textContent;
          if (m && cur !== m.put) { m = null; shown.delete(en); }              // the page wrote new English
          if (lang === 'zh') {
            var z = zh.textContent;
            if (!m) { m = { en: cur }; shown.set(en, m); }
            if (cur !== z) { m.put = z; en.textContent = z; } else m.put = z;
          } else if (m) { shown.delete(en); if (cur !== m.en) en.textContent = m.en; }
        });
      });
    });
  }

  /* ---------------------------------------------------------------- 2. English -> Chinese phrases */
  var ATTRS = ['title', 'placeholder', 'aria-label'];
  function dict(map) {
    var keys = Object.keys(map).filter(function (k) { return k.length > 1; }).sort(function (a, b) { return b.length - a.length; });
    var whole = {}, i;
    Object.keys(map).forEach(function (k) { whole[k.replace(/\s+/g, ' ').trim()] = map[k]; });
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'); };
    var parts = keys.map(function (k) {
      return (/^[A-Za-z]/.test(k) ? '(?<![A-Za-z])' : '') + esc(k) + (/[A-Za-z]$/.test(k) ? '(?![A-Za-z])' : '');
    });
    var RE = new RegExp(parts.join('|'), 'g');
    var lookup = {};
    keys.forEach(function (k) { lookup[k.replace(/\s+/g, ' ')] = map[k]; });
    function tr(s) {
      var t = s.replace(/\s+/g, ' ').trim();
      if (!t || !/[A-Za-z]/.test(t)) return s;
      if (whole[t] !== undefined) return s.replace(t.length ? s.trim() : s, whole[t]);
      return s.replace(RE, function (m) { var z = lookup[m.replace(/\s+/g, ' ')]; return z === undefined ? m : z; });
    }
    var text0 = new WeakMap(), wrote = new WeakMap(), attr0 = new WeakMap();
    function doText(n) {
      var p = n.parentNode;
      if (!p || p.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
      var v = n.nodeValue;
      if (lang === 'zh') {
        if (wrote.get(n) === v) return;
        var t = tr(v);
        text0.set(n, v); wrote.set(n, t);
        if (t !== v) n.nodeValue = t;
      } else if (text0.has(n)) {
        var o = text0.get(n), w = wrote.get(n); text0.delete(n); wrote.delete(n);
        if (n.nodeValue === w && w !== o) n.nodeValue = o;
      }
    }
    function doAttrs(el) {
      var saved = attr0.get(el);
      for (var k = 0; k < ATTRS.length; k++) {
        var a = ATTRS[k], v = el.getAttribute(a);
        if (lang === 'zh') {
          if (v == null || (saved && saved[a] && saved[a].put === v)) continue;
          var t = tr(v);
          if (t === v) continue;
          if (!saved) attr0.set(el, saved = {});
          saved[a] = { en: v, put: t }; el.setAttribute(a, t);
        } else if (saved && saved[a]) {
          if (v === saved[a].put) el.setAttribute(a, saved[a].en);
          delete saved[a];
        }
      }
    }
    start(function (root) {
      if (!root) return;
      if (root.nodeType === 3) { doText(root); return; }
      if (root.nodeType !== 1 && root.nodeType !== 9) return;
      if (root.nodeType === 1) {
        if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(root.nodeName)) return;
        doAttrs(root);
      }
      var w = document.createTreeWalker(root, 5, null), n;
      while ((n = w.nextNode())) {
        if (n.nodeType === 3) doText(n);
        else if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.nodeName)) doAttrs(n);
      }
    });
    return tr;
  }

  window.LC_LANG = {
    get: function () { return lang; },
    set: set,
    on: function (fn) { listeners.push(fn); },
    pairs: pairs,
    dict: dict
  };
  // a page that sets up its frames after this still hands the language on once they have loaded
  addEventListener('load', forward);
})();
