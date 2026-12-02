/* ==========================================================================
   Decode — pixels to text.

   Shared by the popup (a screenshot, a chosen file) and the page scanner
   (an <img>, a <canvas>, an SVG). Three passes, cheapest first:

     BarcodeDetector  native, where the platform has one (Android, macOS)
     jsQR             pure JS, QR only, fast, no setup
     ZXing            ~360KB, loaded on demand, catches 1D and everything
                      jsQR gives up on: rotated, blurry, DataMatrix, PDF417

   Nothing here touches the network.
   ========================================================================== */
(function (global) {
  'use strict';

  var MAX_EDGE = 1600;      /* longest edge we rasterise to */
  var UPSCALE_BELOW = 900;  /* small crops read better doubled */

  /* In the popup a relative path is right. In a page the same file lives on
     the extension origin, so ask Chrome for the absolute one. */
  var ZXING_URL = (global.chrome && global.chrome.runtime && global.chrome.runtime.getURL)
    ? global.chrome.runtime.getURL('lib/zxing.min.js')
    : 'lib/zxing.min.js';

  var FORMAT_NAMES = {
    0: 'aztec', 1: 'codabar', 2: 'code_39', 3: 'code_93', 4: 'code_128',
    5: 'data_matrix', 6: 'ean_8', 7: 'ean_13', 8: 'itf', 9: 'maxicode',
    10: 'pdf417', 11: 'qr_code', 12: 'rss_14', 13: 'rss_expanded',
    14: 'upc_a', 15: 'upc_e', 16: 'upc_ean_extension'
  };

  /* ---------- native detector ---------- */
  var detector = null;
  var detectorTried = false;

  function nativeDetector() {
    if (detectorTried) return Promise.resolve(detector);
    detectorTried = true;

    if (!('BarcodeDetector' in global)) return Promise.resolve(null);

    var wanted = [
      'qr_code', 'data_matrix', 'aztec', 'pdf417',
      'ean_13', 'ean_8', 'code_128', 'code_39', 'code_93',
      'upc_a', 'upc_e', 'itf', 'codabar'
    ];

    if (typeof global.BarcodeDetector.getSupportedFormats !== 'function') {
      try { detector = new global.BarcodeDetector(); } catch (e) { detector = null; }
      return Promise.resolve(detector);
    }

    return global.BarcodeDetector.getSupportedFormats().then(function (list) {
      var formats = wanted.filter(function (f) { return list.indexOf(f) !== -1; });
      if (!formats.length) return null;
      try { detector = new global.BarcodeDetector({ formats: formats }); } catch (e) { detector = null; }
      return detector;
    }).catch(function () { return null; });
  }

  /* ---------- ZXing, only when a cheap pass has already failed ---------- */
  var zxingLoading = null;
  /* The page scanner injects zxing.min.js up front, so honour it if present. */
  var zxingReady = !!global.ZXing;
  var zxingBroken = false;

  function loadZXing() {
    if (zxingReady) return Promise.resolve(global.ZXing);
    if (zxingBroken) return Promise.reject(new Error('zxing-unavailable'));
    if (zxingLoading) return zxingLoading;

    zxingLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = ZXING_URL;
      s.async = true;
      s.onload = function () {
        if (global.ZXing) { zxingReady = true; resolve(global.ZXing); }
        else { zxingBroken = true; reject(new Error('zxing-missing')); }
      };
      s.onerror = function () { zxingBroken = true; reject(new Error('zxing-load-failed')); };
      (document.head || document.documentElement).appendChild(s);
    });

    return zxingLoading;
  }

  function zxingPass(canvas, mode, tryHarder) {
    if (!zxingReady || !global.ZXing) return null;
    var Z = global.ZXing;

    try {
      var source = new Z.HTMLCanvasElementLuminanceSource(canvas);
      var formats;

      if (mode === 'oned') {
        /* Narrow bars survive the global histogram far better than the
           block-based hybrid threshold. */
        formats = [
          Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8,
          Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39,
          Z.BarcodeFormat.CODE_93, Z.BarcodeFormat.UPC_A,
          Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.ITF,
          Z.BarcodeFormat.CODABAR
        ];
      } else {
        formats = [
          Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.DATA_MATRIX,
          Z.BarcodeFormat.AZTEC, Z.BarcodeFormat.PDF_417
        ];
      }

      var binarizer = mode === 'oned'
        ? new Z.GlobalHistogramBinarizer(source)
        : new Z.HybridBinarizer(source);

      var reader = new Z.MultiFormatReader();
      var hints = new Map();
      if (tryHarder) hints.set(Z.DecodeHintType.TRY_HARDER, true);
      hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, formats);

      var result = reader.decode(new Z.BinaryBitmap(binarizer), hints);
      if (!result) return null;

      return {
        text: result.getText(),
        format: FORMAT_NAMES[result.getBarcodeFormat()] || 'qr_code'
      };
    } catch (e) {
      return null;
    }
  }

  /* ---------- geometry ---------- */
  /* Every decoder can say where it saw a code; these helpers turn the three
     different shapes into one {x, y, w, h} in canvas pixels. */
  function boxFromPoints(points) {
    if (!points || !points.length) return null;

    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      if (!p) continue;
      var x = typeof p.getX === 'function' ? p.getX() : p.x;
      var y = typeof p.getY === 'function' ? p.getY() : p.y;
      if (typeof x !== 'number' || typeof y !== 'number') continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }

    if (!isFinite(minX) || !isFinite(minY)) return null;
    return {
      x: minX,
      y: minY,
      w: Math.max(1, maxX - minX),
      h: Math.max(1, maxY - minY)
    };
  }

  function nativeAll(canvas) {
    if (!detector) return Promise.resolve([]);

    return detector.detect(canvas).then(function (codes) {
      return (codes || []).filter(function (code) {
        return code && code.rawValue;
      }).map(function (code) {
        var b = code.boundingBox;
        return {
          text: code.rawValue,
          format: String(code.format || 'qr_code'),
          box: b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null
        };
      });
    }).catch(function () { detector = null; return []; });
  }

  function jsqrAll(canvas, ctx) {
    if (!global.jsQR) return [];

    var img;
    try { img = ctx.getImageData(0, 0, canvas.width, canvas.height); }
    catch (e) { return []; }

    var res = global.jsQR(img.data, canvas.width, canvas.height, {
      inversionAttempts: 'attemptBoth'
    });
    if (!res || !res.data) return [];

    var loc = res.location;
    var points = loc ? [loc.topLeftCorner, loc.topRightCorner,
      loc.bottomRightCorner, loc.bottomLeftCorner] : [];

    return [{ text: res.data, format: 'qr_code', box: boxFromPoints(points) }];
  }

  function zxingAll(canvas, mode, tryHarder) {
    if (!zxingReady || !global.ZXing) return [];
    var Z = global.ZXing;

    try {
      var source = new Z.HTMLCanvasElementLuminanceSource(canvas);
      var formats;

      if (mode === 'oned') {
        formats = [
          Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8,
          Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39,
          Z.BarcodeFormat.CODE_93, Z.BarcodeFormat.UPC_A,
          Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.ITF,
          Z.BarcodeFormat.CODABAR
        ];
      } else {
        formats = [
          Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.DATA_MATRIX,
          Z.BarcodeFormat.AZTEC, Z.BarcodeFormat.PDF_417
        ];
      }

      var binarizer = mode === 'oned'
        ? new Z.GlobalHistogramBinarizer(source)
        : new Z.HybridBinarizer(source);

      var reader = new Z.MultiFormatReader();
      var hints = new Map();
      if (tryHarder) hints.set(Z.DecodeHintType.TRY_HARDER, true);
      hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, formats);

      var result = reader.decode(new Z.BinaryBitmap(binarizer), hints);
      if (!result) return [];

      var points = [];
      try { points = result.getResultPoints() || []; } catch (e) { points = []; }

      return [{
        text: result.getText(),
        format: FORMAT_NAMES[result.getBarcodeFormat()] || 'qr_code',
        box: boxFromPoints(points)
      }];
    } catch (e) {
      return [];
    }
  }

  /* ---------- one canvas, three passes ---------- */
  function decodeCanvas(canvas, opts) {
    opts = opts || {};
    if (!canvas || !canvas.width || !canvas.height) return Promise.resolve(null);

    var ctx;
    try {
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    } catch (e) {
      return Promise.resolve(null);
    }

    function native() {
      if (!detector) return Promise.resolve(null);
      return detector.detect(canvas).then(function (codes) {
        if (codes && codes.length && codes[0].rawValue) {
          return { text: codes[0].rawValue, format: String(codes[0].format || 'qr_code') };
        }
        return null;
      }).catch(function () { detector = null; return null; });
    }

    function jsqr() {
      if (!global.jsQR) return Promise.resolve(null);
      var img;
      try { img = ctx.getImageData(0, 0, canvas.width, canvas.height); }
      catch (e) { return Promise.resolve(null); }

      var res = global.jsQR(img.data, canvas.width, canvas.height, {
        inversionAttempts: 'attemptBoth'
      });
      return Promise.resolve(res && res.data ? { text: res.data, format: 'qr_code' } : null);
    }

    return native().then(function (hit) {
      return hit || jsqr();
    }).then(function (hit) {
      if (hit || opts.cheap) return hit;

      return loadZXing().then(function () {
        return zxingPass(canvas, 'qr', true) ||
          zxingPass(canvas, 'oned', true) ||
          zxingPass(canvas, 'qr', false);
      }).catch(function () { return null; });
    });
  }

  /* The same ladder, but every hit carries the box it was found in. */
  function decodeCanvasAll(canvas, opts) {
    opts = opts || {};
    if (!canvas || !canvas.width || !canvas.height) return Promise.resolve([]);

    var ctx;
    try {
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    } catch (e) {
      return Promise.resolve([]);
    }

    return nativeAll(canvas).then(function (hits) {
      if (hits.length) return hits;

      var cheapHits = jsqrAll(canvas, ctx);
      if (cheapHits.length) return cheapHits;
      if (opts.cheap) return [];

      return loadZXing().then(function () {
        var out = zxingAll(canvas, 'qr', true);
        if (!out.length && opts.oned !== false) out = zxingAll(canvas, 'oned', true);
        if (!out.length) out = zxingAll(canvas, 'qr', false);
        return out;
      }).catch(function () { return []; });
    });
  }

  /* Small screenshots and logo-sized images often need doubling before any
     decoder will see the modules. */
  function withUpscale(canvas, opts) {
    return decodeCanvas(canvas, opts).then(function (hit) {
      if (hit || opts.cheap) return hit;
      if (Math.max(canvas.width, canvas.height) >= UPSCALE_BELOW) return null;

      var up = document.createElement('canvas');
      up.width = canvas.width * 2;
      up.height = canvas.height * 2;
      var ux = up.getContext('2d', { willReadFrequently: true });
      ux.imageSmoothingEnabled = true;
      ux.imageSmoothingQuality = 'high';
      ux.drawImage(canvas, 0, 0, up.width, up.height);
      return decodeCanvas(up, opts);
    });
  }

  /* Upscaled hits live in the doubled canvas; divide them back so callers
     always get coordinates in the canvas they handed over. */
  function withUpscaleAll(canvas, opts) {
    opts = opts || {};

    return decodeCanvasAll(canvas, opts).then(function (hits) {
      if (hits.length || opts.cheap) return hits;
      if (Math.max(canvas.width, canvas.height) >= UPSCALE_BELOW) return [];

      var up = document.createElement('canvas');
      up.width = canvas.width * 2;
      up.height = canvas.height * 2;
      var ux = up.getContext('2d', { willReadFrequently: true });
      ux.imageSmoothingEnabled = true;
      ux.imageSmoothingQuality = 'high';
      ux.drawImage(canvas, 0, 0, up.width, up.height);

      return decodeCanvasAll(up, opts).then(function (upHits) {
        return upHits.map(function (hit) {
          if (!hit.box) return hit;
          return {
            text: hit.text,
            format: hit.format,
            box: {
              x: hit.box.x / 2,
              y: hit.box.y / 2,
              w: hit.box.w / 2,
              h: hit.box.h / 2
            }
          };
        });
      });
    });
  }

  /* ---------- rasterising ---------- */
  function rasterise(source, maxEdge) {
    var w = source.naturalWidth || source.width;
    var h = source.naturalHeight || source.height;
    if (!w || !h) return null;

    var limit = maxEdge || MAX_EDGE;
    var scale = Math.min(1, limit / Math.max(w, h));

    var canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));

    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

    /* Reading a pixel proves the canvas is not tainted; a cross-origin image
       throws here rather than returning garbage. */
    ctx.getImageData(0, 0, 1, 1);
    return canvas;
  }

  function toImage(source) {
    if (typeof source === 'string') {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error('image-failed')); };
        img.src = source;
      });
    }

    if (global.HTMLImageElement && source instanceof global.HTMLImageElement) {
      return Promise.resolve(source);
    }

    /* Blob/File. createImageBitmap is fastest but refuses SVG, so a decode
       failure falls back to an <img>, which handles every format Chrome can
       paint. */
    function fromBlobUrl() {
      var url = URL.createObjectURL(source);
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image-failed')); };
        img.src = url;
      });
    }

    if (global.createImageBitmap) {
      try {
        return global.createImageBitmap(source, { imageOrientation: 'from-image' })
          .catch(function () { return global.createImageBitmap(source); })
          .catch(fromBlobUrl);
      } catch (e) { /* options bag rejected outright */ }
    }

    return fromBlobUrl();
  }

  function decodeImage(source, opts) {
    return toImage(source).then(function (img) {
      var canvas;
      try {
        canvas = rasterise(img, opts && opts.maxEdge);
      } catch (e) {
        throw new Error('tainted');
      }

      if (typeof img.close === 'function') {
        try { img.close(); } catch (e) {}
      }

      return withUpscale(canvas, opts || {});
    });
  }

  /* A full-page screenshot holds several codes and jsQR reports one. Worse, it
     reports none at all when two codes share a frame, so a single grid is not
     enough: a big grid loses the cluster, a small grid loses the big code.
     Two scales, half-overlapping, cover both cases. Cheap pass only — ZXing on
     every tile would cost seconds. */
  var SWEEP_SCALES = [0.42, 0.26];
  var SWEEP_MIN_SIDE = 200;
  var SWEEP_MAX_SIDE = 720;
  var SWEEP_MAX_TILES = 420;
  var SWEEP_MAX_HITS = 24;

  function sweep(canvas, opts) {
    opts = opts || {};

    var found = [];
    var seen = {};

    function add(hit) {
      if (hit && hit.text && !seen[hit.text]) {
        seen[hit.text] = true;
        found.push(hit);
      }
    }

    return withUpscale(canvas, { cheap: !!opts.cheap }).then(function (hit) {
      add(hit);

      if (!opts.multi) return found;

      var w = canvas.width;
      var h = canvas.height;
      var short = Math.min(w, h);
      var chain = Promise.resolve();
      var tiles = 0;

      SWEEP_SCALES.forEach(function (scale) {
        var side = Math.round(Math.min(SWEEP_MAX_SIDE, Math.max(SWEEP_MIN_SIDE, short * scale)));
        var step = Math.max(90, Math.round(side / 2));

        for (var y = 0; y < h; y += step) {
          for (var x = 0; x < w; x += step) {
            (function (x0, y0) {
              chain = chain.then(function () {
                if (found.length >= SWEEP_MAX_HITS || tiles >= SWEEP_MAX_TILES) return null;

                var tw = Math.min(side, w - x0);
                var th = Math.min(side, h - y0);
                if (tw < 100 || th < 100) return null;

                tiles++;

                var tile = document.createElement('canvas');
                tile.width = tw;
                tile.height = th;
                tile.getContext('2d', { willReadFrequently: true })
                  .drawImage(canvas, x0, y0, tw, th, 0, 0, tw, th);

                return decodeCanvas(tile, { cheap: true }).then(add);
              });
            })(x, y);
          }
        }
      });

      return chain.then(function () { return found; });
    });
  }

  /* ---------- several codes, each with its own box ---------- */
  function centreOf(box) {
    return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  }

  /* Tiles overlap, so one code is found several times. Same text at
     approximately the same centre is the same code; the same text at two
     different corners is two codes and both must survive. */
  function sameSpot(a, b) {
    if (!a.box || !b.box) return !a.box && !b.box;
    var ca = centreOf(a.box);
    var cb = centreOf(b.box);
    var dx = ca.x - cb.x;
    var dy = ca.y - cb.y;
    var reach = Math.max(14, Math.min(a.box.w, a.box.h, b.box.w, b.box.h) * 0.45);
    return Math.sqrt(dx * dx + dy * dy) < reach;
  }

  function sweepAll(canvas, opts) {
    opts = opts || {};

    var found = [];

    function add(hit, dx, dy) {
      if (!hit || !hit.text) return;

      var moved = {
        text: hit.text,
        format: hit.format || 'qr_code',
        box: hit.box ? {
          x: hit.box.x + (dx || 0),
          y: hit.box.y + (dy || 0),
          w: hit.box.w,
          h: hit.box.h
        } : null
      };

      for (var i = 0; i < found.length; i++) {
        if (found[i].text === moved.text && sameSpot(found[i], moved)) return;
      }

      found.push(moved);
    }

    return withUpscaleAll(canvas, opts).then(function (hits) {
      hits.forEach(function (hit) { add(hit, 0, 0); });

      if (!opts.multi) return found;

      var w = canvas.width;
      var h = canvas.height;
      var short = Math.min(w, h);
      if (short < 160) return found;

      var chain = Promise.resolve();
      var tiles = 0;
      var deadline = opts.deadline || (Date.now() + 6000);

      SWEEP_SCALES.forEach(function (scale) {
        var side = Math.round(Math.min(SWEEP_MAX_SIDE, Math.max(SWEEP_MIN_SIDE, short * scale)));
        var step = Math.max(90, Math.round(side / 2));

        for (var y = 0; y < h; y += step) {
          for (var x = 0; x < w; x += step) {
            (function (x0, y0) {
              chain = chain.then(function () {
                if (found.length >= SWEEP_MAX_HITS) return null;
                if (tiles >= SWEEP_MAX_TILES || Date.now() > deadline) return null;

                var tw = Math.min(side, w - x0);
                var th = Math.min(side, h - y0);
                if (tw < 100 || th < 100) return null;

                tiles++;

                var tile = document.createElement('canvas');
                tile.width = tw;
                tile.height = th;
                tile.getContext('2d', { willReadFrequently: true })
                  .drawImage(canvas, x0, y0, tw, th, 0, 0, tw, th);

                return decodeCanvasAll(tile, { cheap: true, oned: opts.oned }).then(function (tileHits) {
                  tileHits.forEach(function (hit) { add(hit, x0, y0); });
                });
              });
            })(x, y);
          }
        }
      });

      return chain.then(function () { return found; });
    });
  }

  function decodeImageAllSized(source, opts) {
    opts = opts || {};

    return toImage(source).then(function (img) {
      var canvas = rasterise(img, opts.maxEdge);

      if (typeof img.close === 'function') {
        try { img.close(); } catch (e) {}
      }

      return sweepAll(canvas, opts).then(function (hits) {
        return { hits: hits, width: canvas.width, height: canvas.height };
      });
    });
  }

  function decodeImageAll(source, opts) {
    opts = opts || {};

    return toImage(source).then(function (img) {
      var canvas = rasterise(img, opts.maxEdge);

      if (typeof img.close === 'function') {
        try { img.close(); } catch (e) {}
      }

      return sweep(canvas, opts);
    });
  }

  global.Decode = {
    canvas: withUpscale,
    canvasAll: sweepAll,
    image: decodeImage,
    imageAll: decodeImageAll,
    imageAllSized: decodeImageAllSized,
    sweep: sweep,
    sweepAll: sweepAll,
    rasterise: rasterise,
    /* Exposed so the page scanner can ask for the heavy pass separately. */
    warm: function () { return loadZXing().then(function () { return true; }).catch(function () { return false; }); }
  };
})(typeof window !== 'undefined' ? window : this);
