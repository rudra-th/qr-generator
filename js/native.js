/* ==========================================================================
   Native bridge — active only inside the Capacitor APK.
   The web build ships this file too; it exits immediately there.
   ========================================================================== */
(function (global) {
  'use strict';

  var Cap = global.Capacitor;
  if (!Cap || typeof Cap.isNativePlatform !== 'function' || !Cap.isNativePlatform()) return;

  /* The bundled copy is already the offline copy, and a service worker here
     would keep serving the previous APK's files after an update. app.js reads
     this flag and skips registration. */
  global.__qrNativeApp = true;
  if (global.navigator && global.navigator.serviceWorker) {
    try {
      global.navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (reg) { reg.unregister(); });
      }).catch(function () {});
    } catch (error) {}
  }

  /* Capacitor 8 no longer exposes registerPlugin on the global: plugins are
     created through the ESM entry point and the native ones are already on
     Capacitor.Plugins by the time the page runs. Older bridges still offer
     registerPlugin, so use it only as a fallback. */
  var plugin = Cap.Plugins && Cap.Plugins.QrNative;
  if (!plugin && typeof Cap.registerPlugin === 'function') {
    plugin = Cap.registerPlugin('QrNative');
  }
  if (!plugin) return;

  /* The APK already is the app; its download row would point at a file that
     is deliberately not bundled inside it. */
  var downloadRow = document.getElementById('androidDownload');
  if (downloadRow) downloadRow.hidden = true;

  /* Paint the strip behind the status and navigation bars with the page's own
     background, and flip the bar icons to match. The meta tag is the single
     place the app already publishes its resolved theme colour. */
  function syncSystemBars() {
    var meta = document.querySelector('meta[name="theme-color"]');
    var color = meta ? meta.getAttribute('content') : '#f6f3ec';
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    try {
      plugin.setTheme({ color: color, dark: dark }).catch(function () {});
    } catch (error) {
      /* Cosmetics only — never let a bridge hiccup stop the actions below. */
    }
  }

  syncSystemBars();
  if (window.MutationObserver) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      new MutationObserver(syncSystemBars)
        .observe(meta, { attributes: true, attributeFilter: ['content'] });
    }
  }

  /* The APK's WebView runs under the bottom gesture bar, so the dock paints to
     the screen edge and its tabs sit above the bar. MainActivity pushes the
     inset on every change; asking once covers the page loading after the first
     inset pass. */
  function applyBottomInset(cssPx) {
    var n = Number(cssPx);
    if (!isFinite(n) || n < 0) n = 0;
    document.documentElement.style.setProperty('--inset-bottom', n + 'px');
  }

  global.__qrSetInsetBottom = applyBottomInset;

  function syncBottomInset() {
    try {
      plugin.getBottomInset().then(function (result) {
        if (result) applyBottomInset(result.cssPx);
      }).catch(function () {});
    } catch (error) {}
  }

  syncBottomInset();
  global.addEventListener('resize', syncBottomInset);

  global.Native = {
    openExternal: function (url) {
      return plugin.openExternal({ url: String(url) });
    },
    saveFile: function (base64, name, mime) {
      return plugin.saveFile({ base64: base64, name: name, mime: mime });
    },
    shareFile: function (base64, name, mime) {
      return plugin.shareFile({ base64: base64, name: name, mime: mime });
    },
    shareText: function (text, title) {
      return plugin.shareText({
        text: String(text),
        title: String(title || 'QR code')
      });
    },
    viewFile: function (base64, name, mime) {
      return plugin.viewFile({ base64: base64, name: name, mime: mime });
    },
    readClipboard: function () {
      return plugin.readClipboard();
    },
    joinWifi: function (ssid, pass, sec, hidden) {
      return plugin.joinWifi({
        ssid: String(ssid),
        pass: String(pass || ''),
        sec: String(sec || 'WPA'),
        hidden: !!hidden
      });
    },
    openWifiSettings: function () {
      return plugin.openWifiSettings();
    }
  };

  /* Actions stay real anchors in the markup. Inside the APK a tap is handed
     to Android so http(s) opens in the real browser and custom schemes reach
     the app that claims them, instead of the WebView trying to load them. */
  document.addEventListener('click', function (event) {
    var anchor = event.target && event.target.closest
      ? event.target.closest('a[href]') : null;
    if (!anchor || anchor.hasAttribute('download')) return;

    var href = anchor.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;

    var absolute;
    try { absolute = new URL(href, global.location.href); } catch (e) { return; }

    /* Our own bundled page: let the WebView handle it. */
    if (absolute.origin === global.location.origin) return;

    event.preventDefault();
    global.Native.openExternal(absolute.href);
  }, true);
})(window);
