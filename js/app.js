/* ==========================================================================
   QR / Offline — views, create flow, scan flow, history.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var el = {
    themeColor: $('themeColor'),
    announce: $('announce'),
    toast: $('toast'),

    /* scan */
    viewport: $('viewport'),
    video: $('video'),
    vpStatus: $('vpStatus'),
    startBtn: $('startBtn'),
    startLabel: $('startLabel'),
    scanActions: $('scanActions'),
    scanFile: $('scanFile'),
    scanCamera: $('scanCamera'),
    pasteBtn: $('pasteBtn'),
    liveActions: $('liveActions'),
    torchBtn: $('torchBtn'),
    flipBtn: $('flipBtn'),
    stopBtn: $('stopBtn'),
    scanNote: $('scanNote'),

    /* result */
    result: $('result'),
    resultLive: $('resultLive'),
    resultKind: $('resultKind'),
    resultTitle: $('resultTitle'),
    resultSub: $('resultSub'),
    resultWarn: $('resultWarn'),
    resultBody: $('resultBody'),
    resultActions: $('resultActions'),
    resultCopy: $('resultCopy'),
    resultAgain: $('resultAgain'),
    resultClose: $('resultClose'),
    scrim: $('scrim'),

    /* create */
    canvas: $('qrCanvas'),
    plate: $('plate'),
    emptyState: $('emptyState'),
    contrastWarn: $('contrastWarn'),
    encodeError: $('encodeError'),
    actions: $('actions'),
    dlPng: $('dlPng'),
    dlSvg: $('dlSvg'),
    copyBtn: $('copyBtn'),
    shareBtn: $('shareBtn'),
    verifyBtn: $('verifyBtn'),
    actionStatus: $('actionStatus'),
    typeChips: $('typeChips'),
    formArea: $('formArea'),
    adv: $('adv'),
    eccRow: $('eccRow'),
    eccHint: $('eccHint'),
    sizeRow: $('sizeRow'),
    sizeHint: $('sizeHint'),
    fgColor: $('fgColor'),
    bgColor: $('bgColor'),
    swapColors: $('swapColors'),
    logoInput: $('logoInput'),
    logoName: $('logoName'),
    logoClear: $('logoClear'),

    /* recent */
    recentFilter: $('recentFilter'),
    recentList: $('recentList'),

    /* settings */
    settingsBtn: $('settingsBtn'),
    settingsSheet: $('settingsSheet'),
    settingsClose: $('settingsClose'),
    themeSeg: $('themeSeg'),
    motionSeg: $('motionSeg'),
    engineSeg: $('engineSeg'),
    autoOpen: $('autoOpen'),
    autoCamera: $('autoCamera'),
    histCount: $('histCount'),
    clearHistBtn: $('clearHistBtn'),
    settingsScrim: $('settingsScrim')
  };

  /* ---------- icons ---------- */
  var ICONS = {
    link: '<path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.5 6.3"/><path d="M14 10.5a4 4 0 0 0-5.7 0L5.5 13.3a4 4 0 0 0 5.7 5.7l1.3-1.3"/>',
    wifi: '<path d="M3 9a14 14 0 0 1 18 0"/><path d="M6.5 12.5a9 9 0 0 1 11 0"/><path d="M10 16a4.5 4.5 0 0 1 4 0"/><circle cx="12" cy="19.4" r="1"/>',
    contact: '<circle cx="12" cy="8.5" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4 8l7.1 4.7a2 2 0 0 0 1.8 0L20 8"/>',
    phone: '<path d="M7 3.5h2.2l1.6 4-2 1.4a11 11 0 0 0 5.3 5.3l1.4-2 4 1.6V16a2.5 2.5 0 0 1-2.7 2.5A14.5 14.5 0 0 1 4.5 6.2 2.5 2.5 0 0 1 7 3.5z"/>',
    sms: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5V16h-.5A2.5 2.5 0 0 1 4 13.5z"/>',
    geo: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    text: '<path d="M5 7h14M5 12h10M5 17h6"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 17l4.5-4.5a2 2 0 0 1 2.8 0L20 20"/>',
    warn: '<path d="M12 4.5 21 20H3z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 4v10"/><path d="M8 10.5l4 4 4-4"/><path d="M5 19.5h14"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.5h-9a2 2 0 0 0-2 2v9"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2H10"/>',
    scan: '<path d="M4 9V6a2 2 0 0 1 2-2h3"/><path d="M15 4h3a2 2 0 0 1 2 2v3"/><path d="M20 15v3a2 2 0 0 1-2 2h-3"/><path d="M9 20H6a2 2 0 0 1-2-2v-3"/>',
    save: '<path d="M12 4v9"/><path d="M8.5 9.5 12 13l3.5-3.5"/><path d="M4.5 16v2.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V16"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
    share: '<circle cx="17.5" cy="5.5" r="2.6"/><circle cx="6.5" cy="12" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M9 10.8l6-3.6M9 13.2l6 3.6"/>',
    edit: '<path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M14 6l4 4"/>',
    app: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.2v2.1M12 18.7v2.1M20.8 12h-2.1M5.3 12H3.2M18.2 5.8l-1.5 1.5M7.3 16.7l-1.5 1.5M18.2 18.2l-1.5-1.5M7.3 7.3L5.8 5.8"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };

  function svg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  var KIND_ICON = {
    url: 'link', wifi: 'wifi', contact: 'contact', email: 'mail',
    phone: 'phone', sms: 'sms', geo: 'geo', app: 'app', text: 'text'
  };
  var KIND_NAME = {
    url: 'Link', wifi: 'Wi-Fi', contact: 'Contact', email: 'Email',
    phone: 'Phone', sms: 'Message', geo: 'Location', app: 'App link', text: 'Text'
  };

  /* ---------- toast / announce ---------- */
  var toastTimer = null;

  function hideToast() {
    el.toast.setAttribute('data-show', 'false');
  }

  function toast(message, isError, action) {
    el.toast.innerHTML = '';

    var text = document.createElement('span');
    text.textContent = message;
    el.toast.appendChild(text);

    if (action) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'toast-action';
      button.textContent = action.label;
      button.addEventListener('click', function () {
        hideToast();
        action.run();
      });
      el.toast.appendChild(button);
    }

    el.toast.classList.toggle('is-error', !!isError);
    el.toast.setAttribute('data-show', 'true');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 6000 : 3200);
  }

  function announce(message) {
    el.announce.textContent = '';
    setTimeout(function () { el.announce.textContent = message; }, 30);
  }

  /* ---------- theme + motion ---------- */
  function applySettings() {
    var s = Store.get();
    var resolved = Store.resolvedTheme();

    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-motion', s.motion === 'reduced' ? 'reduced' : 'system');
    if (el.themeColor) el.themeColor.setAttribute('content', resolved === 'dark' ? '#121110' : '#f6f3ec');

    Array.prototype.forEach.call(el.themeSeg.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-theme') === s.theme ? 'true' : 'false');
    });
    Array.prototype.forEach.call(el.motionSeg.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-motion') === s.motion ? 'true' : 'false');
    });
    if (el.engineSeg) {
      Array.prototype.forEach.call(el.engineSeg.querySelectorAll('button'), function (b) {
        b.setAttribute('aria-checked', b.getAttribute('data-engine') === s.engine ? 'true' : 'false');
      });
    }

    if (el.autoOpen) el.autoOpen.checked = !!s.autoOpen;
    if (el.autoCamera) el.autoCamera.checked = !!s.autoCamera;
  }

  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (darkQuery && darkQuery.addEventListener) {
    darkQuery.addEventListener('change', function () {
      if (Store.get().theme === 'system') applySettings();
    });
  }

  /* ---------- routing ---------- */
  var VIEWS = { scan: 'view-scan', create: 'view-create', recent: 'view-recent' };
  var currentView = 'scan';

  function go(view, focus) {
    if (!VIEWS[view]) view = 'scan';
    if (view === currentView && focus !== true) {
      if (view === 'recent') renderRecent();
      return;
    }
    currentView = view;

    Object.keys(VIEWS).forEach(function (key) {
      var panel = $(VIEWS[key]);
      var on = key === view;
      panel.hidden = !on;

      var tab = $('tab-' + key);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
    });

    if (view !== 'scan') stopCamera();

    if (view === 'create') renderCreate();
    if (view === 'recent') renderRecent();

    if (focus) $(VIEWS[view]).focus();
    window.scrollTo(0, 0);
  }

  function setupTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        go(tab.getAttribute('data-view'));
      });
      tab.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(tab);
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        e.preventDefault();
        next.focus();
        go(next.getAttribute('data-view'));
      });
    });

    document.querySelectorAll('[data-view]').forEach(function (node) {
      if (node.classList.contains('tab')) return;
      node.addEventListener('click', function (e) {
        if (node.tagName === 'A') e.preventDefault();
        go(node.getAttribute('data-view'));
      });
    });
  }

  /* ======================================================================
     SCAN
     ====================================================================== */
  var scanState = 'idle'; /* idle | starting | live | error */
  var currentResult = null;

  function setViewport(state, status) {
    el.viewport.setAttribute('data-state', state);
    el.vpStatus.textContent = status || '';
  }

  function startCamera(auto) {
    /* Also used directly as a click handler, where the first argument is an
       Event — only an explicit `true` means "start on your own". */
    auto = auto === true;
    if (scanState === 'starting' || scanState === 'live') return;

    scanState = 'starting';
    el.startBtn.disabled = true;
    el.startLabel.textContent = 'Starting camera\u2026';
    setViewport('idle', 'Starting camera\u2026');

    Scanner.start(el.video, { onResult: onScanHit })
      .then(function () {
        scanState = 'live';
        setViewport('live', 'Looking for a code\u2026');
        el.scanActions.hidden = true;
        el.liveActions.hidden = false;
        el.startBtn.disabled = false;
        el.startLabel.textContent = 'Start camera';

        var caps = Scanner.capabilities();
        el.torchBtn.hidden = !caps.torch;
        el.flipBtn.hidden = !caps.hasTrack;
        el.scanNote.textContent = 'Camera is on. Nothing is recorded, uploaded, or stored unless you keep it in Recent.';
      })
      .catch(function (err) {
        /* Auto start never nags: it either works or leaves the normal idle
           state in place, with one line saying why. */
        if (auto) {
          scanState = 'idle';
          setViewport('idle', '');
          el.startBtn.disabled = false;
          el.startLabel.textContent = 'Start camera';
          el.scanNote.textContent = (err && err.name === 'NotAllowedError')
            ? 'Camera access is blocked. Tap Start camera to allow it.'
            : 'The camera did not start by itself. Tap Start camera.';
          return;
        }

        scanState = 'error';
        setViewport('idle', '');
        el.startBtn.disabled = false;
        el.startLabel.textContent = 'Try camera again';
        el.scanNote.textContent = err && err.message
          ? err.message
          : 'The camera could not start. You can still upload a photo of a code.';
      });
  }

  function stopCamera() {
    Scanner.stop();
    scanState = 'idle';
    el.scanActions.hidden = false;
    el.liveActions.hidden = true;
    el.torchBtn.hidden = true;
    el.flipBtn.hidden = true;
    el.torchBtn.setAttribute('aria-pressed', 'false');
    el.startBtn.disabled = false;
    el.startLabel.textContent = 'Start camera';
    setViewport('idle', '');
    el.scanNote.textContent = 'The camera feed never leaves this device. Photos you upload are decoded in the page and never sent anywhere.';
  }

  function onScanHit(hit) {
    if (!hit || !hit.text) return;
    setViewport('found', 'Found it');
    if (navigator.vibrate) {
      try { navigator.vibrate(45); } catch (e) {}
    }
    showResult(hit.text);
    setTimeout(function () {
      if (scanState === 'live' && !currentResult) {
        setViewport('live', 'Looking for a code\u2026');
      }
    }, 900);
  }

  /* ---------- result panel ---------- */
  var ENGINES = {
    ddg: 'https://duckduckgo.com/?q=',
    google: 'https://www.google.com/search?q=',
    bing: 'https://www.bing.com/search?q='
  };

  function searchUrl(text) {
    var base = ENGINES[Store.get().engine] || ENGINES.ddg;
    return base + encodeURIComponent(String(text).slice(0, 1500));
  }

  /* ---------- auto open ---------- */
  var AUTO_OPEN_GAP = 30000;
  var lastAuto = { text: '', at: 0 };
  var autoTimer = null;

  /* Android's WebView reports the document as hidden the whole time the app is
     on screen, so inside the APK window focus is the signal that the user is
     still here. On the web it is tab visibility. */
  function pageActive() {
    if (window.__qrNativeApp) return document.hasFocus();
    return !document.hidden;
  }

  /* Only plain web links auto open. A custom scheme is an action another app
     performs — upi:// can move money, market:// can install — so it always
     waits for a deliberate tap. */
  function autoTarget(parsed) {
    if (!parsed || !parsed.href) return '';
    if (parsed.kind !== 'url') return '';
    return /^https?:\/\//i.test(parsed.href) ? parsed.href : '';
  }

  /* In the APK a small bridge takes over so http(s) opens in a Custom Tab and
     custom schemes go through ACTION_VIEW. On the web this is one navigation. */
  function openTarget(url) {
    if (window.Native && typeof window.Native.openExternal === 'function') {
      try { window.Native.openExternal(url); return; } catch (e) {}
    }
    try {
      window.location.assign(url);
    } catch (e) {
      try { window.location.href = url; } catch (e2) {}
    }
  }

  function maybeAutoOpen(parsed) {
    if (!Store.get().autoOpen) return;
    if (!pageActive()) return;

    var url = autoTarget(parsed);
    if (!url) return;

    /* Closing the sheet resumes the camera, which reads the same code again.
       Without this gap that would open the link on a loop. */
    var now = Date.now();
    if (lastAuto.text === parsed.text && now - lastAuto.at < AUTO_OPEN_GAP) return;
    lastAuto = { text: parsed.text, at: now };

    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (!pageActive()) return;
      openTarget(url);
    }, 250);
  }

  /* Actions are either a link (an anchor, so the OS hands it to the real
     browser and long-press offers "open in new tab") or something the app
     does itself (copy, save). */
  function buildActions(parsed) {
    var actions = [];
    var f = parsed.fields || {};

    if (parsed.kind === 'url' && parsed.href) {
      actions.push({ label: 'Open link', icon: 'external', primary: true, href: parsed.href, external: true });
      actions.push({ label: 'Copy link', icon: 'copy', run: function () { copyText(parsed.href, 'Link copied.'); } });
    } else if (parsed.kind === 'app' && parsed.href) {
      /* No target="_blank": the OS takes the navigation and the tab stays put.
         If no app claims the scheme, nothing happens — which is why the panel
         warns before you tap. */
      actions.push({ label: 'Open in app', icon: 'app', primary: true, href: parsed.href });
      actions.push({ label: 'Copy link', icon: 'copy', run: function () { copyText(parsed.href, 'Link copied.'); } });
    } else if (parsed.kind === 'wifi') {
      var canJoin = !!(window.Native && typeof window.Native.joinWifi === 'function');

      if (canJoin) {
        actions.push({
          label: 'Connect', icon: 'wifi', primary: true,
          run: function () { joinWifi(f); }
        });
      }

      if (f.pass) {
        actions.push({
          label: 'Copy password', icon: 'copy', primary: !canJoin,
          run: function () { copyText(f.pass, 'Password copied.'); }
        });
      } else {
        actions.push({
          label: 'Copy network name', icon: 'copy', primary: !canJoin,
          run: function () { copyText(f.ssid || '', 'Network name copied.'); }
        });
      }

      if (canJoin) {
        actions.push({
          label: 'Open Wi-Fi settings', icon: 'gear',
          run: function () { openWifiSettings(); }
        });
      }
    } else if (parsed.kind === 'contact') {
      actions.push({
        label: 'Save contact', icon: 'save', primary: true,
        run: function () { saveContact(parsed); }
      });
      if (f.phone) {
        actions.push({ label: 'Call ' + f.phone, icon: 'phone', href: 'tel:' + f.phone });
      }
    } else if (parsed.kind === 'email' && parsed.href) {
      actions.push({ label: 'Send email', icon: 'mail', primary: true, href: parsed.href });
    } else if (parsed.kind === 'phone' && parsed.href) {
      actions.push({ label: 'Call', icon: 'phone', primary: true, href: parsed.href });
    } else if (parsed.kind === 'sms' && parsed.href) {
      actions.push({ label: 'Send message', icon: 'sms', primary: true, href: parsed.href });
    } else if (parsed.kind === 'geo' && parsed.href) {
      actions.push({ label: 'Open in maps', icon: 'geo', primary: true, href: parsed.href, external: true });
    } else {
      var asLink = QR.looksLikeDomain(parsed.text);
      /* Not a domain we are sure about, but still host-shaped: a local IP, a
         router name, a dev server. Offered quietly, because it is a guess. */
      var guess = asLink ? '' : QR.looksLikeHost(parsed.text);

      if (asLink) {
        actions.push({ label: 'Open as link', icon: 'external', primary: true, href: asLink, external: true });
        actions.push({ label: 'Copy text', icon: 'copy', run: function () { copyText(parsed.text, 'Copied.'); } });
      } else {
        actions.push({ label: 'Copy text', icon: 'copy', primary: true, run: function () { copyText(parsed.text, 'Copied.'); } });
        if (guess) {
          actions.push({ label: 'Open in browser', icon: 'external', href: guess, external: true });
        }
      }

      actions.push({
        label: 'Search the web', icon: 'search',
        href: searchUrl(parsed.text), external: true
      });
    }

    /* The same on every kind: take the payload into Create, and hand it to the
       OS share sheet — as readable text, and as the original code image. */
    if (parsed.text) {
      actions.push({
        label: 'Edit in Create', icon: 'edit',
        run: function () { createFromResult(parsed); }
      });

      if (canShare()) {
        actions.push({
          label: 'Share', icon: 'share',
          run: function () { shareResult(parsed); }
        });
      }

      if (canShareImage()) {
        actions.push({
          label: 'Share QR image', icon: 'image',
          run: function () { shareResultImage(parsed); }
        });
      }
    }

    return actions;
  }

  /* Mobile browsers and desktop Chrome implement the Web Share API, but an
     Android WebView does not — so the APK would otherwise never offer Share.
     There the native chooser takes over (js/native.js, QrNative.shareText). */
  function canShare() {
    return !!navigator.share ||
      !!(window.Native && typeof window.Native.shareText === 'function');
  }

  /* Share what the panel shows. A raw WIFI:T:…;P:…;; string is unreadable in
     a chat, and a vCard is noise unless the receiving app parses it. */
  function shareTextFor(parsed) {
    var f = parsed.fields || {};

    if (parsed.kind === 'wifi') {
      return 'Wi-Fi: ' + (f.ssid || parsed.title) + '\n' +
        (f.pass ? 'Password: ' + f.pass : 'No password');
    }

    if (parsed.kind === 'contact') {
      return [f.name || parsed.title, f.phone, f.email, f.org]
        .filter(Boolean).join('\n');
    }

    return parsed.text || '';
  }

  function shareResult(parsed) {
    var text = shareTextFor(parsed);
    if (!text) return;

    var title = parsed.title || 'QR code';

    if (window.Native && typeof window.Native.shareText === 'function') {
      try {
        Promise.resolve(window.Native.shareText(text, title)).catch(function () {
          toast('Could not open the share sheet.', true);
        });
      } catch (e) {
        toast('Could not open the share sheet.', true);
      }
      return;
    }

    navigator.share({ title: title, text: text }).catch(function (err) {
      /* Dismissing the sheet is not a failure worth reporting. */
      if (err && err.name === 'AbortError') return;
      toast('Could not open the share sheet.', true);
    });
  }

  /* Sharing a picture needs its own check: a browser can have navigator.share
     and still refuse files. */
  function canShareImage() {
    if (window.Native && typeof window.Native.shareFile === 'function') return true;
    if (!navigator.share || !navigator.canShare || typeof File === 'undefined') return false;

    try {
      var probe = new File([new Blob(['x'])], 'p.png', { type: 'image/png' });
      return !!navigator.canShare({ files: [probe] });
    } catch (e) {
      return false;
    }
  }

  /* The picture carries the original payload, so whoever receives it can scan
     it and get the same link, Wi-Fi join or contact — not a description. */
  function shareResultImage(parsed) {
    if (!parsed.text) return;

    var canvas = document.createElement('canvas');
    var info = QR.draw(canvas, { text: parsed.text, size: 512 });
    if (!info.ok) {
      toast('This code is too long to draw again.', true);
      return;
    }

    canvas.toBlob(function (blob) {
      if (!blob) {
        toast('Could not draw the code.', true);
        return;
      }
      shareBlob(blob, 'qr-code.png', parsed.title || 'QR code');
    }, 'image/png');
  }

  function shareBlob(blob, name, title) {
    if (window.Native && typeof window.Native.shareFile === 'function') {
      blobToBase64(blob).then(function (base64) {
        return window.Native.shareFile(base64, name, blob.type || 'image/png');
      }).catch(function () {
        toast('Could not open the share sheet.', true);
      });
      return;
    }

    var file = null;
    try { file = new File([blob], name, { type: blob.type || 'image/png' }); } catch (e) {}

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: title }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        toast('Could not open the share sheet.', true);
      });
      return;
    }

    downloadBlob(blob, name).then(function (ok) {
      toast(ok ? 'Saved the code image.' : 'Could not save the image.', !ok);
    });
  }

  /* ---------- turning a scan back into a Create draft ---------- */

  /* The Wi-Fi form only offers three security values; a scan can carry any
     string (WPA2, WPA2-EAP, …), so map it onto the closest one. */
  function wifiSec(raw) {
    var v = String(raw || '').trim();
    if (/^nopass$/i.test(v)) return 'nopass';
    if (/^wep$/i.test(v)) return 'WEP';
    return 'WPA';
  }

  function queryParam(query, name) {
    var out = '';
    query.split('&').forEach(function (pair) {
      var i = pair.indexOf('=');
      if (i < 0) return;
      if (pair.slice(0, i).toLowerCase() !== name) return;
      try {
        out = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
      } catch (e) {
        out = pair.slice(i + 1);
      }
    });
    return out;
  }

  function emailFields(parsed) {
    var rest = String(parsed.href || parsed.text || '').replace(/^mailto:/i, '');
    var q = rest.indexOf('?');
    var to = q < 0 ? rest : rest.slice(0, q);
    var query = q < 0 ? '' : rest.slice(q + 1);

    try { to = decodeURIComponent(to); } catch (e) {}

    return {
      to: to,
      sub: queryParam(query, 'subject'),
      body: queryParam(query, 'body')
    };
  }

  function smsFields(parsed) {
    var raw = String(parsed.href || parsed.text || '');

    if (/^SMSTO:/i.test(raw)) {
      var rest = raw.replace(/^SMSTO:/i, '');
      var i = rest.indexOf(':');
      return i < 0
        ? { tel: rest, msg: '' }
        : { tel: rest.slice(0, i), msg: rest.slice(i + 1) };
    }

    var tail = raw.replace(/^sms:/i, '');
    var q = tail.indexOf('?');
    return {
      tel: q < 0 ? tail : tail.slice(0, q),
      msg: q < 0 ? '' : queryParam(tail.slice(q + 1), 'body')
    };
  }

  function draftFromParsed(parsed) {
    var f = parsed.fields || {};

    switch (parsed.kind) {
      case 'wifi':
        return {
          type: 'wifi',
          fields: {
            ssid: f.ssid || '',
            pass: f.pass || '',
            sec: wifiSec(f.sec),
            hidden: !!f.hidden
          }
        };
      case 'contact':
        return {
          type: 'contact',
          fields: {
            name: f.name || '', phone: f.phone || '',
            email: f.email || '', org: f.org || ''
          }
        };
      case 'email':
        return { type: 'email', fields: emailFields(parsed) };
      case 'phone':
        return { type: 'phone', fields: { tel: parsed.title || '' } };
      case 'sms':
        return { type: 'sms', fields: smsFields(parsed) };
      case 'geo':
        return {
          type: 'geo',
          fields: { lat: f.lat || '', lng: f.lng || '', label: f.label || '' }
        };
      default:
        return { type: 'text', fields: { text: parsed.text || '' } };
    }
  }

  function selectType(type) {
    create.type = type;
    Array.prototype.forEach.call(el.typeChips.children, function (c) {
      c.setAttribute('aria-selected', c.getAttribute('data-type') === type ? 'true' : 'false');
    });
    renderForm(false);
  }

  function createFromResult(parsed) {
    var draft = draftFromParsed(parsed);

    /* Keep whatever was half-typed in the current tab, like a chip switch. */
    drafts[create.type] = readFields();

    closePanel();
    selectType(draft.type);
    writeFields(draft.fields);

    /* writeFields deliberately blanks the Wi-Fi password (it is kept out of
       history); here the password is the whole point of the code. */
    if (draft.type === 'wifi') setVal('f_pass', draft.fields.pass || '');

    renderCreate();
    go('create', true);
    setStatus('Loaded from your scan \u2014 change anything, then download.');
  }

  function renderActions(parsed) {
    el.resultActions.innerHTML = '';

    buildActions(parsed).forEach(function (action) {
      var node;

      if (action.href) {
        node = document.createElement('a');
        node.href = action.href;
        if (action.external) {
          node.target = '_blank';
          node.rel = 'noopener noreferrer';
        }
      } else {
        node = document.createElement('button');
        node.type = 'button';
        node.addEventListener('click', action.run);
      }

      node.className = action.primary ? 'btn btn-primary' : 'btn btn-quiet';
      node.innerHTML = svg(action.icon) + '<span></span>';
      node.querySelector('span').textContent = action.label;
      el.resultActions.appendChild(node);
    });
  }

  function showResult(text, save) {
    var parsed = QR.parse(text);
    currentResult = parsed;

    el.resultKind.innerHTML = svg(KIND_ICON[parsed.kind] || 'text') +
      '<span></span>';
    el.resultKind.querySelector('span').textContent = KIND_NAME[parsed.kind] || 'Code';

    el.resultTitle.textContent = parsed.title;
    el.resultSub.textContent = parsed.subtitle || '';
    el.resultSub.hidden = !parsed.subtitle;
    el.resultBody.textContent = parsed.body;

    el.resultWarn.hidden = parsed.kind !== 'app';
    el.resultWarn.textContent = parsed.kind === 'app'
      ? 'This hands the code to another app. Only open codes you trust. If nothing opens, no installed app handles this link.'
      : '';

    el.resultActions.innerHTML = '';
    renderActions(parsed);
    el.resultCopy.textContent = parsed.kind === 'wifi' ? 'Copy raw code' : 'Copy text';

    openPanel();
    announce(KIND_NAME[parsed.kind] + ': ' + parsed.title);

    if (save !== false) {
      Store.history.add({
        kind: 'scan',
        type: parsed.kind,
        label: QR.label(parsed),
        text: parsed.kind === 'wifi' ? '' : parsed.text,
        fields: parsed.fields || {}
      });
      maybeAutoOpen(parsed);
    }
  }
  /* ---------- scroll lock, shared by the result sheet and settings ---------- */
  var scrollLocks = 0;

  function lockScroll(on) {
    scrollLocks += on ? 1 : -1;
    if (scrollLocks < 0) scrollLocks = 0;
    document.documentElement.classList.toggle('is-locked', scrollLocks > 0);
  }

  function sheetMode() {
    return window.matchMedia('(max-width: 859px)').matches;
  }

  var lastPanelFocus = null;
  var panelLocked = false;

  function openPanel() {
    lastPanelFocus = document.activeElement;

    el.result.setAttribute('data-open', 'true');

    /* Below 860px this is a modal sheet; above it, a panel beside the camera. */
    if (sheetMode()) {
      el.result.setAttribute('role', 'dialog');
      el.result.setAttribute('aria-modal', 'true');
      if (!panelLocked) { lockScroll(true); panelLocked = true; }
    } else {
      el.result.setAttribute('role', 'region');
      el.result.removeAttribute('aria-modal');
    }

    el.scrim.hidden = false;
    requestAnimationFrame(function () {
      el.scrim.setAttribute('data-show', 'true');
    });

    if (Scanner.active()) Scanner.pause();

    try {
      el.resultTitle.focus({ preventScroll: true });
    } catch (e) {
      el.resultTitle.focus();
    }
  }

  function closePanel() {
    /* Closing the sheet cancels a pending auto open: the tap means "not now". */
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }

    el.result.setAttribute('data-open', 'false');
    el.result.removeAttribute('aria-modal');
    el.result.setAttribute('role', 'region');
    el.scrim.setAttribute('data-show', 'false');

    if (panelLocked) { lockScroll(false); panelLocked = false; }

    setTimeout(function () {
      if (el.result.getAttribute('data-open') === 'false') el.scrim.hidden = true;
    }, 220);

    currentResult = null;

    if (lastPanelFocus && document.contains(lastPanelFocus) && lastPanelFocus.focus) {
      try { lastPanelFocus.focus({ preventScroll: true }); } catch (e) {}
    }

    if (scanState === 'live') {
      Scanner.resume();
      setViewport('live', 'Looking for a code\u2026');
    }
  }

  /* Keep Tab inside the sheet while it is modal. */
  function panelFocusables() {
    var nodes = el.result.querySelectorAll(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    /* Hidden controls (the close button is hidden on desktop) cannot take
       focus, and a trap built around one would leak. */
    return Array.prototype.filter.call(nodes, function (node) {
      return node.getClientRects().length > 0;
    });
  }

  function trapPanelFocus(e) {
    if (e.key !== 'Tab' || el.result.getAttribute('aria-modal') !== 'true') return;
    if (el.result.getAttribute('data-open') !== 'true') return;

    var focusable = panelFocusables();
    if (!focusable.length) {
      e.preventDefault();
      return;
    }

    var first = focusable[0];
    var last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function copyText(text, okMessage) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        toast(okMessage || 'Copied.');
      }).catch(function () {
        legacyCopy(text, okMessage);
      });
    } else {
      legacyCopy(text, okMessage);
    }
  }

  function legacyCopy(text, okMessage) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    toast(ok ? (okMessage || 'Copied.') : 'Could not copy on this browser.', !ok);
  }

  function saveContact(parsed) {
    var vcf = /^BEGIN:VCARD/i.test(parsed.text)
      ? parsed.text
      : QR.build('contact', parsed.fields || {});
    if (!vcf) return;

    var name = ((parsed.fields && parsed.fields.name) || 'contact')
      .replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'contact';
    var filename = name + '.vcf';
    var blob = new Blob([vcf], { type: 'text/vcard' });

    /* In the APK a .vcf left in Downloads is never offered to the user — that
       is the dead end this replaces. Hand the file straight to the contact
       importer, and only fall back to Downloads if Android cannot. */
    if (window.Native && typeof window.Native.viewFile === 'function') {
      toast('Opening the contact import\u2026');
      blobToBase64(blob).then(function (base64) {
        return window.Native.viewFile(base64, filename, 'text/x-vcard');
      }).catch(function () {
        return downloadBlob(blob, filename).then(function (ok) {
          toast(ok ? 'Contact file saved to Downloads.' : 'Could not save the contact file.', !ok);
        });
      });
      return;
    }

    downloadBlob(blob, filename).then(function (ok) {
      toast(ok ? 'Contact file saved.' : 'Could not save the contact file.', !ok);
    });
  }

  /* Wi-Fi: Android's own add-network screen saves the network properly and
     needs no runtime permission. Whatever it cannot express — WEP, a
     passphrase outside 8-63 characters, Android 9 or older — falls back to
     copying the password and opening the Wi-Fi list, which always works. */
  function joinWifi(f) {
    if (!window.Native || typeof window.Native.joinWifi !== 'function') return;

    Promise.resolve(window.Native.joinWifi(f.ssid, f.pass, f.sec, f.hidden))
      .then(function () {
        toast('Approve the network on the next screen.');
      })
      .catch(function (error) {
        if (error && error.code === 'invalid') {
          toast('That network code is missing a name.', true);
          return;
        }

        if (f.pass) {
          copyText(f.pass, 'Password copied \u2014 pick your network in Wi-Fi settings.');
        } else {
          toast('Pick your network in Wi-Fi settings.');
        }
        openWifiSettings();
      });
  }

  function openWifiSettings() {
    if (!window.Native || typeof window.Native.openWifiSettings !== 'function') return;
    try {
      Promise.resolve(window.Native.openWifiSettings()).catch(function () {
        toast('Could not open Wi-Fi settings.', true);
      });
    } catch (error) {
      toast('Could not open Wi-Fi settings.', true);
    }
  }

  /* ---------- image input ---------- */
  function handleImageFile(file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0) {
      toast('That is not an image file.', true);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast('That image is too large (max 20MB).', true);
      return;
    }

    var restore = scanState === 'live' ? 'live' : 'idle';
    setViewport(restore, 'Reading image\u2026');

    Scanner.decodeImage(file)
      .then(function (hit) {
        if (!hit) {
          toast('No code found in that image.', true);
          setViewport(restore, restore === 'live' ? 'Looking for a code\u2026' : '');
          return;
        }
        onScanHit(hit);
      })
      .catch(function () {
        toast('That image could not be read. Try a sharper photo.', true);
        setViewport(restore, restore === 'live' ? 'Looking for a code\u2026' : '');
      });
  }

  function setupImageInput() {
    function readInput(input) {
      var file = input.files && input.files[0];
      if (file) handleImageFile(file);
      input.value = '';
    }

    el.scanFile.addEventListener('change', function () { readInput(el.scanFile); });
    if (el.scanCamera) {
      el.scanCamera.addEventListener('change', function () { readInput(el.scanCamera); });
    }

    /* Two ways in. Inside the APK the WebView has no prompt to grant
       navigator.clipboard, so the only path that can work is the native read.
       On the web, the Clipboard API works and the document paste listener
       below catches Ctrl+V. */
    var nativeClipboard = !!(window.Native && typeof window.Native.readClipboard === 'function');
    var webClipboard = !!(navigator.clipboard && navigator.clipboard.read && window.isSecureContext);

    if (nativeClipboard || webClipboard) el.pasteBtn.hidden = false;

    el.pasteBtn.addEventListener('click', function () {
      if (nativeClipboard) {
        window.Native.readClipboard().then(function (clip) {
          if (!clip || clip.kind === 'empty') {
            toast('The clipboard is empty.', true);
            return;
          }

          if (clip.kind === 'image' && clip.base64) {
            handleImageFile(base64ToBlob(clip.base64, clip.mime));
            return;
          }

          if (clip.kind === 'text' && looksLikePayload(clip.text)) {
            showResult(String(clip.text).trim(), false);
            return;
          }

          toast('Copied text only works here if it is a link, Wi-Fi, contact, email, phone, message or place.', true);
        }).catch(function () {
          toast('Could not read the clipboard.', true);
        });
        return;
      }

      if (!webClipboard) {
        toast('This browser blocked the clipboard. Press Ctrl+V, or long-press and choose Paste.', true);
        return;
      }

      navigator.clipboard.read().then(function (items) {
        for (var i = 0; i < items.length; i++) {
          var types = items[i].types || [];
          for (var j = 0; j < types.length; j++) {
            if (types[j].indexOf('image/') === 0) {
              var item = items[i];
              var type = types[j];
              item.getType(type).then(function (blob) { handleImageFile(blob); });
              return;
            }
          }
        }
        toast('No image on the clipboard. Copy a screenshot or a saved picture.', true);
      }).catch(function () {
        toast('This browser blocked the clipboard. Press Ctrl+V, or long-press and choose Paste.', true);
      });
    });

    document.addEventListener('paste', function (e) {
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          var file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            go('scan');
            handleImageFile(file);
            return;
          }
        }
      }
    });

    /* drop an image anywhere on the scan view */
    ['dragenter', 'dragover'].forEach(function (type) {
      el.viewport.addEventListener(type, function (e) {
        e.preventDefault();
        e.stopPropagation();
        el.viewport.style.outline = '2px dashed var(--accent)';
        el.viewport.style.outlineOffset = '-6px';
      });
    });
    ['dragleave', 'dragend'].forEach(function (type) {
      el.viewport.addEventListener(type, function () {
        el.viewport.style.outline = '';
      });
    });
    el.viewport.addEventListener('drop', function (e) {
      e.preventDefault();
      e.stopPropagation();
      el.viewport.style.outline = '';
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleImageFile(file);
    });
  }

  function setupScanControls() {
    el.startBtn.addEventListener('click', startCamera);
    el.stopBtn.addEventListener('click', stopCamera);

    el.flipBtn.addEventListener('click', function () {
      el.flipBtn.disabled = true;
      Scanner.toggleFacing().then(function () {
        el.flipBtn.disabled = false;
        var caps = Scanner.capabilities();
        el.torchBtn.hidden = !caps.torch;
      }).catch(function (err) {
        el.flipBtn.disabled = false;
        toast(err && err.message ? err.message : 'Could not switch camera.', true);
      });
    });

    el.torchBtn.addEventListener('click', function () {
      var next = el.torchBtn.getAttribute('aria-pressed') !== 'true';
      Scanner.setTorch(next).then(function (ok) {
        if (!ok) {
          toast('This camera cannot control the flashlight.', true);
          return;
        }
        el.torchBtn.setAttribute('aria-pressed', ok && next ? 'true' : 'false');
        el.torchBtn.setAttribute('aria-label', next ? 'Turn flashlight off' : 'Turn flashlight on');
      });
    });

    el.resultClose.addEventListener('click', closePanel);
    el.resultAgain.addEventListener('click', closePanel);
    el.scrim.addEventListener('click', closePanel);
    el.result.addEventListener('keydown', trapPanelFocus);

    el.resultCopy.addEventListener('click', function () {
      if (!currentResult) return;
      copyText(currentResult.text, 'Copied.');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el.result.getAttribute('data-open') === 'true') {
        closePanel();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && scanState === 'live') {
        stopCamera();
        toast('Camera paused while the tab was away.');
      }
    });

    /* The APK's WebView never flips visibilityState, so window focus is the
       cue that the user left the app. */
    window.addEventListener('blur', function () {
      if (window.__qrNativeApp && scanState === 'live') {
        stopCamera();
        toast('Camera paused while the app was away.');
      }
    });
  }

  /* ======================================================================
     CREATE
     ====================================================================== */
  var TYPES = [
    { id: 'text', name: 'Text / Link', icon: 'text' },
    { id: 'wifi', name: 'Wi-Fi', icon: 'wifi' },
    { id: 'contact', name: 'Contact', icon: 'contact' },
    { id: 'email', name: 'Email', icon: 'mail' },
    { id: 'phone', name: 'Phone', icon: 'phone' },
    { id: 'sms', name: 'Message', icon: 'sms' },
    { id: 'geo', name: 'Location', icon: 'geo' }
  ];

  var create = {
    type: 'text',
    ecc: 'M',
    size: 512,
    fg: '#17150f',
    bg: '#ffffff',
    logo: null,
    logoUrl: null,
    logoName: ''
  };

  var drafts = {};
  var lastText = '';
  var lastFields = null;
  var renderTimer = null;
  var verifyBusy = false;
  var verifiedSig = '';

  var ECC_HINTS = {
    L: 'Smallest code. Fine when it only ever appears on a screen.',
    M: 'Good default for anything printed normally.',
    Q: 'For stickers and things that get handled a lot.',
    H: 'Highest tolerance. Required when you add a logo.'
  };
  var SIZE_HINTS = {
    256: '256px — chat, screens, small stickers.',
    512: '512px — sharp on screen, fine for most printing.',
    1024: '1024px — posters and large formats.'
  };

  var FORMS = {
    text: function () {
      return '<div class="form-grid"><div class="field">' +
        '<label for="f_text">Text or link</label>' +
        '<textarea id="f_text" rows="4" placeholder="https://example.com or any text" inputmode="url" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea>' +
        '</div></div>';
    },
    wifi: function () {
      return '<div class="form-grid">' +
        '<div class="field"><label for="f_ssid">Network name</label>' +
        '<input type="text" id="f_ssid" placeholder="Home-WiFi" autocomplete="off" autocapitalize="none" spellcheck="false"></div>' +
        '<div class="field"><label for="f_pass">Password</label>' +
        '<input type="password" id="f_pass" placeholder="Leave blank if the network is open" autocomplete="off"></div>' +
        '<div class="field-row">' +
        '<div class="field"><label for="f_sec">Security</label>' +
        '<select id="f_sec"><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">None (open)</option></select></div>' +
        '<div class="field"><span class="field-label" aria-hidden="true">&nbsp;</span>' +
        '<label class="check"><input type="checkbox" id="f_hidden"> Hidden network</label></div>' +
        '</div></div>';
    },
    contact: function () {
      return '<div class="form-grid">' +
        '<div class="field"><label for="f_name">Full name</label>' +
        '<input type="text" id="f_name" placeholder="Alex Rivera" autocomplete="name"></div>' +
        '<div class="field-row">' +
        '<div class="field"><label for="f_phone">Phone</label>' +
        '<input type="tel" id="f_phone" placeholder="+1 555 0100" autocomplete="tel"></div>' +
        '<div class="field"><label for="f_email">Email</label>' +
        '<input type="email" id="f_email" placeholder="alex@example.com" autocomplete="email"></div>' +
        '</div>' +
        '<div class="field"><label for="f_org">Organization</label>' +
        '<input type="text" id="f_org" placeholder="Optional" autocomplete="organization"></div>' +
        '</div>';
    },
    email: function () {
      return '<div class="form-grid">' +
        '<div class="field"><label for="f_eto">To</label>' +
        '<input type="email" id="f_eto" placeholder="someone@example.com" autocomplete="email"></div>' +
        '<div class="field"><label for="f_esub">Subject</label>' +
        '<input type="text" id="f_esub" placeholder="Optional"></div>' +
        '<div class="field"><label for="f_ebody">Message</label>' +
        '<textarea id="f_ebody" rows="3" placeholder="Optional"></textarea></div>' +
        '</div>';
    },
    phone: function () {
      return '<div class="form-grid"><div class="field">' +
        '<label for="f_tel">Phone number</label>' +
        '<input type="tel" id="f_tel" placeholder="+1 555 0182" autocomplete="tel"></div></div>';
    },
    sms: function () {
      return '<div class="form-grid">' +
        '<div class="field"><label for="f_stel">Phone number</label>' +
        '<input type="tel" id="f_stel" placeholder="+1 555 0182" autocomplete="tel"></div>' +
        '<div class="field"><label for="f_smsg">Message</label>' +
        '<textarea id="f_smsg" rows="3" placeholder="Optional — leave blank to just open the chat"></textarea></div>' +
        '</div>';
    },
    geo: function () {
      return '<div class="form-grid">' +
        '<div class="field-row">' +
        '<div class="field"><label for="f_lat">Latitude</label>' +
        '<input type="text" id="f_lat" placeholder="51.5074" inputmode="decimal"></div>' +
        '<div class="field"><label for="f_lng">Longitude</label>' +
        '<input type="text" id="f_lng" placeholder="-0.1278" inputmode="decimal"></div>' +
        '</div>' +
        '<div class="field"><label for="f_place">Place name</label>' +
        '<input type="text" id="f_place" placeholder="Optional label"></div>' +
        '</div>';
    }
  };

  function val(id) {
    var n = $(id);
    return n ? n.value : '';
  }
  function setVal(id, v) {
    var n = $(id);
    if (n) n.value = v == null ? '' : v;
  }
  function isChecked(id) {
    var n = $(id);
    return !!(n && n.checked);
  }

  function readFields() {
    switch (create.type) {
      case 'text':
        return { text: val('f_text') };
      case 'wifi':
        return { ssid: val('f_ssid'), pass: val('f_pass'), sec: val('f_sec'), hidden: isChecked('f_hidden') };
      case 'contact':
        return { name: val('f_name'), phone: val('f_phone'), email: val('f_email'), org: val('f_org') };
      case 'email':
        return { to: val('f_eto'), sub: val('f_esub'), body: val('f_ebody') };
      case 'phone':
        return { tel: val('f_tel') };
      case 'sms':
        return { tel: val('f_stel'), msg: val('f_smsg') };
      case 'geo':
        return { lat: val('f_lat'), lng: val('f_lng'), label: val('f_place') };
    }
    return {};
  }

  function writeFields(f) {
    f = f || {};
    switch (create.type) {
      case 'text': setVal('f_text', f.text); break;
      case 'wifi':
        setVal('f_ssid', f.ssid);
        setVal('f_pass', '');
        setVal('f_sec', f.sec || 'WPA');
        if ($('f_hidden')) $('f_hidden').checked = !!f.hidden;
        break;
      case 'contact':
        setVal('f_name', f.name); setVal('f_phone', f.phone);
        setVal('f_email', f.email); setVal('f_org', f.org);
        break;
      case 'email':
        setVal('f_eto', f.to); setVal('f_esub', f.sub); setVal('f_ebody', f.body);
        break;
      case 'phone': setVal('f_tel', f.tel); break;
      case 'sms': setVal('f_stel', f.tel); setVal('f_smsg', f.msg); break;
      case 'geo': setVal('f_lat', f.lat); setVal('f_lng', f.lng); setVal('f_place', f.label); break;
    }
  }

  function renderTypeChips() {
    el.typeChips.innerHTML = '';
    TYPES.forEach(function (type) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('role', 'tab');
      b.setAttribute('data-type', type.id);
      b.setAttribute('aria-selected', type.id === create.type ? 'true' : 'false');
      b.innerHTML = svg(type.icon) + '<span></span>';
      b.querySelector('span').textContent = type.name;
      b.addEventListener('click', function () {
        if (create.type === type.id) return;
        drafts[create.type] = readFields();
        create.type = type.id;
        Array.prototype.forEach.call(el.typeChips.children, function (c) {
          c.setAttribute('aria-selected', c.getAttribute('data-type') === type.id ? 'true' : 'false');
        });
        renderForm(false);
        writeFields(drafts[type.id] || {});
        renderCreate();
      });
      el.typeChips.appendChild(b);
    });
  }

  function renderForm(focusFirst) {
    el.formArea.innerHTML = FORMS[create.type]();
    el.formArea.querySelectorAll('input, textarea, select').forEach(function (node) {
      node.addEventListener('input', scheduleRender);
      node.addEventListener('change', scheduleRender);
    });
    if (focusFirst) {
      var first = el.formArea.querySelector('input, textarea');
      if (first) first.focus();
    }
  }

  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(renderCreate, 160);
  }

  function setStatus(message, isError) {
    el.actionStatus.textContent = message || '';
    el.actionStatus.classList.toggle('is-error', !!isError);
  }

  function renderCreate() {
    var fields = readFields();
    var text = QR.build(create.type, fields);

    lastFields = fields;
    lastText = text;

    /* Any change to the payload or the design invalidates an earlier check. */
    if (verifiedSig && verifiedSig !== createSig()) {
      verifiedSig = '';
      if (el.actionStatus.textContent.indexOf('Verified') === 0) setStatus('');
    }

    el.encodeError.hidden = true;
    el.contrastWarn.hidden = true;

    if (!text) {
      el.canvas.style.display = 'none';
      el.emptyState.style.display = '';
      el.actions.hidden = true;
      return;
    }

    var info = QR.draw(el.canvas, {
      text: text,
      ecc: create.ecc,
      size: create.size,
      fg: create.fg,
      bg: create.bg,
      logo: create.logo
    });

    if (!info.ok) {
      el.canvas.style.display = 'none';
      el.emptyState.style.display = 'none';
      el.actions.hidden = true;
      el.encodeError.hidden = false;
      return;
    }

    el.canvas.style.display = 'block';
    el.emptyState.style.display = 'none';
    el.actions.hidden = false;

    var warning = '';
    if (QR.contrast(create.fg, create.bg) < 3) {
      warning = 'Low contrast — this may not scan. Use a darker code colour or a lighter background.';
    } else if (QR.isInverted(create.fg, create.bg)) {
      warning = 'Inverted colours — a light code on a dark background often fails to scan, even with good contrast.';
    } else if (create.type === 'wifi' && fields.sec !== 'nopass' && !String(fields.pass || '').length) {
      warning = 'No password, but security is not set to "None" — this code will not be able to join the network.';
    } else if (info.atMaxSize) {
      warning = 'This is as dense as QR codes get. Shorten the content a little for a safety margin.';
    }

    if (warning) {
      el.contrastWarn.innerHTML = svg('warn') + '<span></span>';
      el.contrastWarn.querySelector('span').textContent = warning;
      el.contrastWarn.hidden = false;
    }
  }

  /* What a verification actually vouches for: content plus the design that
     was on screen when it ran. */
  function createSig() {
    return [lastText, create.ecc, create.size, create.fg, create.bg, create.logoName].join('|');
  }

  function verifyCreate() {
    if (!lastText || verifyBusy) return;

    if (!window.Scanner || typeof Scanner.decodeCanvas !== 'function') {
      setStatus('This browser cannot read a code back by itself.', true);
      return;
    }

    verifyBusy = true;
    el.verifyBtn.disabled = true;
    setStatus('Checking this code\u2026');

    var expected = lastText;
    var sig = createSig();

    function finish() {
      verifyBusy = false;
      el.verifyBtn.disabled = false;
    }

    function report(hit) {
      finish();

      /* The form changed while the decoder was busy, so the verdict is stale. */
      if (lastText !== expected) {
        setStatus('');
        return;
      }

      if (!hit || !hit.text) {
        verifiedSig = '';
        setStatus('Could not read it back. Raise the damage resistance, add contrast, or shrink the logo.', true);
      } else if (hit.text === expected) {
        verifiedSig = sig;
        setStatus('Verified \u2014 this exact code decodes cleanly.');
      } else {
        verifiedSig = '';
        setStatus('The code reads back different content. Try a larger size or a simpler design.', true);
      }
    }

    Scanner.decodeCanvas(el.canvas).then(report, function () {
      finish();
      setStatus('Could not check this code in this browser.', true);
    });
  }

  function setupCreateControls() {
    el.eccRow.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ecc]');
      if (!b) return;
      create.ecc = b.getAttribute('data-ecc');
      Array.prototype.forEach.call(el.eccRow.children, function (node) {
        node.setAttribute('aria-pressed', node === b ? 'true' : 'false');
      });
      el.eccHint.textContent = ECC_HINTS[create.ecc];
      renderCreate();
    });

    el.sizeRow.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-size]');
      if (!b) return;
      create.size = parseInt(b.getAttribute('data-size'), 10);
      Array.prototype.forEach.call(el.sizeRow.children, function (node) {
        node.setAttribute('aria-pressed', node === b ? 'true' : 'false');
      });
      el.sizeHint.textContent = SIZE_HINTS[create.size];
      renderCreate();
    });

    el.fgColor.addEventListener('input', function () {
      create.fg = el.fgColor.value;
      renderCreate();
    });
    el.bgColor.addEventListener('input', function () {
      create.bg = el.bgColor.value;
      renderCreate();
    });

    el.swapColors.addEventListener('click', function () {
      var tmp = el.fgColor.value;
      el.fgColor.value = el.bgColor.value;
      el.bgColor.value = tmp;
      create.fg = el.fgColor.value;
      create.bg = el.bgColor.value;
      renderCreate();
    });

    el.logoInput.addEventListener('change', function () {
      var file = el.logoInput.files && el.logoInput.files[0];
      if (file) loadLogo(file);
      el.logoInput.value = '';
    });

    el.logoClear.addEventListener('click', function () {
      create.logo = null;
      create.logoUrl = null;
      create.logoName = '';
      el.logoName.textContent = '';
      el.logoClear.hidden = true;
      renderCreate();
    });

    el.dlPng.addEventListener('click', function () {
      if (!lastText) return;
      canvasBlob().then(function (blob) {
        if (!blob) return;
        return downloadBlob(blob, 'qr-code.png');
      }).then(function (ok) {
        if (ok === false) {
          setStatus('Could not save the PNG to Downloads.', true);
          return;
        }
        setStatus('Saved to your downloads.');
        rememberCreated();
      });
    });

    el.dlSvg.addEventListener('click', function () {
      if (!lastText) return;
      var markup = QR.toSvg({
        text: lastText,
        ecc: create.ecc,
        size: create.size,
        fg: create.fg,
        bg: create.bg,
        logoUrl: create.logoUrl
      });
      if (!markup) return;
      downloadBlob(new Blob([markup], { type: 'image/svg+xml' }), 'qr-code.svg').then(function (ok) {
        if (ok === false) {
          setStatus('Could not save the SVG to Downloads.', true);
          return;
        }
        setStatus('Saved to your downloads.');
        rememberCreated();
      });
    });

    el.copyBtn.addEventListener('click', function () {
      if (!lastText) return;
      if (!window.isSecureContext) {
        setStatus('Copying needs https (or localhost) — use Download instead.', true);
        return;
      }
      if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
        setStatus('This browser cannot copy images — use Download instead.', true);
        return;
      }
      try {
        var item = new ClipboardItem({ 'image/png': canvasBlob() });
        navigator.clipboard.write([item]).then(function () {
          setStatus('Copied — paste it anywhere.');
          rememberCreated();
        }).catch(function () {
          setStatus('Could not copy — use Download instead.', true);
        });
      } catch (e) {
        setStatus('Could not copy — use Download instead.', true);
      }
    });

    el.shareBtn.addEventListener('click', function () {
      if (!lastText) return;
      canvasBlob().then(function (blob) {
        if (!blob) return;

        if (window.Native && typeof window.Native.shareFile === 'function') {
          blobToBase64(blob).then(function (base64) {
            return window.Native.shareFile(base64, 'qr-code.png', 'image/png');
          }).then(function () {
            rememberCreated();
          }).catch(function () {
            setStatus('Could not open the share sheet.', true);
          });
          return;
        }

        var file = null;
        try { file = new File([blob], 'qr-code.png', { type: 'image/png' }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'QR code' }).then(function () {
            rememberCreated();
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
          });
        } else {
          downloadBlob(blob, 'qr-code.png').then(function (ok) {
            setStatus(ok
              ? 'This browser cannot share images \u2014 downloaded it instead.'
              : 'Could not save the image.', !ok);
            if (ok) rememberCreated();
          });
        }
      });
    });

    el.verifyBtn.addEventListener('click', verifyCreate);

    /* The markup ships the button hidden; reveal it wherever the platform can
       actually hand an image to another app. */
    var canShare = !!navigator.share ||
      !!(window.Native && typeof window.Native.shareFile === 'function');
    el.shareBtn.hidden = !canShare;
  }

  var LOGO_MAX = 8 * 1024 * 1024;

  function loadLogo(file) {
    if (file.type && file.type.indexOf('image/') !== 0) {
      setStatus('That is not an image file.', true);
      return;
    }
    if (file.size > LOGO_MAX) {
      setStatus('That image is too large (max 8MB).', true);
      return;
    }

    var reader = new FileReader();
    reader.onload = function (e) {
      var dataUrl = e.target.result;
      QR.loadImage(dataUrl).then(function (img) {
        create.logo = img;
        create.logoUrl = dataUrl;
        create.logoName = file.name;
        el.logoName.textContent = file.name;
        el.logoClear.hidden = false;

        if (create.ecc !== 'H') {
          create.ecc = 'H';
          Array.prototype.forEach.call(el.eccRow.children, function (node) {
            node.setAttribute('aria-pressed', node.getAttribute('data-ecc') === 'H' ? 'true' : 'false');
          });
          el.eccHint.textContent = ECC_HINTS.H + ' (switched automatically for the logo.)';
        }
        renderCreate();
      }).catch(function () {
        setStatus('That image could not be loaded.', true);
      });
    };
    reader.onerror = function () {
      setStatus('That image could not be read.', true);
    };
    reader.readAsDataURL(file);
  }

  function rememberCreated() {
    if (!lastText || !lastFields) return;
    var parsed = QR.parse(lastText);
    Store.history.add({
      kind: 'create',
      type: create.type,
      label: QR.label(parsed),
      text: lastText,
      fields: lastFields
    });
  }

  /* ======================================================================
     RECENT
     ====================================================================== */
  var recentFilter = 'all';

  function startOfDay(ts) {
    var d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function dayLabel(dayTs) {
    var today = startOfDay(Date.now());
    var oneDay = 86400000;
    if (dayTs === today) return 'Today';
    if (dayTs === today - oneDay) return 'Yesterday';
    var d = new Date(dayTs);
    var sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString(undefined, sameYear
      ? { weekday: 'long', day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function timeLabel(ts) {
    return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  function renderRecent() {
    var list = Store.history.list();
    if (recentFilter !== 'all') {
      list = list.filter(function (item) { return item.kind === recentFilter; });
    }

    Array.prototype.forEach.call(el.recentFilter.children, function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-filter') === recentFilter ? 'true' : 'false');
    });

    if (!list.length) {
      el.recentList.innerHTML = '<div class="recent-empty"><strong>Nothing here yet</strong>' +
        (recentFilter === 'all'
          ? 'Codes you scan or create will appear here, on this device only.'
          : 'No ' + (recentFilter === 'scan' ? 'scanned' : 'created') + ' codes yet.') + '</div>';
      return;
    }

    el.recentList.innerHTML = '';
    var currentDay = null;
    var group = null;

    list.forEach(function (item) {
      var day = startOfDay(item.ts);
      if (day !== currentDay) {
        currentDay = day;
        group = document.createElement('div');
        group.className = 'recent-group';
        var title = document.createElement('p');
        title.className = 'recent-group-title';
        title.textContent = dayLabel(day);
        group.appendChild(title);
        el.recentList.appendChild(group);
      }

      var row = document.createElement('div');
      row.className = 'recent-item';

      var open = document.createElement('button');
      open.type = 'button';
      open.className = 'recent-open';

      var icon = document.createElement('span');
      icon.className = 'recent-icon';
      icon.innerHTML = svg(KIND_ICON[item.type] || 'text');

      var body = document.createElement('span');
      body.className = 'recent-text';
      var label = document.createElement('span');
      label.className = 'recent-label';
      label.textContent = item.label || 'Code';
      var meta = document.createElement('span');
      meta.className = 'recent-meta';
      meta.textContent = (item.kind === 'scan' ? 'Scanned' : 'Created') + ' \u00b7 ' + timeLabel(item.ts);
      body.appendChild(label);
      body.appendChild(meta);

      open.appendChild(icon);
      open.appendChild(body);
      open.addEventListener('click', function () { openHistoryItem(item); });

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'recent-del';
      remove.setAttribute('aria-label', 'Remove ' + (item.label || 'entry') + ' from history');
      remove.innerHTML = svg('close');
      remove.addEventListener('click', function () {
        Store.history.remove(item.id);
        renderRecent();
        toast('Removed from history.');
      });

      row.appendChild(open);
      row.appendChild(remove);
      group.appendChild(row);
    });
  }

  function openHistoryItem(item) {
    if (item.kind === 'scan') {
      go('scan');
      if (item.text) {
        showResult(item.text, false);
        return;
      }
      if (item.type === 'wifi' && item.fields) {
        /* Rebuild through the encoder so an SSID containing ; or , survives. */
        showResult(QR.build('wifi', item.fields), false);
        el.resultSub.textContent = (item.fields.sec || 'WPA') + ' \u00b7 password was not saved';
        el.resultSub.hidden = false;
        return;
      }
      toast('That entry has no stored content.');
      return;
    }

    create.type = item.type;
    renderTypeChips();
    renderForm(false);
    writeFields(item.fields || {});
    go('create');
    renderCreate();
  }

  function setupRecent() {
    el.recentFilter.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b) return;
      recentFilter = b.getAttribute('data-filter');
      renderRecent();
    });
  }

  /* ======================================================================
     SETTINGS
     ====================================================================== */
  var lastFocused = null;

  function updateHistoryCount() {
    var n = Store.history.count();
    el.histCount.textContent = n === 0 ? 'Nothing saved'
      : n + ' item' + (n === 1 ? '' : 's') + ' saved on this device';
  }

  function openSettings() {
    lastFocused = document.activeElement;
    /* Re-read storage every time the sheet opens. If another tab changed a
       setting — or a stale script missed a change — the switches still show
       what is actually saved. */
    applySettings();
    updateHistoryCount();
    el.settingsSheet.setAttribute('data-open', 'true');
    el.settingsScrim.hidden = false;
    lockScroll(true);
    requestAnimationFrame(function () {
      el.settingsScrim.setAttribute('data-show', 'true');
    });
    el.settingsClose.focus();
  }

  function closeSettings() {
    el.settingsSheet.setAttribute('data-open', 'false');
    el.settingsScrim.setAttribute('data-show', 'false');
    lockScroll(false);
    setTimeout(function () { el.settingsScrim.hidden = true; }, 220);
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  function setupSettings() {
    el.settingsBtn.addEventListener('click', openSettings);
    el.settingsClose.addEventListener('click', closeSettings);
    el.settingsScrim.addEventListener('click', closeSettings);

    el.themeSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-theme]');
      if (!b) return;
      Store.set('theme', b.getAttribute('data-theme'));
      applySettings();
    });

    el.motionSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-motion]');
      if (!b) return;
      Store.set('motion', b.getAttribute('data-motion'));
      applySettings();
    });

    el.engineSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-engine]');
      if (!b) return;
      Store.set('engine', b.getAttribute('data-engine'));
      applySettings();
      /* The search action is built from the engine, so rebuild it in place. */
      if (currentResult) renderActions(currentResult);
    });

    if (el.autoOpen) {
      el.autoOpen.addEventListener('change', function () {
        Store.set('autoOpen', el.autoOpen.checked);
      });
    }

    if (el.autoCamera) {
      el.autoCamera.addEventListener('change', function () {
        Store.set('autoCamera', el.autoCamera.checked);
        if (el.autoCamera.checked && currentView === 'scan' &&
            scanState === 'idle' && !currentResult) {
          startCamera(true);
        }
      });
    }

    var armed = false;
    var armTimer = null;

    el.clearHistBtn.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        el.clearHistBtn.textContent = 'Sure?';
        clearTimeout(armTimer);
        armTimer = setTimeout(function () {
          armed = false;
          el.clearHistBtn.textContent = 'Clear';
        }, 2600);
        return;
      }
      clearTimeout(armTimer);
      armed = false;
      el.clearHistBtn.textContent = 'Clear';

      var backup = Store.history.clear();
      updateHistoryCount();
      renderRecent();

      toast('History cleared.', false, backup.length ? {
        label: 'Undo',
        run: function () {
          Store.history.restore(backup);
          updateHistoryCount();
          renderRecent();
          toast('History restored.');
        }
      } : null);
    });

    el.settingsSheet.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeSettings();
        return;
      }
      if (e.key !== 'Tab') return;

      var focusable = el.settingsSheet.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* ======================================================================
     shared helpers
     ====================================================================== */
  function canvasBlob() {
    return new Promise(function (resolve) {
      el.canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
    });
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || '');
        var comma = result.indexOf(',');
        resolve(comma === -1 ? '' : result.slice(comma + 1));
      };
      reader.onerror = function () { reject(reader.error || new Error('read failed')); };
      reader.readAsDataURL(blob);
    });
  }

  /* The native clipboard hands back raw bytes, not a Blob. */
  function base64ToBlob(base64, mime) {
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime || 'image/png' });
  }

  /* Text from the clipboard only becomes a result when it is something this
     app already understands. A stale link must never open a browser by itself,
     so callers pass save = false (no history, no auto-open). */
  function looksLikePayload(text) {
    var value = String(text || '').trim();
    return /^https?:\/\//i.test(value) ||
      /^WIFI:/i.test(value) ||
      /^BEGIN:VCARD/i.test(value) ||
      /^mailto:/i.test(value) ||
      /^tel:/i.test(value) ||
      /^SMSTO:/i.test(value) ||
      /^sms:/i.test(value) ||
      /^geo:/i.test(value);
  }

  /* The APK has no download manager behind an <a download>, so the native
     bridge writes to Downloads through MediaStore instead. Resolves false
     when the save failed, so callers can keep their status line honest. */
  function downloadBlob(blob, filename) {
    if (window.Native && typeof window.Native.saveFile === 'function') {
      return blobToBase64(blob).then(function (base64) {
        return window.Native.saveFile(base64, filename, blob.type || 'application/octet-stream');
      }).then(function () {
        return true;
      }).catch(function () {
        return false;
      });
    }

    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return Promise.resolve(true);
  }

  /* ======================================================================
     init
     ====================================================================== */
  function detectFocusSupport() {
    var ok = true;
    try {
      ok = !!(window.CSS && window.CSS.supports && window.CSS.supports('selector(:focus-visible)'));
    } catch (e) {
      ok = false;
    }
    if (!ok) document.documentElement.classList.add('no-focus-visible');
  }

  /* ---------- service worker ---------- */
  var updateOffered = false;

  function offerUpdate(reg) {
    if (updateOffered) return;
    updateOffered = true;

    toast('A new version is ready.', false, {
      label: 'Reload',
      run: function () {
        var reloading = false;

        function go() {
          if (reloading) return;
          reloading = true;
          window.location.reload();
        }

        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.addEventListener('controllerchange', go);
        }
        if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        /* Some browsers fire no controllerchange on a first swap. */
        setTimeout(go, 1200);
      }
    });
  }

  function registerWorker() {
    /* Never on file://: service workers are https/http only, and the open-from-
       disk promise must keep working without one. Inside the APK the bundled
       files already are the offline copy, and a cached worker would pin the
       previous version's code across an update. */
    if (window.__qrNativeApp) return;
    if (!('serviceWorker' in navigator) || window.location.protocol === 'file:') return;

    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        /* A worker may already be waiting from an earlier visit. */
        if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg);

        reg.addEventListener('updatefound', function () {
          var worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', function () {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              offerUpdate(reg);
            }
          });
        });
      }).catch(function () {
        /* Blocked, private mode, or too old. The app still works; it just will
           not survive a reload with the network off. */
      });
    });
  }

  function init() {
    detectFocusSupport();
    applySettings();
    setupTabs();
    setupScanControls();
    setupImageInput();
    setupCreateControls();
    setupRecent();
    setupSettings();

    renderTypeChips();
    renderForm(false);
    renderCreate();
    renderRecent();
    registerWorker();

    el.eccHint.textContent = ECC_HINTS.M;
    el.sizeHint.textContent = SIZE_HINTS[512];

    if (window.location.protocol === 'file:') {
      el.scanNote.textContent = 'Opened from disk, the camera is usually blocked. Upload a photo instead, ' +
        'or serve this folder over http to scan live.';
    }

    go('scan');

    /* "Start camera on open" — only where getUserMedia is allowed without a
       gesture. iOS may reject it; the catch leaves the Start button in place. */
    if (Store.get().autoCamera && window.isSecureContext &&
        window.location.protocol !== 'file:') {
      setTimeout(function () {
        if (currentView === 'scan' && scanState === 'idle' && !currentResult) {
          startCamera(true);
        }
      }, 320);
    }

    /* Another tab edited history or settings: refresh what is on screen. */
    if (Store.onExternalChange) {
      Store.onExternalChange(function () {
        applySettings();
        renderRecent();
        updateHistoryCount();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
