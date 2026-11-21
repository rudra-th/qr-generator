/* ==========================================================================
   Native bridge — active only inside the Capacitor APK.
   The web build ships this file too; it exits immediately there.
   ========================================================================== */
(function (global) {
  'use strict';

  var Cap = global.Capacitor;
  if (!Cap || typeof Cap.isNativePlatform !== 'function' || !Cap.isNativePlatform()) return;

  var plugin = Cap.registerPlugin('QrNative');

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
    plugin.setTheme({ color: color, dark: dark }).catch(function () {});
  }

  syncSystemBars();
  if (window.MutationObserver) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      new MutationObserver(syncSystemBars)
        .observe(meta, { attributes: true, attributeFilter: ['content'] });
    }
  }

  global.Native = {
    openExternal: function (url) {
      return plugin.openExternal({ url: String(url) });
    },
    saveFile: function (base64, name, mime) {
      return plugin.saveFile({ base64: base64, name: name, mime: mime });
    },
    shareFile: function (base64, name, mime) {
      return plugin.shareFile({ base64: base64, name: name, mime: mime });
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
