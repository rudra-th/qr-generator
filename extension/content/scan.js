/* ==========================================================================
   Page scanner — finds QR codes that are already on the page.

   Injected by the popup on demand, so nothing here runs (or costs anything)
   until somebody asks for it.

   It walks the document — including shadow roots and same-origin iframes —
   and reads pixels from:
     <img>                 the element as the browser painted it
     <canvas>              the bitmap behind the element
     inline <svg>          serialised, so vector codes work
     CSS background-image  every url() on a box big enough to hold a code

   Cross-origin images taint the canvas, which is not a bug we can work
   around from here: those are reported back by URL so the popup can fetch
   them with the extension's own privileges, once the user allows all sites.

   Hits come back with a rectangle in document coordinates. The popup decides
   when to draw them; `show()` puts one clickable box on each code in a
   shadow root, so page styles cannot move it, and because the boxes are
   absolutely positioned against the document they scroll with their code.

   Everything is plain data on the way out — no DOM nodes cross the boundary.
   ========================================================================== */
(function () {
  'use strict';

  if (window.__qrPageScan) return;

  var MIN_EDGE = 26;          /* smaller than this cannot hold a code */
  var MIN_BACKGROUND = 48;    /* boxes worth asking about a background */
  var MAX_CANDIDATES = 90;
  var MAX_BACKGROUND_CHECKS = 500;
  var MAX_DEPTH = 3;

  var HOST_ID = '__qr_highlight_host';

  /* ---------- geometry ---------- */
  /* `origin` is the top-document viewport position of a nested iframe's
     content box, so an element inside a same-origin frame still lands in the
     right place on the page. */
  function rectOf(el, origin) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;

    return {
      x: r.left + origin.x + window.scrollX,
      y: r.top + origin.y + window.scrollY,
      w: r.width,
      h: r.height
    };
  }

  /* ---------- collection ---------- */
  function collect(root, list, depth, origin) {
    if (!root || depth > MAX_DEPTH) return;

    var nodes;
    try { nodes = root.querySelectorAll('*'); } catch (e) { return; }

    var bgChecks = 0;

    for (var i = 0; i < nodes.length; i++) {
      if (list.length >= MAX_CANDIDATES) return;

      var el = nodes[i];
      var tag = el.tagName;

      if (el.shadowRoot) collect(el.shadowRoot, list, depth + 1, origin);

      if (tag === 'IMG') {
        var w = el.naturalWidth || 0;
        var h = el.naturalHeight || 0;
        if (w < MIN_EDGE || h < MIN_EDGE) continue;
        push(list, { kind: 'image', el: el, src: el.currentSrc || el.src || '', w: w, h: h }, origin);
        continue;
      }

      if (tag === 'CANVAS') {
        if (el.width < MIN_EDGE || el.height < MIN_EDGE) continue;
        push(list, { kind: 'canvas', el: el, src: '', w: el.width, h: el.height }, origin);
        continue;
      }

      if (tag === 'svg' || (el.namespaceURI === 'http://www.w3.org/2000/svg' && tag.toLowerCase() === 'svg')) {
        var box = rectOf(el, origin);
        if (!box || box.w < MIN_EDGE || box.h < MIN_EDGE) continue;
        push(list, { kind: 'svg', el: el, src: '', w: box.w, h: box.h }, origin);
        continue;
      }

      if (tag === 'IFRAME' || tag === 'FRAME') {
        try {
          var doc = el.contentDocument;
          if (doc && doc.body) {
            var frame = el.getBoundingClientRect();
            collect(doc.body, list, depth + 1, {
              x: origin.x + frame.left + el.clientLeft,
              y: origin.y + frame.top + el.clientTop
            });
          }
        } catch (e) { /* cross-origin frame: the screenshot pass covers it */ }
        continue;
      }

      /* Backgrounds are expensive to ask about, so only boxes that could
         plausibly hold a code get a computed-style lookup. */
      if (bgChecks < MAX_BACKGROUND_CHECKS) {
        var rect = rectOf(el, origin);
        if (rect && rect.w >= MIN_BACKGROUND && rect.h >= MIN_BACKGROUND) {
          bgChecks++;
          var urls = backgroundUrls(el);
          for (var u = 0; u < urls.length; u++) {
            push(list, { kind: 'background', el: el, src: urls[u], w: rect.w, h: rect.h }, origin);
          }
        }
      }
    }
  }

  function push(list, item, origin) {
    if (list.length >= MAX_CANDIDATES) return;
    for (var i = 0; i < list.length; i++) {
      if (list[i].src && list[i].src === item.src && item.src) return;
      if (list[i].el === item.el && list[i].kind === item.kind) return;
    }
    item.origin = origin || { x: 0, y: 0 };
    list.push(item);
  }

  function backgroundUrls(el) {
    var value;
    try { value = getComputedStyle(el).backgroundImage; } catch (e) { return []; }
    if (!value || value === 'none') return [];

    var out = [];
    var re = /url\((['"]?)(.*?)\1\)/g;
    var m;
    while ((m = re.exec(value))) {
      var url = m[2];
      if (url && url.indexOf('data:image') !== 0) out.push(url);
    }
    return out;
  }

  /* ---------- pixels ---------- */
  var MAX_EDGE = 1600;

  /* A hero image can be 6000px wide; decoding that would cost more than it
     could ever gain, so every raster is capped on its long edge. */
  function capped(w, h) {
    var scale = Math.min(1, MAX_EDGE / Math.max(w, h));
    return {
      w: Math.max(1, Math.round(w * scale)),
      h: Math.max(1, Math.round(h * scale))
    };
  }

  function drawElement(el, w, h) {
    var size = capped(w, h);
    var canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    ctx.getImageData(0, 0, 1, 1);  /* throws when the canvas is tainted */
    return canvas;
  }

  function drawSvg(el, w, h) {
    return new Promise(function (resolve) {
      var clone = el.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      if (!clone.getAttribute('width')) clone.setAttribute('width', w);
      if (!clone.getAttribute('height')) clone.setAttribute('height', h);

      var markup = new XMLSerializer().serializeToString(clone);
      var blob = new Blob([markup], { type: 'image/svg+xml' });
      var url = URL.createObjectURL(blob);

      var img = new Image();
      img.onload = function () {
        try {
          var size = capped(w, h);
          var canvas = document.createElement('canvas');
          canvas.width = size.w;
          canvas.height = size.h;
          var ctx = canvas.getContext('2d', { willReadFrequently: true });
          /* White ground: many SVGs paint black modules on nothing. */
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          ctx.getImageData(0, 0, 1, 1);
          resolve(canvas);
        } catch (e) {
          resolve(null);
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      /* Same-origin only: an anonymous request would fail on most CDNs and
         the tainted-canvas path reports the URL back instead. */
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function pixelsFor(candidate) {
    if (candidate.kind === 'image') {
      try { return Promise.resolve(drawElement(candidate.el, candidate.w, candidate.h)); }
      catch (e) { return Promise.resolve({ tainted: true }); }
    }

    if (candidate.kind === 'canvas') {
      try { return Promise.resolve(drawElement(candidate.el, candidate.w, candidate.h)); }
      catch (e) { return Promise.resolve({ tainted: true }); }
    }

    if (candidate.kind === 'svg') {
      return drawSvg(candidate.el, candidate.w, candidate.h);
    }

    /* background: the element paints it, but the pixels live at the URL */
    return loadImage(candidate.src).then(function (img) {
      if (!img) return null;
      var w = img.naturalWidth || candidate.w;
      var h = img.naturalHeight || candidate.h;
      if (w < MIN_EDGE || h < MIN_EDGE) return null;
      try { return drawElement(img, w, h); }
      catch (e) { return { tainted: true }; }
    });
  }

  /* ---------- highlight layer ---------- */
  function safeHref(href) {
    return /^(https?:\/\/|mailto:|tel:|sms:|geo:)/i.test(String(href || '')) ? href : '';
  }

  function badgeText(text) {
    var t = String(text || '').trim();
    if (/^https?:\/\//i.test(t)) {
      try { return new URL(t).hostname.replace(/^www\./, ''); } catch (e) {}
    }
    if (/^WIFI:/i.test(t)) return 'Wi-Fi';
    if (/^BEGIN:VCARD/i.test(t)) return 'Contact';
    if (/^tel:/i.test(t)) return 'Phone';
    if (/^mailto:/i.test(t)) return 'Email';
    if (/^geo:/i.test(t)) return 'Location';
    return t.slice(0, 32) || 'QR code';
  }

  var layerHost = null;
  var hideTimer = null;
  var escBound = false;

  function onEsc(e) {
    if (e.key === 'Escape' || e.key === 'Esc') clearHighlight();
  }

  function clearHighlight() {
    clearTimeout(hideTimer);
    hideTimer = null;

    var old = document.getElementById(HOST_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);
    layerHost = null;

    if (escBound) {
      document.removeEventListener('keydown', onEsc, true);
      escBound = false;
    }
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        return ok;
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(function () { resolve(true); })
          .catch(function () { resolve(fallback()); });
        return;
      }

      resolve(fallback());
    });
  }

  var LAYER_CSS = [
    ':host, * { box-sizing: border-box; }',
    '.wrap { position: absolute; left: 0; top: 0; width: 0; height: 0; }',
    '.box {',
    '  position: absolute; display: block; margin: 0; padding: 0;',
    '  min-width: 0; min-height: 0; overflow: visible;',
    '  border: 2px solid #ff5a1f; border-radius: 8px;',
    '  background: rgba(255, 90, 31, .08);',
    '  box-shadow: 0 0 0 3px rgba(255, 90, 31, .18), 0 4px 18px rgba(23, 21, 15, .18);',
    '  cursor: pointer; pointer-events: auto;',
    '  font: 600 11px/1.4 ui-sans-serif, system-ui, sans-serif;',
    '  color: #fff; text-decoration: none;',
    '  appearance: none; -webkit-appearance: none;',
    '  transition: background 120ms, box-shadow 120ms;',
    '}',
    '.box:hover, .box:focus-visible {',
    '  background: rgba(255, 90, 31, .16);',
    '  box-shadow: 0 0 0 4px rgba(255, 90, 31, .35), 0 6px 22px rgba(23, 21, 15, .24);',
    '  outline: none;',
    '}',
    '.box.done {',
    '  border-color: #1f6b3a;',
    '  background: rgba(31, 107, 58, .14);',
    '  box-shadow: 0 0 0 3px rgba(31, 107, 58, .25);',
    '}',
    '.tag {',
    '  position: absolute; left: -2px; bottom: 100%; margin-bottom: 6px;',
    '  max-width: 240px; overflow: hidden; text-overflow: ellipsis;',
    '  white-space: nowrap; background: #17150f; color: #fff;',
    '  padding: 2px 8px; border-radius: 999px;',
    '  font: 600 11px/1.5 ui-sans-serif, system-ui, sans-serif;',
    '  pointer-events: none;',
    '}',
    '@media (prefers-reduced-motion: reduce) { .box { transition: none; } }'
  ].join('\n');

  function show(hits, opts) {
    opts = opts || {};

    clearHighlight();
    if (!hits || !hits.length) return 0;
    if (opts.sticky !== true && !(opts.ms > 0)) return 0;

    var host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = [
      'all: initial',
      'position: absolute', 'left: 0', 'top: 0', 'width: 0', 'height: 0',
      'z-index: 2147483647', 'pointer-events: none'
    ].join(';');

    var shadow = host.attachShadow({ mode: 'open' });

    var style = document.createElement('style');
    style.textContent = LAYER_CSS;
    shadow.appendChild(style);

    var wrap = document.createElement('div');
    wrap.className = 'wrap';
    shadow.appendChild(wrap);

    function removeBox(box) {
      if (box && box.parentNode) box.parentNode.removeChild(box);
      if (!wrap.firstChild) clearHighlight();
    }

    var count = 0;

    hits.forEach(function (hit) {
      var r = hit && hit.rect;
      if (!r || !hit.text) return;
      if (r.w < 8 || r.h < 8) return;

      var href = safeHref(hit.text);
      var box = document.createElement(href ? 'a' : 'button');
      box.className = 'box';

      if (href) {
        box.href = href;
        box.target = '_blank';
        box.rel = 'noopener noreferrer';
      } else {
        box.type = 'button';
      }

      box.style.left = Math.round(r.x) + 'px';
      box.style.top = Math.round(r.y) + 'px';
      box.style.width = Math.round(r.w) + 'px';
      box.style.height = Math.round(r.h) + 'px';
      box.setAttribute('aria-label', (href ? 'Open ' : 'Copy ') + badgeText(hit.text));

      var tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = badgeText(hit.text);
      box.appendChild(tag);

      if (href) {
        box.addEventListener('click', function () {
          /* The browser opens the link; the box goes once it is gone. */
          setTimeout(function () { removeBox(box); }, 80);
        }, false);
      } else {
        box.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();

          copyText(hit.text).then(function (ok) {
            tag.textContent = ok ? 'Copied' : 'Could not copy';
            box.className = 'box done';
            setTimeout(function () { removeBox(box); }, 800);
          });
        }, false);
      }

      wrap.appendChild(box);
      count++;
    });

    if (!count) return 0;

    document.documentElement.appendChild(host);
    layerHost = host;

    escBound = true;
    document.addEventListener('keydown', onEsc, true);

    if (opts.sticky !== true && opts.ms > 0) {
      hideTimer = setTimeout(clearHighlight, opts.ms);
    }

    return count;
  }

  /* ---------- run ---------- */
  function run(budget, opts) {
    opts = opts || {};

    var started = Date.now();
    var deadline = started + (budget || 8000);

    if (!window.Decode) {
      return Promise.resolve({ hits: [], blocked: [], error: 'no-decoder' });
    }

    var list = [];
    collect(document.body || document.documentElement, list, 0, { x: 0, y: 0 });

    var hits = [];
    var blocked = [];
    var index = 0;

    function next() {
      if (index >= list.length || Date.now() > deadline) return Promise.resolve();

      var candidate = list[index++];
      var rect = rectOf(candidate.el, candidate.origin);

      return pixelsFor(candidate).then(function (pixels) {
        if (pixels && pixels.tainted) {
          if (candidate.src && /^https?:\/\//i.test(candidate.src)) {
            blocked.push({ src: candidate.src, rect: rect });
          }
          return null;
        }
        if (!pixels || !pixels.width) return null;
        if (!rect) return null;

        /* Leave enough of the budget for the remaining images. */
        var left = Math.max(400, deadline - Date.now());

        return window.Decode.canvasAll(pixels, {
          multi: !!opts.multi,
          deadline: Date.now() + Math.min(4000, left)
        }).then(function (found) {
          var sx = rect.w / pixels.width;
          var sy = rect.h / pixels.height;

          (found || []).forEach(function (hit) {
            if (!hit || !hit.text) return;

            var b = hit.box;
            if (!b || b.w < 4 || b.h < 4) {
              b = { x: 0, y: 0, w: pixels.width, h: pixels.height };
            }

            hits.push({
              text: hit.text,
              format: hit.format || 'qr_code',
              where: candidate.kind,
              rect: {
                x: rect.x + b.x * sx,
                y: rect.y + b.y * sy,
                w: b.w * sx,
                h: b.h * sy
              }
            });
          });
        });
      }).catch(function () { /* one bad image must not stop the sweep */ })
        .then(function () {
          /* Yield to the page so a long scan never feels like a freeze. */
          return new Promise(function (resolve) { setTimeout(resolve, 0); });
        })
        .then(next);
    }

    return next().then(function () {
      return {
        hits: hits,
        blocked: blocked.filter(function (item, i) {
          return blocked.findIndex(function (other) { return other.src === item.src; }) === i;
        }),
        stats: { candidates: list.length, ms: Date.now() - started }
      };
    });
  }

  window.__qrPageScan = {
    run: run,
    show: show,
    clear: clearHighlight,
    count: function () {
      return layerHost ? layerHost.shadowRoot.querySelectorAll('.box').length : 0;
    }
  };

  if (window.chrome && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(function (message) {
      if (message && message.type === 'qr:clear') clearHighlight();
    });
  }
})();
