/* ==========================================================================
   QR / Offline — extension popup.

   Two jobs, one tab each:

     Create  any payload the site can build, with "This page" first and
             selected when the popup opens on a normal page
     Scan    every code already on the page, plus any image you hand it

   The gear in the header holds only app-wide choices. Code settings live in
   Create and scan settings live in Scan, next to the thing they change.

   Everything is local. The only fetch is a cross-origin image the page itself
   could not read, after the user grants all-sites access once.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var el = {
    tabCreate: $('tab-create'),
    tabScan: $('tab-scan'),
    panelCreate: $('panel-create'),
    panelScan: $('panel-scan'),
    panelSettings: $('panel-settings'),
    settingsBtn: $('settingsBtn'),
    settingsBack: $('settingsBack'),

    createCanvas: $('createCanvas'),
    createNote: $('createNote'),
    pageIdentity: $('pageIdentity'),
    pageTitle: $('pageTitle'),
    pageUrl: $('pageUrl'),
    typeChips: $('typeChips'),
    formArea: $('formArea'),
    pageActions: $('pageActions'),
    pagePng: $('pagePng'),
    pageSvg: $('pageSvg'),
    pageCopy: $('pageCopy'),
    pageEdit: $('pageEdit'),
    pageScanLink: $('pageScanLink'),
    createActions: $('createActions'),
    createPng: $('createPng'),
    createSvg: $('createSvg'),
    createCopy: $('createCopy'),
    createStatus: $('createStatus'),
    codeAdv: $('codeAdv'),
    logoBtn: $('logoBtn'),
    logoClear: $('logoClear'),
    logoInput: $('logoInput'),

    scanPage: $('scanPage'),
    scanImage: $('scanImage'),
    scanPaste: $('scanPaste'),
    scanStatus: $('scanStatus'),
    permission: $('permission'),
    permissionText: $('permissionText'),
    permissionBtn: $('permissionBtn'),
    scanResults: $('scanResults'),
    imageFile: $('imageFile'),
    scanAdv: $('scanAdv'),
    clearHighlights: $('clearHighlights'),
    accessState: $('accessState'),
    accessBtn: $('accessBtn'),

    setTheme: $('setTheme'),
    setEcc: $('setEcc'),
    setSize: $('setSize'),
    setFg: $('setFg'),
    setBg: $('setBg'),
    setSwap: $('setSwap'),
    setContrast: $('setContrast'),
    setAutoCopy: $('setAutoCopy'),
    setAutoScan: $('setAutoScan'),
    setScreenshot: $('setScreenshot'),
    setDeepScan: $('setDeepScan'),
    setOned: $('setOned'),
    setHighlight: $('setHighlight'),
    setReset: $('setReset'),

    toast: $('toast')
  };

  var VIEWS = ['create', 'scan'];

  /* One broad grant instead of a new prompt on every host. */
  var ALL_ORIGINS = ['*://*/*'];

  var SETTINGS_KEY = 'qrSettings';

  var DEFAULTS = {
    theme: 'system',     /* system | light | dark */
    ecc: 'M',            /* L | M | Q | H */
    size: 512,           /* exported PNG size */
    fg: '#17150f',       /* module colour */
    bg: '#ffffff',       /* background colour */
    autoCopy: false,     /* copy the page code when the popup opens */
    autoScan: false,     /* scan the page when the popup opens */
    screenshot: true,    /* read the visible tab during a page scan */
    deepScan: true,      /* sweep for several codes at once */
    oned: true,          /* let ZXing read 1D barcodes too */
    highlight: -1        /* -1 sticky, 0 off, otherwise seconds */
  };

  var settings = {};

  Object.keys(DEFAULTS).forEach(function (key) { settings[key] = DEFAULTS[key]; });

  var state = {
    view: 'create',
    settingsOpen: false,
    page: { text: '', title: '', url: '', tabId: 0, windowId: 0 },
    create: { type: 'page', logo: null, logoUrl: '', text: '' },
    scan: { hits: [], seen: {}, blocked: [], gen: 0, highlighted: 0 }
  };

  /* ---------- tiny helpers ---------- */
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function firstLine(text) {
    return String(text || '').split(/\r?\n/)[0].slice(0, 120);
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  function fileName(ext, hint) {
    var base = hint || hostOf(state.page.url) || 'qr-code';
    base = base.replace(/[^a-z0-9.-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'qr-code';
    return base + '.' + ext;
  }

  var toastTimer = null;

  function toast(message, isError) {
    el.toast.textContent = message;
    el.toast.className = 'toast' + (isError ? ' is-error' : '');
    el.toast.setAttribute('data-show', 'true');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.setAttribute('data-show', 'false');
    }, 2600);
  }

  function setStatus(node, message, kind) {
    node.textContent = message || '';
    node.className = 'status' + (kind ? ' is-' + kind : '');
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* Only schemes that a browser will actually open from a link. Anything else
     stays plain text so a hostile code cannot dress up as a button. */
  function safeHref(href) {
    return /^(https?:\/\/|mailto:|tel:|sms:|geo:)/i.test(String(href || '')) ? href : '';
  }

  /* ---------- settings ---------- */
  function loadSettings() {
    return new Promise(function (resolve) {
      var api = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

      if (!api) { resolve(settings); return; }

      api.get(SETTINGS_KEY).then(function (got) {
        var saved = got && got[SETTINGS_KEY];

        if (saved && typeof saved === 'object') {
          Object.keys(DEFAULTS).forEach(function (key) {
            if (saved[key] !== undefined && saved[key] !== null) settings[key] = saved[key];
          });
        }

        resolve(settings);
      }).catch(function () { resolve(settings); });
    });
  }

  function saveSettings(patch) {
    Object.keys(patch || {}).forEach(function (key) {
      var value = patch[key];

      if (key === 'size' || key === 'highlight') {
        var n = parseInt(value, 10);
        value = isNaN(n) ? DEFAULTS[key] : n;
      }

      settings[key] = value;
    });

    try {
      var write = {};
      write[SETTINGS_KEY] = settings;
      chrome.storage.local.set(write);
    } catch (e) { /* without storage the popup still works for this session */ }
  }

  function applyTheme() {
    var root = document.documentElement;

    if (settings.theme === 'light' || settings.theme === 'dark') {
      root.setAttribute('data-theme', settings.theme);
    } else {
      root.removeAttribute('data-theme');
    }
  }

  function channel(value) {
    var v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function luminance(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 0;
    var n = parseInt(m[1], 16);
    return 0.2126 * channel((n >> 16) & 255) +
      0.7152 * channel((n >> 8) & 255) +
      0.0722 * channel(n & 255);
  }

  function contrastRatio(a, b) {
    var la = luminance(a);
    var lb = luminance(b);
    var hi = Math.max(la, lb);
    var lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function refreshCodes() {
    renderCreate();
  }

  function canvasBlob(canvas) {
    return new Promise(function (resolve) {
      try {
        canvas.toBlob(function (blob) { resolve(blob || null); }, 'image/png');
      } catch (e) {
        resolve(null);
      }
    });
  }

  function saveBlob(blob, name) {
    if (!blob) { toast('Could not build the file.', true); return; }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 6000);
  }

  function saveCanvas(canvas, name) {
    canvasBlob(canvas).then(function (blob) { saveBlob(blob, name); });
  }

  function copyText(text, message) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(function () {
      toast(message || 'Copied.');
    }).catch(function () {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? (message || 'Copied.') : 'Could not copy.', !ok);
    });
  }

  function copyCanvas(canvas, message) {
    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      toast('This browser cannot copy images — use PNG.', true);
      return;
    }

    canvasBlob(canvas).then(function (blob) {
      if (!blob) throw new Error('no-blob');
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    }).then(function () {
      toast(message || 'Copied the code image.');
    }).catch(function () {
      toast('Could not copy the image — use PNG.', true);
    });
  }

  function button(label, onClick, className) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (className ? ' ' + className : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  /* ---------- navigation ---------- */
  function go(view) {
    if (VIEWS.indexOf(view) === -1) view = 'create';
    state.view = view;
    state.settingsOpen = false;

    el.panelSettings.hidden = true;
    el.settingsBtn.setAttribute('aria-expanded', 'false');

    VIEWS.forEach(function (v) {
      var tab = el['tab' + cap(v)];
      var panel = el['panel' + cap(v)];
      var on = v === view;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });

    if (view === 'create') renderCreate();
    if (view === 'scan') renderAccess();
  }

  function openSettings() {
    state.settingsOpen = true;
    el.panelCreate.hidden = true;
    el.panelScan.hidden = true;
    el.panelSettings.hidden = false;
    el.settingsBtn.setAttribute('aria-expanded', 'true');
    renderSettings();
    renderAccess();
    el.settingsBack.focus();
  }

  function bindTabs() {
    VIEWS.forEach(function (v, i) {
      var tab = el['tab' + cap(v)];

      tab.addEventListener('click', function () { go(v); });

      tab.addEventListener('keydown', function (e) {
        var next = -1;
        if (e.key === 'ArrowRight') next = (i + 1) % VIEWS.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + VIEWS.length) % VIEWS.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = VIEWS.length - 1;
        if (next < 0) return;
        e.preventDefault();
        go(VIEWS[next]);
        el['tab' + cap(VIEWS[next])].focus();
      });
    });

    el.settingsBtn.addEventListener('click', function () {
      if (state.settingsOpen) go(state.view);
      else openSettings();
    });

    el.settingsBack.addEventListener('click', function () { go(state.view); });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && state.settingsOpen) go(state.view);
    });
  }

  /* ---------- Create ---------- */
  var TYPES = [
    { id: 'page', label: 'This page' },
    { id: 'text', label: 'Text' },
    { id: 'link', label: 'Link' },
    { id: 'wifi', label: 'Wi-Fi' },
    { id: 'contact', label: 'Contact' },
    { id: 'email', label: 'Email' },
    { id: 'phone', label: 'Phone' },
    { id: 'sms', label: 'Message' },
    { id: 'geo', label: 'Location' }
  ];

  var FORMS = {
    text: [
      { name: 'text', label: 'Text', type: 'textarea', placeholder: 'Anything you like' }
    ],
    link: [
      { name: 'url', label: 'Address', type: 'text', placeholder: 'example.com or https://…' }
    ],
    wifi: [
      { name: 'ssid', label: 'Network name', type: 'text', placeholder: 'Studio' },
      { name: 'pass', label: 'Password', type: 'password', placeholder: 'Leave empty for an open network' },
      { name: 'sec', label: 'Security', type: 'select', options: [
        ['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'Open']
      ] },
      { name: 'hidden', label: 'Hidden network', type: 'check' }
    ],
    contact: [
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Ada Lovelace' },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+91 90000 00000' },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'ada@example.com' },
      { name: 'org', label: 'Organisation', type: 'text', placeholder: 'Analytical Engines' }
    ],
    email: [
      { name: 'to', label: 'To', type: 'email', placeholder: 'hello@example.com' },
      { name: 'sub', label: 'Subject', type: 'text', placeholder: 'Hello' },
      { name: 'body', label: 'Message', type: 'textarea', placeholder: 'Optional' }
    ],
    phone: [
      { name: 'tel', label: 'Number', type: 'tel', placeholder: '+91 90000 00000' }
    ],
    sms: [
      { name: 'tel', label: 'Number', type: 'tel', placeholder: '+91 90000 00000' },
      { name: 'msg', label: 'Message', type: 'textarea', placeholder: 'Optional' }
    ],
    geo: [
      { name: 'lat', label: 'Latitude', type: 'text', placeholder: '19.0760' },
      { name: 'lng', label: 'Longitude', type: 'text', placeholder: '72.8777' },
      { name: 'label', label: 'Place name', type: 'text', placeholder: 'Optional' }
    ]
  };

  function buildChips() {
    TYPES.forEach(function (type) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (type.id === 'page' ? ' chip-page' : '');
      chip.textContent = type.label;
      chip.setAttribute('role', 'tab');
      chip.setAttribute('data-type', type.id);
      chip.setAttribute('aria-selected', 'false');
      chip.addEventListener('click', function () { setType(type.id); });
      el.typeChips.appendChild(chip);
    });
  }

  function setType(type) {
    state.create.type = type;

    Array.prototype.forEach.call(el.typeChips.children, function (chip) {
      chip.setAttribute('aria-selected', chip.getAttribute('data-type') === type ? 'true' : 'false');
    });

    if (type === 'page') {
      el.formArea.textContent = '';
      el.formArea.hidden = true;
    } else {
      el.formArea.hidden = false;
      renderForm(type);
    }

    renderCreate();
  }

  function renderForm(type) {
    el.formArea.textContent = '';

    (FORMS[type] || FORMS.text).forEach(function (field) {
      if (field.type === 'check') {
        var wrap = document.createElement('label');
        wrap.className = 'check';
        var box = document.createElement('input');
        box.type = 'checkbox';
        box.id = 'f-' + field.name;
        box.name = field.name;
        box.addEventListener('change', renderCreate);
        var text = document.createElement('span');
        text.textContent = field.label;
        wrap.appendChild(box);
        wrap.appendChild(text);
        el.formArea.appendChild(wrap);
        return;
      }

      var row = document.createElement('div');
      row.className = 'field';

      var label = document.createElement('label');
      label.textContent = field.label;
      label.setAttribute('for', 'f-' + field.name);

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
        input.rows = 3;
      } else {
        input = document.createElement('input');
        input.type = field.type;
      }

      input.id = 'f-' + field.name;
      input.name = field.name;
      input.placeholder = field.placeholder || '';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.addEventListener('input', renderCreate);
      input.addEventListener('change', renderCreate);

      row.appendChild(label);
      row.appendChild(input);
      el.formArea.appendChild(row);
    });
  }

  function fillFields(values) {
    Object.keys(values || {}).forEach(function (name) {
      var input = el.formArea.querySelector('[name="' + name + '"]');
      if (!input) return;
      if (input.type === 'checkbox') input.checked = !!values[name];
      else input.value = values[name] == null ? '' : String(values[name]);
    });
    renderCreate();
  }

  function readFields() {
    var out = {};
    Array.prototype.forEach.call(el.formArea.querySelectorAll('[name]'), function (input) {
      out[input.name] = input.type === 'checkbox' ? input.checked : input.value;
    });
    return out;
  }

  function buildPayload() {
    var fields = readFields();

    if (state.create.type === 'link') {
      var url = String(fields.url || '').trim();
      if (!url) return '';
      if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
      return url;
    }

    return QR.build(state.create.type, fields);
  }

  function currentPayload() {
    if (state.create.type === 'page') return state.page.text;
    return buildPayload();
  }

  function renderCreate() {
    var isPage = state.create.type === 'page';
    var text = currentPayload();
    state.create.text = text;

    el.pageIdentity.hidden = !isPage;
    el.pageScanLink.hidden = !(isPage && state.page.tabId && /^https?:/i.test(state.page.url));

    if (isPage) {
      el.pageTitle.textContent = state.page.title || 'This page';
      el.pageTitle.title = state.page.title || '';
      el.pageUrl.textContent = state.page.url || '';
      el.pageUrl.title = state.page.url || '';
      el.pageUrl.hidden = !state.page.url;
    }

    if (!text) {
      el.createCanvas.hidden = true;
      el.createNote.hidden = false;
      el.createNote.textContent = isPage
        ? (state.page.tabId
          ? 'There is nothing on this page to encode.'
          : 'Open the popup from a page to make a code for it.')
        : 'Fill in the form to see the code.';
      el.pageActions.hidden = true;
      el.createActions.hidden = true;
      setStatus(el.createStatus, '');
      return;
    }

    var info = QR.draw(el.createCanvas, {
      text: text,
      size: settings.size,
      ecc: settings.ecc,
      fg: settings.fg,
      bg: settings.bg,
      logo: isPage ? null : state.create.logo
    });

    if (!info.ok) {
      el.createCanvas.hidden = true;
      el.createNote.hidden = false;
      el.createNote.textContent = 'That payload is too long for one code. Try a shorter one, or lower the error correction.';
      el.pageActions.hidden = true;
      el.createActions.hidden = true;
      setStatus(el.createStatus, 'Too long to encode.', 'error');
      return;
    }

    el.createCanvas.hidden = false;
    el.createNote.hidden = true;
    el.pageActions.hidden = !isPage;
    el.createActions.hidden = isPage;
    setStatus(el.createStatus, '');
  }

  function bindPage() {
    el.pagePng.addEventListener('click', function () {
      if (!state.page.text) return;
      saveCanvas(el.createCanvas, fileName('png'));
    });

    el.pageSvg.addEventListener('click', function () {
      if (!state.page.text) return;
      var markup = QR.toSvg({
        text: state.page.text,
        size: settings.size,
        ecc: settings.ecc,
        fg: settings.fg,
        bg: settings.bg
      });
      if (!markup) { toast('Could not build the SVG.', true); return; }
      saveBlob(new Blob([markup], { type: 'image/svg+xml' }), fileName('svg'));
    });

    el.pageCopy.addEventListener('click', function () {
      if (!state.page.text) return;
      copyCanvas(el.createCanvas, 'Copied the code image.');
    });

    el.pageEdit.addEventListener('click', function () {
      if (!state.page.text) return;
      var isUrl = /^https?:\/\//i.test(state.page.text);
      setType(isUrl ? 'link' : 'text');
      fillFields(isUrl ? { url: state.page.text } : { text: state.page.text });
    });

    el.pageScanLink.addEventListener('click', function () {
      go('scan');
      startPageScan();
    });
  }

  function bindCreate() {
    el.logoBtn.addEventListener('click', function () { el.logoInput.click(); });

    el.logoInput.addEventListener('change', function () {
      var file = el.logoInput.files && el.logoInput.files[0];
      el.logoInput.value = '';
      if (!file) return;

      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = String(reader.result || '');
        QR.loadImage(dataUrl).then(function (img) {
          state.create.logo = img;
          state.create.logoUrl = dataUrl;
          el.logoClear.hidden = false;
          el.logoBtn.textContent = 'Change logo';
          renderCreate();
          toast('Logo added — keep it small so the code still scans.');
        }).catch(function () {
          toast('That image could not be read.', true);
        });
      };
      reader.onerror = function () { toast('That image could not be read.', true); };
      reader.readAsDataURL(file);
    });

    el.logoClear.addEventListener('click', function () {
      state.create.logo = null;
      state.create.logoUrl = '';
      el.logoClear.hidden = true;
      el.logoBtn.textContent = 'Add logo';
      renderCreate();
    });

    el.createPng.addEventListener('click', function () {
      if (!state.create.text) return;
      saveCanvas(el.createCanvas, fileName('png', 'qr-' + state.create.type));
      setStatus(el.createStatus, 'Saved.', 'ok');
    });

    el.createSvg.addEventListener('click', function () {
      if (!state.create.text) return;
      var markup = QR.toSvg({
        text: state.create.text,
        size: settings.size,
        ecc: settings.ecc,
        fg: settings.fg,
        bg: settings.bg,
        logoUrl: state.create.logoUrl
      });
      if (!markup) { setStatus(el.createStatus, 'Could not build the SVG.', 'error'); return; }
      saveBlob(new Blob([markup], { type: 'image/svg+xml' }), fileName('svg', 'qr-' + state.create.type));
      setStatus(el.createStatus, 'Saved.', 'ok');
    });

    el.createCopy.addEventListener('click', function () {
      if (!state.create.text) return;
      copyCanvas(el.createCanvas);
      setStatus(el.createStatus, 'Copied — paste it anywhere.', 'ok');
    });
  }

  function loadActiveTab() {
    return chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
      var tab = tabs && tabs[0];

      state.page = { text: '', title: '', url: '', tabId: 0, windowId: 0 };

      if (!tab || !tab.id) return;

      state.page.tabId = tab.id;
      state.page.windowId = tab.windowId;

      if (!tab.url) return;

      state.page.text = tab.url;
      state.page.url = tab.url;
      state.page.title = tab.title || hostOf(tab.url) || tab.url;
    }).catch(function () {
      state.page = { text: '', title: '', url: '', tabId: 0, windowId: 0 };
    });
  }

  /* ---------- Scan ---------- */
  var WHERE_LABEL = {
    image: 'image',
    canvas: 'canvas',
    svg: 'inline SVG',
    background: 'background image',
    screenshot: 'on screen',
    file: 'your image',
    clipboard: 'clipboard',
    link: 'this link'
  };

  var KIND_LABEL = {
    url: 'Link', wifi: 'Wi-Fi', contact: 'Contact', email: 'Email',
    phone: 'Phone', sms: 'Message', geo: 'Location', app: 'App link', text: 'Text'
  };

  function setScanStatus(message, kind) {
    setStatus(el.scanStatus, message, kind);
  }

  function resultCard(hit) {
    var parsed = QR.parse(hit.text);

    var li = document.createElement('li');
    li.className = 'result';

    var top = document.createElement('div');
    top.className = 'result-top';

    var kind = document.createElement('span');
    kind.className = 'result-kind';
    kind.textContent = KIND_LABEL[parsed.kind] || 'Code';

    var where = document.createElement('span');
    where.className = 'result-where';
    where.textContent = WHERE_LABEL[hit.where] || hit.where || '';

    top.appendChild(kind);
    top.appendChild(where);

    var title = document.createElement('p');
    title.className = 'result-title';
    title.textContent = parsed.title || parsed.text;

    li.appendChild(top);
    li.appendChild(title);

    if (parsed.text && parsed.text !== parsed.title) {
      var raw = document.createElement('p');
      raw.className = 'result-text';
      raw.textContent = parsed.text;
      li.appendChild(raw);
    }

    var actions = document.createElement('div');
    actions.className = 'result-actions';

    var href = safeHref(parsed.href);
    if (href) {
      var open = document.createElement('a');
      open.className = 'btn';
      open.href = href;
      open.target = '_blank';
      open.rel = 'noopener noreferrer';
      open.textContent = parsed.kind === 'url' ? 'Open link' : 'Open';
      actions.appendChild(open);
    }

    actions.appendChild(button('Copy', function () {
      copyText(parsed.text, 'Copied.');
    }));

    actions.appendChild(button('New code', function () {
      createFrom(parsed);
    }));

    li.appendChild(actions);
    return li;
  }

  function addHit(hit) {
    if (!hit || !hit.text) return false;
    if (state.scan.seen[hit.text]) return false;
    state.scan.seen[hit.text] = true;
    state.scan.hits.push(hit);
    el.scanResults.appendChild(resultCard(hit));
    return true;
  }

  function resetScan() {
    /* Bumping the generation makes any scan still in flight drop its results
       instead of writing them into the new list. */
    state.scan = { hits: [], seen: {}, blocked: [], gen: (state.scan.gen || 0) + 1, highlighted: 0 };
    el.scanResults.textContent = '';
    el.permission.hidden = true;
    return state.scan.gen;
  }

  function createFrom(parsed) {
    var type = 'text';
    var fields = { text: parsed.text };

    if (parsed.kind === 'url') {
      type = 'link';
      fields = { url: parsed.text };
    } else if (parsed.kind === 'wifi') {
      type = 'wifi';
      fields = {
        ssid: parsed.fields.ssid || '',
        pass: parsed.fields.pass || '',
        sec: (parsed.fields.sec || 'WPA').toUpperCase() === 'NOPASS' ? 'nopass' : (parsed.fields.sec || 'WPA'),
        hidden: !!parsed.fields.hidden
      };
    } else if (parsed.kind === 'contact') {
      type = 'contact';
      fields = {
        name: parsed.fields.name || '',
        phone: parsed.fields.phone || '',
        email: parsed.fields.email || '',
        org: parsed.fields.org || ''
      };
    }

    setType(type);
    fillFields(fields);
    go('create');
  }

  /* --- injection --- */
  function ensureInjected(tabId) {
    return chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['lib/jsqr.js', 'lib/zxing.min.js', 'lib/decode.js', 'content/scan.js']
    });
  }

  /* The scan resolves a promise inside the page, so ask for the finished
     result instead of relying on the injected call to hand one back. */
  function pollScanResult(tabId, tries) {
    return chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: function () { return window.__qrScanResult || null; }
    }).then(function (results) {
      var value = results && results[0] && results[0].result;
      if (value) return value;
      if (tries <= 0) return { hits: [], blocked: [], stats: { timedOut: true } };
      return sleep(150).then(function () { return pollScanResult(tabId, tries - 1); });
    });
  }

  function viewportMetrics(tabId) {
    return chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: function () {
        return {
          w: window.innerWidth,
          h: window.innerHeight,
          x: window.scrollX,
          y: window.scrollY,
          dpr: window.devicePixelRatio || 1
        };
      }
    }).then(function (results) {
      return results && results[0] && results[0].result;
    }).catch(function () { return null; });
  }

  function screenshotPass(tabId) {
    if (!settings.screenshot) return Promise.resolve([]);

    var windowId = state.page.windowId;

    var ready = windowId
      ? Promise.resolve(windowId)
      : chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
        return tabs && tabs[0] ? tabs[0].windowId : 0;
      });

    return ready.then(function (id) {
      if (!id) return null;
      return Promise.all([
        chrome.tabs.captureVisibleTab(id, { format: 'png' }).catch(function () { return null; }),
        viewportMetrics(tabId)
      ]);
    }).then(function (pair) {
      if (!pair) return [];

      var dataUrl = pair[0];
      var metrics = pair[1];
      if (!dataUrl || !metrics) return [];

      return Decode.imageAllSized(dataUrl, {
        maxEdge: 1600,
        multi: settings.deepScan,
        oned: settings.oned,
        deadline: Date.now() + 5000
      }).then(function (res) {
        if (!res || !res.hits || !res.hits.length || !res.width) return [];

        var sx = metrics.w / res.width;
        var sy = metrics.h / res.height;

        return res.hits.map(function (hit) {
          var out = { text: hit.text, format: hit.format, where: 'screenshot', rect: null };

          if (hit.box) {
            out.rect = {
              x: hit.box.x * sx + metrics.x,
              y: hit.box.y * sy + metrics.y,
              w: hit.box.w * sx,
              h: hit.box.h * sy
            };
          }

          return out;
        });
      });
    }).catch(function () { return []; });
  }

  /* Two passes can land on the same code; same text with centres inside one
     code-width is one box. Same text across the page stays two boxes. */
  function dedupeNear(hits) {
    var out = [];

    (hits || []).forEach(function (hit) {
      if (!hit || !hit.text || !hit.rect) return;

      for (var i = 0; i < out.length; i++) {
        if (out[i].text !== hit.text) continue;

        var a = out[i].rect;
        var b = hit.rect;
        var dx = (a.x + a.w / 2) - (b.x + b.w / 2);
        var dy = (a.y + a.h / 2) - (b.y + b.h / 2);
        var reach = Math.max(20, Math.min(a.w, a.h, b.w, b.h));

        if (Math.sqrt(dx * dx + dy * dy) < reach) return;
      }

      out.push(hit);
    });

    return out;
  }

  function paintHighlights(hits) {
    if (!state.page.tabId) return Promise.resolve();
    if (settings.highlight === 0) return Promise.resolve();

    var boxes = dedupeNear(hits);
    if (!boxes.length) return Promise.resolve();

    var opts = settings.highlight < 0
      ? { sticky: true }
      : { sticky: false, ms: settings.highlight * 1000 };

    return chrome.scripting.executeScript({
      target: { tabId: state.page.tabId },
      func: function (payload, options) {
        if (!window.__qrPageScan) return 0;
        return window.__qrPageScan.show(payload, options);
      },
      args: [
        boxes.map(function (hit) { return { text: hit.text, rect: hit.rect }; }),
        opts
      ]
    }).then(function (results) {
      var count = results && results[0] && results[0].result;
      state.scan.highlighted = count || 0;
    }).catch(function () {});
  }

  function clearOnPage() {
    if (!state.page.tabId) return Promise.resolve();

    return chrome.scripting.executeScript({
      target: { tabId: state.page.tabId },
      func: function () {
        if (window.__qrPageScan) window.__qrPageScan.clear();
      }
    }).then(function () {
      state.scan.highlighted = 0;
    }).catch(function () {});
  }

  function startPageScan() {
    var tabId = state.page.tabId;

    if (!tabId) {
      setScanStatus('Open the popup on a page to scan it.', 'error');
      return;
    }

    var gen = resetScan();
    var startedAt = Date.now();
    setScanStatus('Looking for codes on this page…');
    tellPort(tabId);

    ensureInjected(tabId).then(function () {
      return chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: function (budget, multi) {
          window.__qrScanResult = null;
          window.__qrPageScan.run(budget, { multi: multi }).then(function (result) {
            window.__qrScanResult = result;
          });
        },
        args: [7000, !!settings.deepScan]
      });
    }).then(function () {
      return pollScanResult(tabId, 60);
    }).then(function (result) {
      if (gen !== state.scan.gen) return null;

      var hits = (result && result.hits) || [];
      var blocked = (result && result.blocked) || [];
      var stats = (result && result.stats) || {};

      return screenshotPass(tabId).then(function (shotHits) {
        return { hits: hits.concat(shotHits), blocked: blocked, stats: stats };
      });
    }).then(function (out) {
      if (!out || gen !== state.scan.gen) return null;

      state.scan.blocked = out.blocked;
      out.hits.forEach(addHit);

      var found = state.scan.hits.length;
      var ms = Math.round((Date.now() - startedAt) / 100) / 10 + ' s';

      if (found) {
        setScanStatus('Found ' + found + (found === 1 ? ' code' : ' codes') +
          (out.stats.candidates ? ' · ' + out.stats.candidates + ' elements checked' : '') +
          ' · ' + ms + '.', 'ok');
      } else if (out.blocked.length) {
        setScanStatus('No readable code yet — some images are hosted elsewhere.');
      } else {
        setScanStatus('No codes found on this page.');
      }

      if (out.blocked.length) askPermission(out.blocked, gen);

      return paintHighlights(out.hits);
    }).catch(function (err) {
      if (gen !== state.scan.gen) return;
      setScanStatus(scanError(err), 'error');
    });
  }

  function scanError(err) {
    var message = String((err && err.message) || err || '');

    if (/cannot be scripted|Cannot access|The extensions gallery/i.test(message)) {
      return 'Chrome does not allow extensions to read this page.';
    }
    if (/No tab with id/i.test(message)) {
      return 'That tab is gone. Reopen the popup on the page.';
    }
    return 'The page could not be scanned. Try an image instead.';
  }

  /* ---------- permission: all sites, once ---------- */
  function hasAllSites() {
    return chrome.permissions.contains({ origins: ALL_ORIGINS }).catch(function () { return false; });
  }

  function requestAllSites() {
    return hasAllSites().then(function (granted) {
      if (granted) return true;
      return chrome.permissions.request({ origins: ALL_ORIGINS }).catch(function () { return false; });
    });
  }

  function renderAccess() {
    hasAllSites().then(function (granted) {
      el.accessState.textContent = granted
        ? 'On. Codes inside images hosted on other sites can be read.'
        : 'Off. Codes inside images hosted on other sites cannot be read.';
      el.accessBtn.textContent = granted ? 'Revoke access' : 'Allow all sites';
      el.accessBtn.setAttribute('data-granted', granted ? 'true' : 'false');
    });
  }

  function askPermission(blocked, gen) {
    el.permission.hidden = false;
    el.permissionText.textContent =
      'Some codes sit inside images hosted by another site, so the page itself cannot read their pixels. ' +
      'Allow all sites once and they will be checked here — nothing is uploaded.';

    el.permissionBtn.textContent = 'Allow all sites';

    el.permissionBtn.onclick = function () {
      el.permissionBtn.disabled = true;

      requestAllSites().then(function (granted) {
        el.permissionBtn.disabled = false;
        el.permission.hidden = true;
        renderAccess();

        if (!granted) { toast('Access was not granted.', true); return null; }
        if (gen !== state.scan.gen) return null;

        setScanStatus('Reading the images that were blocked…');
        return fetchBlocked(blocked);
      }).then(function (found) {
        if (!found || gen !== state.scan.gen) return;

        var added = found.filter(addHit).length;
        var total = state.scan.hits.length;

        if (added) {
          setScanStatus('Found ' + total + (total === 1 ? ' code' : ' codes') + '.', 'ok');
          paintHighlights(found);
        } else if (found.length) {
          setScanStatus('Those images held codes already listed.', 'ok');
        } else {
          setScanStatus('Those images held no code.');
        }
      }).catch(function () {
        el.permissionBtn.disabled = false;
        toast('Chrome would not ask for that permission.', true);
      });
    };
  }

  function fetchBlocked(blocked) {
    var found = [];

    return blocked.reduce(function (chain, item) {
      return chain.then(function () {
        return fetch(item.src, { credentials: 'include' })
          .then(function (res) { return res.ok ? res.blob() : null; })
          .catch(function () { return null; })
          .then(function (blob) {
            if (!blob) return null;

            return Decode.imageAllSized(blob, {
              maxEdge: 1600,
              multi: settings.deepScan,
              oned: settings.oned,
              deadline: Date.now() + 5000
            });
          })
          .then(function (res) {
            if (!res || !res.hits || !res.hits.length) return;

            var rect = item.rect;

            res.hits.forEach(function (hit) {
              if (!hit || !hit.text) return;

              var out = { text: hit.text, format: hit.format, where: 'image', rect: null };

              if (rect && hit.box && res.width) {
                var sx = rect.w / res.width;
                var sy = rect.h / res.height;
                out.rect = {
                  x: rect.x + hit.box.x * sx,
                  y: rect.y + hit.box.y * sy,
                  w: hit.box.w * sx,
                  h: hit.box.h * sy
                };
              }

              found.push(out);
            });
          })
          .catch(function () {});
      });
    }, Promise.resolve()).then(function () { return found; });
  }

  function addHits(hits, where) {
    var added = 0;

    (hits || []).forEach(function (hit) {
      if (addHit({ text: hit.text, format: hit.format, where: where })) added++;
    });

    return added;
  }

  function decodeFile(file, where) {
    var gen = state.scan.gen;
    setScanStatus('Reading the image…');

    Decode.imageAllSized(file, {
      maxEdge: 1600,
      multi: settings.deepScan,
      oned: settings.oned,
      deadline: Date.now() + 6000
    }).then(function (res) {
      var hits = res && res.hits;
      if (gen !== state.scan.gen) return;

      if (!hits || !hits.length) {
        setScanStatus('No code found in that image.', 'error');
        return;
      }

      addHits(hits, where);

      var total = state.scan.hits.length;
      setScanStatus('Found ' + total + (total === 1 ? ' code' : ' codes') + '.', 'ok');
    }).catch(function () {
      if (gen !== state.scan.gen) return;
      setScanStatus('That image could not be read.', 'error');
    });
  }

  function bindScan() {
    el.scanPage.addEventListener('click', startPageScan);

    el.scanImage.addEventListener('click', function () { el.imageFile.click(); });

    el.imageFile.addEventListener('change', function () {
      var file = el.imageFile.files && el.imageFile.files[0];
      el.imageFile.value = '';
      if (!file) return;
      resetScan();
      decodeFile(file, 'file');
    });

    el.scanPaste.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.read) {
        toast('This browser cannot read the clipboard — paste with Ctrl+V.', true);
        return;
      }

      navigator.clipboard.read().then(function (items) {
        for (var i = 0; i < items.length; i++) {
          var types = items[i].types || [];
          for (var j = 0; j < types.length; j++) {
            if (types[j].indexOf('image/') === 0) {
              items[i].getType(types[j]).then(function (blob) {
                resetScan();
                decodeFile(blob, 'clipboard');
              });
              return;
            }
          }
        }
        toast('No image on the clipboard.', true);
      }).catch(function () {
        toast('Clipboard access was blocked — paste with Ctrl+V.', true);
      });
    });

    document.addEventListener('paste', function (e) {
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;

      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          var file = items[i].getAsFile();
          if (!file) continue;
          e.preventDefault();
          go('scan');
          resetScan();
          decodeFile(file, 'clipboard');
          return;
        }
      }
    });

    ['dragenter', 'dragover'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) {
          e.preventDefault();
        }
      });
    });

    document.addEventListener('drop', function (e) {
      var files = e.dataTransfer && e.dataTransfer.files;
      if (!files || !files.length) return;
      var image = null;
      for (var i = 0; i < files.length; i++) {
        if (files[i].type && files[i].type.indexOf('image/') === 0) { image = files[i]; break; }
      }
      if (!image) return;
      e.preventDefault();
      go('scan');
      resetScan();
      decodeFile(image, 'file');
    });

    el.clearHighlights.addEventListener('click', function () {
      clearOnPage().then(function () { toast('Highlights cleared.'); });
    });

    el.accessBtn.addEventListener('click', function () {
      el.accessBtn.disabled = true;

      hasAllSites().then(function (granted) {
        if (granted) {
          return chrome.permissions.remove({ origins: ALL_ORIGINS }).then(function () {
            toast('Access revoked.');
          });
        }
        return requestAllSites().then(function (ok) {
          toast(ok ? 'Access granted.' : 'Access was not granted.', !ok);
        });
      }).catch(function () {
        toast('Chrome would not change that permission.', true);
      }).then(function () {
        el.accessBtn.disabled = false;
        renderAccess();
      });
    });
  }

  /* ---------- opened from a context menu ---------- */
  function initFromLocation() {
    var params = new URLSearchParams(location.search);
    var text = params.get('t');
    var image = params.get('img');

    if (text) {
      var parsed = QR.parse(text);
      go('create');

      setType(parsed.kind === 'url' ? 'link' : 'text');
      fillFields(parsed.kind === 'url' ? { url: parsed.text } : { text: parsed.text });
      return true;
    }

    if (image) {
      go('scan');
      setScanStatus('Reading the image…');

      var gen = state.scan.gen;

      fetch(image, { credentials: 'include' })
        .then(function (res) { return res.ok ? res.blob() : Promise.reject(new Error('fetch')); })
        .then(function (blob) {
          return Decode.imageAllSized(blob, {
            maxEdge: 1600,
            multi: settings.deepScan,
            oned: settings.oned,
            deadline: Date.now() + 5000
          });
        })
        .then(function (res) {
          if (gen !== state.scan.gen) return;
          var hits = res && res.hits;
          if (!hits || !hits.length) { setScanStatus('No code found in that image.', 'error'); return; }
          addHits(hits, 'image');
          var total = state.scan.hits.length;
          setScanStatus('Found ' + total + (total === 1 ? ' code' : ' codes') + '.', 'ok');
        })
        .catch(function () {
          if (gen !== state.scan.gen) return;
          askImagePermission(image);
        });

      return true;
    }

    return false;
  }

  function askImagePermission(src) {
    var gen = state.scan.gen;

    el.permission.hidden = false;
    el.permissionText.textContent =
      'That image is hosted by another site. Allow all sites once and it will be read here — nothing is uploaded.';
    el.permissionBtn.textContent = 'Allow all sites';

    el.permissionBtn.onclick = function () {
      el.permissionBtn.disabled = true;

      requestAllSites().then(function (granted) {
        el.permissionBtn.disabled = false;
        el.permission.hidden = true;
        renderAccess();

        if (!granted) { toast('Access was not granted.', true); return null; }
        if (gen !== state.scan.gen) return null;

        setScanStatus('Reading the image…');
        return fetchBlocked([{ src: src, rect: null }]);
      }).then(function (found) {
        if (!found || gen !== state.scan.gen) return;
        if (!found.length) { setScanStatus('No code found in that image.', 'error'); return; }
        found.forEach(addHit);
        var total = state.scan.hits.length;
        setScanStatus('Found ' + total + (total === 1 ? ' code' : ' codes') + '.', 'ok');
      }).catch(function () {
        el.permissionBtn.disabled = false;
        toast('Chrome would not ask for that permission.', true);
      });
    };
  }

  /* ---------- settings ---------- */
  function markSeg(node, value) {
    if (!node) return;

    Array.prototype.forEach.call(node.children, function (button) {
      var on = button.getAttribute('data-value') === String(value);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderSettings() {
    markSeg(el.setTheme, settings.theme);
    markSeg(el.setEcc, settings.ecc);
    markSeg(el.setSize, settings.size);

    el.setFg.value = settings.fg;
    el.setBg.value = settings.bg;

    el.setAutoCopy.checked = !!settings.autoCopy;
    el.setAutoScan.checked = !!settings.autoScan;
    el.setScreenshot.checked = !!settings.screenshot;
    el.setDeepScan.checked = !!settings.deepScan;
    el.setOned.checked = !!settings.oned;
    el.setHighlight.value = String(settings.highlight);

    var ratio = contrastRatio(settings.fg, settings.bg);

    if (ratio < 4.5) {
      el.setContrast.hidden = false;
      el.setContrast.textContent =
        'Contrast is ' + ratio.toFixed(1) + ':1 — under 4.5:1, so some phones may not read this code.';
    } else {
      el.setContrast.hidden = true;
      el.setContrast.textContent = '';
    }
  }

  function bindSeg(node, key, onChange) {
    node.addEventListener('click', function (e) {
      var button = e.target && e.target.closest ? e.target.closest('button[data-value]') : null;
      if (!button) return;

      var patch = {};
      patch[key] = button.getAttribute('data-value');
      saveSettings(patch);
      renderSettings();
      if (onChange) onChange();
    });
  }

  function bindSettings() {
    bindSeg(el.setTheme, 'theme', applyTheme);
    bindSeg(el.setEcc, 'ecc', refreshCodes);
    bindSeg(el.setSize, 'size', refreshCodes);

    el.setFg.addEventListener('input', function () {
      saveSettings({ fg: el.setFg.value });
      renderSettings();
      refreshCodes();
    });

    el.setBg.addEventListener('input', function () {
      saveSettings({ bg: el.setBg.value });
      renderSettings();
      refreshCodes();
    });

    el.setSwap.addEventListener('click', function () {
      saveSettings({ fg: settings.bg, bg: settings.fg });
      renderSettings();
      refreshCodes();
    });

    el.setAutoCopy.addEventListener('change', function () {
      saveSettings({ autoCopy: el.setAutoCopy.checked });
    });

    el.setAutoScan.addEventListener('change', function () {
      saveSettings({ autoScan: el.setAutoScan.checked });
    });

    el.setScreenshot.addEventListener('change', function () {
      saveSettings({ screenshot: el.setScreenshot.checked });
    });

    el.setDeepScan.addEventListener('change', function () {
      saveSettings({ deepScan: el.setDeepScan.checked });
    });

    el.setOned.addEventListener('change', function () {
      saveSettings({ oned: el.setOned.checked });
    });

    el.setHighlight.addEventListener('change', function () {
      saveSettings({ highlight: parseInt(el.setHighlight.value, 10) });
    });

    el.setReset.addEventListener('click', function () {
      saveSettings(DEFAULTS);
      applyTheme();
      renderSettings();
      renderAccess();
      refreshCodes();
      toast('Settings reset.');
    });
  }

  /* ---------- clear on popup close ---------- */
  var popupPort = null;

  function connectPort() {
    try {
      popupPort = chrome.runtime.connect({ name: 'qr-popup' });
    } catch (e) {
      popupPort = null;
    }
  }

  function tellPort(tabId) {
    if (!popupPort || !tabId) return;
    try { popupPort.postMessage({ type: 'qr-scan-tab', tabId: tabId }); } catch (e) {}
  }

  function clearOnClose() {
    if (!state.page.tabId) return;
    try { chrome.tabs.sendMessage(state.page.tabId, { type: 'qr:clear' }); } catch (e) {}
  }

  /* ---------- boot ---------- */
  function autoCopyPage() {
    if (!settings.autoCopy || state.create.type !== 'page' || !state.page.text) return;
    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') return;

    canvasBlob(el.createCanvas).then(function (blob) {
      if (!blob) return null;
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    }).then(function () {
      toast('Code copied.');
    }).catch(function () {
      /* No user gesture, or no clipboard: stay quiet rather than nag. */
    });
  }

  function init() {
    buildChips();
    setType('text');
    bindTabs();
    bindPage();
    bindCreate();
    bindScan();
    bindSettings();
    connectPort();

    window.addEventListener('pagehide', clearOnClose);
    window.addEventListener('unload', clearOnClose);

    loadSettings().then(function () {
      applyTheme();
      renderSettings();
      renderAccess();

      if (initFromLocation()) return null;

      return loadActiveTab().then(function () {
        setType(state.page.text ? 'page' : 'text');
        go('create');

        if (settings.autoScan && state.page.tabId) {
          go('scan');
          startPageScan();
          return;
        }

        autoCopyPage();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
