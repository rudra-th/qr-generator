/* ==========================================================================
   QR / Offline — service worker.

   The toolbar button opens the popup on its own. This file only adds the
   right-click entries, each of which opens the same popup in a small window
   with the payload already chosen:

     a link       -> a code for that link
     a selection  -> a code for the selected text
     the page     -> a code for the page address
     an image     -> read the code inside that image

   Nothing runs until a menu item is used, and nothing is stored.
   ========================================================================== */
'use strict';

var WIDTH = 420;
var HEIGHT = 664;
var MAX_TEXT = 2000;   /* a code cannot hold more, and neither should a URL */

function buildMenu() {
  chrome.contextMenus.removeAll(function () {
    chrome.contextMenus.create({
      id: 'qr-link',
      title: 'Create a QR code for this link',
      contexts: ['link']
    });

    chrome.contextMenus.create({
      id: 'qr-selection',
      title: 'Create a QR code from "%s"',
      contexts: ['selection']
    });

    chrome.contextMenus.create({
      id: 'qr-page',
      title: 'Create a QR code for this page',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'qr-image',
      title: 'Read the QR code in this image',
      contexts: ['image']
    });
  });
}

chrome.runtime.onInstalled.addListener(buildMenu);

/* Rebuild once per browser start too: an update can leave a stale menu. */
chrome.runtime.onStartup.addListener(buildMenu);

function viewerUrl(key, value) {
  var text = String(value || '').slice(0, MAX_TEXT);
  if (!text) return '';
  return chrome.runtime.getURL('popup.html?' + key + '=' + encodeURIComponent(text));
}

function openViewer(url) {
  if (!url) return;

  chrome.windows.create({
    url: url,
    type: 'popup',
    width: WIDTH,
    height: HEIGHT,
    focused: true
  });
}

chrome.contextMenus.onClicked.addListener(function (info, tab) {
  switch (info.menuItemId) {
    case 'qr-link':
      openViewer(viewerUrl('t', info.linkUrl));
      break;

    case 'qr-selection':
      openViewer(viewerUrl('t', info.selectionText));
      break;

    case 'qr-page':
      openViewer(viewerUrl('t', (tab && tab.url) || info.pageUrl));
      break;

    case 'qr-image':
      openViewer(viewerUrl('img', info.srcUrl));
      break;
  }
});
