/* ==========================================================================
   QR / Offline — site root behaviour.
   No libraries. The codes on this page are real; the scenes are scroll-scrubbed
   with one custom property each. Nothing here talks to a network.
   ========================================================================== */
(function () {
  'use strict';

  var DEFAULT_TEXT = 'https://rudra-th.github.io/qr-generator/';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia && window.matchMedia('(min-width: 1100px)');
  var hasQR = !!(window.QR && window.QR.draw);

  function $(id) { return document.getElementById(id); }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  function debounce(fn, ms) {
    var t = 0;
    return function () {
      var args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(null, args); }, ms);
    };
  }

  /* ---------- the hero code ---------- */
  function defaultText() {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return location.origin + location.pathname;
    }
    return DEFAULT_TEXT;
  }

  function setUpHero() {
    var input = $('heroText');
    var canvas = $('heroQr');
    var svg = $('heroSvg');
    var note = $('heroNote');
    var reset = $('heroClear');
    if (!input || !canvas) return;

    var start = defaultText();
    input.value = start;

    function showSvg() {
      canvas.hidden = true;
      if (svg) svg.hidden = false;
    }

    function draw(text) {
      text = String(text || '').trim();
      if (!text) {
        showSvg();
        note.textContent = 'Type something and the code draws.';
        return;
      }
      if (!hasQR) return;
      var result = window.QR.draw(canvas, {
        text: text, ecc: 'M', size: 512, fg: '#17150f', bg: '#ffffff'
      });
      if (!result.ok) {
        showSvg();
        note.textContent = 'That is too much for one code. Shorten it.';
        return;
      }
      canvas.hidden = false;
      if (svg) svg.hidden = true;
      note.textContent = 'This code is real. Scan it with a phone.';
    }

    var onType = debounce(function () { draw(input.value); }, 90);

    input.addEventListener('input', function () {
      reset.hidden = input.value === start;
      onType();
    });

    reset.addEventListener('click', function () {
      input.value = start;
      reset.hidden = true;
      draw(start);
      input.focus();
    });

    if (hasQR) draw(start);
  }

  /* ---------- scene 1: a code to scan ---------- */
  function setUpScan() {
    var canvas = $('scanQr');
    if (!canvas || !hasQR) return;
    window.QR.draw(canvas, {
      text: DEFAULT_TEXT, ecc: 'M', size: 512, fg: '#17150f', bg: '#ffffff'
    });

    var copy = $('scanCopy');
    if (copy) {
      copy.addEventListener('click', function () {
        var done = function () {
          copy.textContent = 'Copied';
          setTimeout(function () { copy.textContent = 'Copy text'; }, 1400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(DEFAULT_TEXT).then(done, done);
        } else {
          done();
        }
      });
    }

    var next = $('scanNext');
    if (next) {
      next.addEventListener('click', function () {
        var scene = $('scan');
        if (scene) scene.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      });
    }
  }

  /* ---------- scene 2: a code to make ---------- */
  /* The fields mirror js/app.js: the payload is built by QR.build, the same
     function the app and its tests use, so the two can never drift. */
  var TYPES = {
    text: {
      hint: 'A link or any line of text.',
      need: 'Type something and the code draws.',
      sample: { text: DEFAULT_TEXT },
      fields: [
        { name: 'text', label: 'Text or link', type: 'textarea', rows: 3, placeholder: 'https://example.com or any text' }
      ]
    },
    wifi: {
      hint: 'Network name and password — a phone joins from this code.',
      need: 'A network name is needed.',
      sample: { ssid: 'Studio', pass: 'correct-horse', sec: 'WPA', hidden: false },
      fields: [
        { name: 'ssid', label: 'Network name', placeholder: 'Studio', autocomplete: 'off' },
        { name: 'pass', label: 'Password', type: 'password', placeholder: 'Leave empty if the network is open' },
        { name: 'sec', label: 'Security', type: 'select', half: true, options: [
          ['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'Open — no password']
        ] },
        { name: 'hidden', label: 'Hidden network', type: 'check', half: true }
      ]
    },
    contact: {
      hint: 'A contact card a phone can save in one tap.',
      need: 'A name is needed.',
      sample: { name: 'Alex Rivera', phone: '+1 555 0100', email: 'alex@example.com', org: 'Analytical Engines' },
      fields: [
        { name: 'name', label: 'Full name', placeholder: 'Alex Rivera', autocomplete: 'name' },
        { name: 'phone', label: 'Phone', type: 'tel', half: true, placeholder: '+1 555 0100', autocomplete: 'tel' },
        { name: 'email', label: 'Email', type: 'email', half: true, placeholder: 'alex@example.com', autocomplete: 'email' },
        { name: 'org', label: 'Organisation', placeholder: 'Optional' }
      ]
    },
    email: {
      hint: 'An address with the subject already written.',
      need: 'An address is needed.',
      sample: { to: 'hello@example.com', sub: 'Scanned offline', body: '' },
      fields: [
        { name: 'to', label: 'To', type: 'email', placeholder: 'hello@example.com', autocomplete: 'email' },
        { name: 'sub', label: 'Subject', placeholder: 'Optional' },
        { name: 'body', label: 'Message', type: 'textarea', rows: 2, placeholder: 'Optional' }
      ]
    },
    phone: {
      hint: 'A number that opens the dialler.',
      need: 'A number is needed.',
      sample: { tel: '+1 555 0182' },
      fields: [
        { name: 'tel', label: 'Phone number', type: 'tel', placeholder: '+1 555 0182', autocomplete: 'tel' }
      ]
    },
    sms: {
      hint: 'A message, already written.',
      need: 'A number is needed.',
      sample: { tel: '+1 555 0182', msg: 'Scanning offline' },
      fields: [
        { name: 'tel', label: 'Phone number', type: 'tel', placeholder: '+1 555 0182', autocomplete: 'tel' },
        { name: 'msg', label: 'Message', type: 'textarea', rows: 2, placeholder: 'Optional' }
      ]
    },
    geo: {
      hint: 'A point on a map.',
      need: 'A latitude and longitude are needed.',
      sample: { lat: '51.5072', lng: '-0.1276', label: 'Trafalgar Square' },
      fields: [
        { name: 'lat', label: 'Latitude', half: true, placeholder: '51.5074', inputmode: 'decimal' },
        { name: 'lng', label: 'Longitude', half: true, placeholder: '-0.1278', inputmode: 'decimal' },
        { name: 'label', label: 'Place name', placeholder: 'Optional' }
      ]
    }
  };

  function setUpMake() {
    var canvas = $('makeQr');
    var host = $('makeFields');
    var hint = $('makeHint');
    var chips = [].slice.call(document.querySelectorAll('.make-chip'));
    if (!canvas || !host) return;

    var type = 'text';
    var drafts = {};
    var payload = '';
    var hintState = 'idle';

    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', 'What the code should hold');
    hint.setAttribute('role', 'status');
    hint.setAttribute('aria-live', 'polite');

    function spec() { return TYPES[type] || TYPES.text; }

    function addField(field) {
      var wrap = document.createElement('div');
      wrap.className = 'make-field' + (field.half ? ' is-half' : '');

      if (field.type === 'check') {
        var line = document.createElement('label');
        line.className = 'make-check';

        var box = document.createElement('input');
        box.type = 'checkbox';
        box.id = 'mk_' + field.name;
        box.name = field.name;

        var text = document.createElement('span');
        text.textContent = field.label;

        line.appendChild(box);
        line.appendChild(text);
        wrap.appendChild(line);
        host.appendChild(wrap);
        return;
      }

      var label = document.createElement('label');
      label.className = 'make-label';
      label.setAttribute('for', 'mk_' + field.name);
      label.textContent = field.label;

      var input;

      if (field.type === 'select') {
        input = document.createElement('select');
        field.options.forEach(function (pair) {
          var option = document.createElement('option');
          option.value = pair[0];
          option.textContent = pair[1];
          input.appendChild(option);
        });
      } else if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = field.rows || 3;
      } else {
        input = document.createElement('input');
        input.type = field.type || 'text';
        if (field.inputmode) input.setAttribute('inputmode', field.inputmode);
      }

      input.id = 'mk_' + field.name;
      input.name = field.name;
      input.placeholder = field.placeholder || '';
      input.autocomplete = field.autocomplete || 'off';
      input.spellcheck = false;
      if (!field.type || field.type === 'text') input.setAttribute('autocapitalize', 'none');

      wrap.appendChild(label);
      wrap.appendChild(input);
      host.appendChild(wrap);
    }

    function renderFields() {
      host.innerHTML = '';
      spec().fields.forEach(addField);
      hintState = 'idle';
    }

    function readFields() {
      var out = {};
      Array.prototype.forEach.call(host.querySelectorAll('[name]'), function (node) {
        out[node.name] = node.type === 'checkbox' ? node.checked : node.value;
      });
      return out;
    }

    function writeFields(values) {
      Object.keys(values || {}).forEach(function (name) {
        var node = host.querySelector('[name="' + name + '"]');
        if (!node) return;
        if (node.type === 'checkbox') node.checked = !!values[name];
        else node.value = values[name] == null ? '' : String(values[name]);
      });
    }

    function say(message) {
      hint.textContent = message;
    }

    function draw() {
      if (!hasQR) return;

      var values = readFields();
      var built = String(window.QR.build(type, values) || '').trim();

      if (!built) {
        payload = '';
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        say(spec().need);
        hintState = 'error';
        return;
      }

      var result = window.QR.draw(canvas, {
        text: built, ecc: 'M', size: 512, fg: '#17150f', bg: '#ffffff'
      });

      if (!result.ok) {
        payload = '';
        say('That is too much for one code. Shorten it.');
        hintState = 'error';
        return;
      }

      payload = built;
      if (hintState === 'error') {
        say(spec().hint);
        hintState = 'idle';
      }
    }

    var redraw = debounce(draw, 80);

    host.addEventListener('input', redraw);
    host.addEventListener('change', redraw);

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var next = chip.getAttribute('data-type');
        if (!TYPES[next]) return;

        drafts[type] = readFields();
        type = next;

        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });

        renderFields();
        writeFields(drafts[type] || TYPES[type].sample);
        say(TYPES[type].hint);
        draw();
      });
    });

    function name(ext) {
      return 'qr-offline-' + Date.now().toString(36) + '.' + ext;
    }

    function save(blob, filename) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    function saved(message) {
      say(message);
      hintState = 'saved';
    }

    var png = $('makePng');
    if (png) {
      png.addEventListener('click', function () {
        if (!payload || !hasQR) return;
        var out = document.createElement('canvas');
        window.QR.draw(out, { text: payload, ecc: 'M', size: 1024, fg: '#17150f', bg: '#ffffff' });
        if (!out.toBlob) return;
        out.toBlob(function (blob) {
          if (blob) save(blob, name('png'));
          saved('Saved a PNG at 1024 px.');
        }, 'image/png');
      });
    }

    var svg = $('makeSvg');
    if (svg) {
      svg.addEventListener('click', function () {
        if (!payload || !hasQR) return;
        var source = window.QR.toSvg({ text: payload, ecc: 'M', size: 1024, fg: '#17150f', bg: '#ffffff' });
        if (!source) return;
        save(new Blob([source], { type: 'image/svg+xml' }), name('svg'));
        saved('Saved an SVG that stays sharp at any size.');
      });
    }

    var copy = $('makeCopy');
    if (copy) {
      copy.addEventListener('click', function () {
        if (!payload) return;
        var done = function () { saved('Copied the image to the clipboard.'); };
        if (canvas.toBlob && navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
          canvas.toBlob(function (blob) {
            if (!blob) { done(); return; }
            navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(done, done);
          }, 'image/png');
        } else {
          done();
        }
      });
    }

    renderFields();
    writeFields(TYPES.text.sample);
    say(TYPES.text.hint);
    draw();
  }

  /* ---------- stats: error correction ---------- */
  var ECC = { L: 7, M: 15, Q: 25, H: 30 };
  var ECC_COPY = {
    L: 'At Screen, a clean code on a clean display. About 7% of the modules can be damaged.',
    M: 'At Standard, a code printed normally. About 15% of the modules can be damaged.',
    Q: 'At Sticker, a code that gets handled. About 25% of the modules can be damaged.',
    H: 'At Rough use, a code that gets scratched. About 30% of the modules can be damaged.'
  };

  function setUpStats() {
    var canvas = $('eccQr');
    var row = $('eccRow');
    var figure = $('eccFigure');
    var note = $('eccNote');
    var explain = $('eccExplain');
    if (!canvas || !row || !hasQR) return;

    var buttons = [].slice.call(row.querySelectorAll('button'));

    function knockOut(level) {
      var size = 360;
      var result = window.QR.draw(canvas, {
        text: DEFAULT_TEXT, ecc: level, size: size, fg: '#17150f', bg: '#ffffff'
      });
      if (!result.ok) return;

      var ctx = canvas.getContext('2d');
      var count = result.moduleCount;
      var quiet = 4;
      var cell = size / (count + quiet * 2);
      var pixels = ctx.getImageData(0, 0, size, size).data;
      var dark = [];
      var r, c;

      for (r = 0; r < count; r++) {
        for (c = 0; c < count; c++) {
          var x = Math.floor((c + quiet + .5) * cell);
          var y = Math.floor((r + quiet + .5) * cell);
          var i = (y * size + x) * 4;
          if (pixels[i] < 120) dark.push([r, c]);
        }
      }

      var seed = 20261201;
      function random() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      for (var k = dark.length - 1; k > 0; k--) {
        var j = Math.floor(random() * (k + 1));
        var swap = dark[k];
        dark[k] = dark[j];
        dark[j] = swap;
      }

      var share = ECC[level] / 100;
      var gone = Math.round(dark.length * share);
      ctx.fillStyle = '#ffffff';
      for (var n = 0; n < gone; n++) {
        var m = dark[n];
        ctx.fillRect(
          Math.round((m[1] + quiet) * cell),
          Math.round((m[0] + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }

    function set(level) {
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-ecc') === level));
      });
      figure.textContent = String(ECC[level]);
      note.textContent = 'of the code can be missing and it still reads.';
      explain.textContent = ECC_COPY[level];
      knockOut(level);
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () { set(b.getAttribute('data-ecc')); });
    });

    set('M');
  }

  /* ---------- scroll scenes ---------- */
  function setUpScenes() {
    var scenes = [].slice.call(document.querySelectorAll('.scene[data-scene]'));
    if (!scenes.length) return;

    var live = [];
    var raf = 0;

    function allowed() {
      return !!(desktop && desktop.matches && !(reduce && reduce.matches));
    }

    function measure() {
      raf = 0;
      var vh = window.innerHeight || 1;
      for (var i = 0; i < live.length; i++) {
        var scene = live[i];
        var rect = scene.getBoundingClientRect();
        var hold = scene.offsetHeight - vh;
        if (hold <= 0) continue;
        var p = clamp(-rect.top / hold, 0, 1);
        scene.style.setProperty('--p', p.toFixed(4));
      }
    }

    function queue() {
      if (!raf) raf = requestAnimationFrame(measure);
    }

    function apply() {
      var on = allowed();
      live = [];
      scenes.forEach(function (scene) {
        scene.classList.toggle('is-live', on);
        scene.classList.toggle('is-rest', !on);
        if (on) live.push(scene);
      });
      queue();
    }

    apply();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', apply);
    if (reduce && reduce.addEventListener) reduce.addEventListener('change', apply);
    if (desktop && desktop.addEventListener) desktop.addEventListener('change', apply);
  }

  /* ---------- reveals ---------- */
  function setUpReveals() {
    var targets = [].slice.call(document.querySelectorAll(
      '.intro h2, .intro-body, .proof-lead, .proof-tile, .stats h2, .stats-control, .stats-art, .stats-result, .stats-explain, .cta-copy, .cta-art, .scene-head, .make-card, .scan-stage'
    ));
    if (!targets.length) return;

    targets.forEach(function (el) { el.classList.add('reveal'); });

    if (reduce && reduce.matches) {
      targets.forEach(function (el) { el.classList.add('in'); });
      return;
    }

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });

    targets.forEach(function (el) { io.observe(el); });

    /* If anything goes wrong above, nothing stays invisible. */
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add('in'); });
    }, 2600);
  }

  function start() {
    setUpHero();
    setUpScan();
    setUpMake();
    setUpStats();
    setUpScenes();
    setUpReveals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
}());
