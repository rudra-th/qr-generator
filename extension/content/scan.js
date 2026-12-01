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
   them with the extension's own privileges, once the user allows that site.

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
  var HIGHLIGHT_MS = 12000;

  var LAYER_ID = '__qr_page_scan_layer';

  /* ---------- geometry ---------- */
  function viewportRect(el) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: Math.round(r.left),
      y: Math.round(r.top),
      w: Math.round(r.width),
      h: Math.round(r.height)
    };
  }

  /* ---------- collection ---------- */
  function collect(root, list, depth) {
    if (!root || depth > MAX_DEPTH) return;

    var nodes;
    try { nodes = root.querySelectorAll('*'); } catch (e) { return; }

    var bgChecks = 0;

    for (var i = 0; i < nodes.length; i++) {
      if (list.length >= MAX_CANDIDATES) return;

      var el = nodes[i];
      var tag = el.tagName;

      if (el.shadowRoot) collect(el.shadowRoot, list, depth + 1);

      if (tag === 'IMG') {
        var w = el.naturalWidth || 0;
        var h = el.naturalHeight || 0;
        if (w < MIN_EDGE || h < MIN_EDGE) continue;
        push(list, { kind: 'image', el: el, src: el.currentSrc || el.src || '', w: w, h: h });
        continue;
      }

      if (tag === 'CANVAS') {
        if (el.width < MIN_EDGE || el.height < MIN_EDGE) continue;
        push(list, { kind: 'canvas', el: el, src: '', w: el.width, h: el.height });
        continue;
      }

      if (tag === 'svg' || (el.namespaceURI === 'http://www.w3.org/2000/svg' && tag.toLowerCase() === 'svg')) {
        var box = viewportRect(el);
        if (!box || box.w < MIN_EDGE || box.h < MIN_EDGE) continue;
        push(list, { kind: 'svg', el: el, src: '', w: box.w, h: box.h });
        continue;
      }

      if (tag === 'IFRAME' || tag === 'FRAME') {
        try {
          var doc = el.contentDocument;
          if (doc && doc.body) collect(doc.body, list, depth + 1);
        } catch (e) { /* cross-origin frame: the screenshot pass covers it */ }
        continue;
      }

      /* Backgrounds are expensive to ask about, so only boxes that could
         plausibly hold a code get a computed-style lookup. */
      if (bgChecks < MAX_BACKGROUND_CHECKS) {
        var rect = viewportRect(el);
        if (rect && rect.w >= MIN_BACKGROUND && rect.h >= MIN_BACKGROUND) {
          bgChecks++;
          var urls = backgroundUrls(el);
          for (var u = 0; u < urls.length; u++) {
            push(list, { kind: 'background', el: el, src: urls[u], w: rect.w, h: rect.h });
          }
        }
      }
    }
  }

  function push(list, item) {
    if (list.length >= MAX_CANDIDATES) return;
    for (var i = 0; i < list.length; i++) {
      if (list[i].src && list[i].src === item.src && item.src) return;
      if (list[i].el === item.el && list[i].kind === item.kind) return;
    }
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

  /* ---------- highlight ---------- */
  function clearHighlight() {
    var old = document.getElementById(LAYER_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function badgeText(text) {
    var t = String(text || '').trim();
    if (/^https?:\/\//i.test(t)) {
      try { return new URL(t).hostname; } catch (e) {}
    }
    if (/^WIFI:/i.test(t)) return 'Wi-Fi';
    if (/^BEGIN:VCARD/i.test(t)) return 'Contact';
    if (/^tel:/i.test(t)) return 'Phone';
    if (/^mailto:/i.test(t)) return 'Email';
    return t.slice(0, 32) || 'QR';
  }

  function highlight(hits, ms) {
    clearHighlight();
    if (!hits.length) return;
    if (ms === 0) return;

    var layer = document.createElement('div');
    layer.id = LAYER_ID;
    layer.style.cssText = [
      'position:fixed', 'inset:0', 'pointer-events:none',
      'z-index:2147483647', 'contain:layout style'
    ].join(';');

    var shown = 0;
    for (var i = 0; i < hits.length; i++) {
      var rect = hits[i].rect;
      if (!rect) continue;

      /* Clamp to the viewport: an image taller than the screen would
         otherwise draw its label off-screen. */
      var top = Math.max(0, rect.y);
      var left = Math.max(0, rect.x);
      var height = Math.min(rect.h, window.innerHeight - top);
      var width = Math.min(rect.w, window.innerWidth - left);
      if (height < 8 || width < 8) continue;

      var box = document.createElement('div');
      box.style.cssText = [
        'position:absolute',
        'left:' + left + 'px', 'top:' + top + 'px',
        'width:' + width + 'px', 'height:' + height + 'px',
        'border:2px solid #ff5a1f', 'border-radius:8px',
        'box-shadow:0 0 0 3px rgba(255,90,31,.2)'
      ].join(';');

      var tag = document.createElement('span');
      tag.textContent = badgeText(hits[i].text);
      tag.style.cssText = [
        'position:absolute', 'left:-2px', 'bottom:100%', 'margin-bottom:6px',
        'max-width:240px', 'overflow:hidden', 'text-overflow:ellipsis',
        'white-space:nowrap', 'background:#17150f', 'color:#fff',
        'font:600 11px/1.5 ui-sans-serif,system-ui,sans-serif',
        'padding:2px 8px', 'border-radius:999px'
      ].join(';');

      box.appendChild(tag);
      layer.appendChild(box);
      shown++;
    }

    if (!shown) return;

    document.documentElement.appendChild(layer);
    setTimeout(clearHighlight, ms || HIGHLIGHT_MS);
  }

  /* ---------- run ---------- */
  function run(budget, opts) {
    opts = opts || {};

    var started = Date.now();
    var deadline = started + (budget || 8000);
    var highlightMs = opts.highlightMs === undefined ? HIGHLIGHT_MS : opts.highlightMs;

    if (!window.Decode) {
      return Promise.resolve({ hits: [], blocked: [], error: 'no-decoder' });
    }

    var list = [];
    collect(document.body || document.documentElement, list, 0);

    var hits = [];
    var blocked = [];
    var seenText = {};
    var index = 0;

    function next() {
      if (index >= list.length || Date.now() > deadline) return Promise.resolve();

      var candidate = list[index++];
      var rect = viewportRect(candidate.el);

      return pixelsFor(candidate).then(function (pixels) {
        if (pixels && pixels.tainted) {
          if (candidate.src && /^https?:\/\//i.test(candidate.src)) blocked.push(candidate.src);
          return null;
        }
        if (!pixels) return null;

        /* Leave enough of the budget for the remaining images. */
        var left = Math.max(400, deadline - Date.now());
        return window.Decode.canvas(pixels, { budget: Math.min(3000, left) });
      }).then(function (hit) {
        if (hit && hit.text && !seenText[hit.text]) {
          seenText[hit.text] = true;
          hits.push({
            text: hit.text,
            format: hit.format || 'qr_code',
            where: candidate.kind,
            rect: rect
          });
        }
        /* Yield to the page so a long scan never feels like a freeze. */
        return new Promise(function (resolve) { setTimeout(resolve, 0); });
      }).catch(function () { /* one bad image must not stop the sweep */ })
        .then(next);
    }

    return next().then(function () {
      highlight(hits, highlightMs);
      return {
        hits: hits,
        blocked: blocked.filter(function (src, i) { return blocked.indexOf(src) === i; }),
        stats: { candidates: list.length, ms: Date.now() - started }
      };
    });
  }

  window.__qrPageScan = {
    run: run,
    clear: clearHighlight
  };
})();
