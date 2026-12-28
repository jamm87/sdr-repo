'use strict';

const $ = (s) => document.querySelector(s);

async function currentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function settings() {
  const { settings = {} } = await chrome.storage.local.get('settings');
  return { enabled: true, ...settings };
}

async function setEnabled(v) {
  const s = await settings();
  s.enabled = v;
  await chrome.storage.local.set({ settings: s });
  renderToggle(v);
}

function renderToggle(on) {
  const b = $('#toggle');
  b.setAttribute('aria-pressed', String(on));
  b.textContent = on ? 'Skin on — turn off' : 'Skin off — turn on';
}

async function inject(tabId) {
  await chrome.scripting.insertCSS({ target: { tabId }, files: ['src/page.css'] });
  await chrome.scripting.executeScript({ target: { tabId }, files: ['src/content.js'] });
}

async function init() {
  const s = await settings();
  renderToggle(s.enabled);
  $('#toggle').addEventListener('click', async () => setEnabled(!(await settings()).enabled));

  const tab = await currentTab();
  if (!tab?.url || !/^https?:/.test(tab.url)) {
    $('#status').textContent = 'Open a receiver page to use SDR Skin.';
    return;
  }
  const origin = new URL(tab.url).origin;
  // Match patterns carry no port: ask for the host, every port.
  const pattern = `${new URL(tab.url).protocol}//${new URL(tab.url).hostname}/*`;

  let status = null;
  try { status = await chrome.tabs.sendMessage(tab.id, { type: 'sdrskin:status' }); } catch (e) { /* not injected */ }

  if (status?.platform) {
    $('#status').textContent = `Active on this ${status.name} receiver.`;
  } else {
    $('#status').textContent = 'SDR Skin is not running on this page.';
    $('#site').hidden = false;
  }
  const granted = await chrome.permissions.contains({ origins: [pattern] });
  $('#forget').hidden = !granted || /kiwisdr\.com$/.test(new URL(origin).hostname);

  $('#once').addEventListener('click', async () => {
    await inject(tab.id); // activeTab grants this tab only, until it navigates
    $('#status').textContent = 'Injected. If this is a receiver, the panel appears in a few seconds.';
  });

  $('#always').addEventListener('click', async () => {
    const ok = await chrome.permissions.request({ origins: [pattern] });
    if (!ok) { $('#status').textContent = 'Permission not granted.'; return; }
    const res = await chrome.runtime.sendMessage({ type: 'sdrskin:register', origin });
    if (!res?.ok) { $('#status').textContent = 'Could not register: ' + (res?.error || 'unknown error'); return; }
    await inject(tab.id);
    $('#status').textContent = 'Enabled for this site.';
    $('#site').hidden = true;
    $('#forget').hidden = false;
  });

  $('#forget').addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'sdrskin:unregister', origin });
    await chrome.permissions.remove({ origins: [pattern] });
    $('#status').textContent = 'Removed. Reload the page to see it without the skin.';
    $('#forget').hidden = true;
  });
}

init();
