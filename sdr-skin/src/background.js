/*
 * SDR Skin — service worker.
 * Registers the content script for receiver hosts the person enables from the
 * popup. No network requests, no analytics.
 */
'use strict';

// One registration per scheme + host (every port), matching the permission.
const scriptId = (origin) => {
  const u = new URL(origin);
  return 'site-' + (u.protocol + u.hostname).replace(/[^a-z0-9]/gi, '_');
};
// Match patterns cannot hold a port; the pattern covers every port of the host.
const patternFor = (origin) => {
  const u = new URL(origin);
  return `${u.protocol}//${u.hostname}/*`;
};

async function registerSite(origin) {
  const id = scriptId(origin);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
  if (existing.length) return;
  await chrome.scripting.registerContentScripts([{
    id,
    matches: [patternFor(origin)],
    js: ['src/content.js'],
    css: ['src/page.css'],
    runAt: 'document_idle',
    persistAcrossSessions: true,
  }]);
}

async function unregisterSite(origin) {
  const id = scriptId(origin);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
  if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: [id] });
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type === 'sdrskin:register') {
    registerSite(msg.origin).then(() => reply({ ok: true }), (e) => reply({ ok: false, error: String(e) }));
    return true;
  }
  if (msg?.type === 'sdrskin:unregister') {
    unregisterSite(msg.origin).then(() => reply({ ok: true }), (e) => reply({ ok: false, error: String(e) }));
    return true;
  }
  return false;
});

// If the person removes a host permission in chrome://extensions, drop the script too.
chrome.permissions.onRemoved.addListener(async ({ origins = [] }) => {
  for (const o of origins) await unregisterSite(o.replace(/\/\*$/, '')).catch(() => {});
});
