const form = document.getElementById('settings-form');
const siteUrl = document.getElementById('siteUrl');
const token = document.getElementById('token');
const status = document.getElementById('status');

chrome.storage.local.get(['siteUrl', 'token'], (saved) => {
  siteUrl.value = saved.siteUrl || '';
  token.value = saved.token || '';
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const url = siteUrl.value.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(url);
    if (!(parsed.protocol === 'https:' || (parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname)))) throw new Error('Use an https:// URL (or http://localhost for local testing).');
  } catch (error) {
    status.className = 'status danger'; status.textContent = error.message || 'Enter a valid website URL.'; return;
  }
  if (token.value.trim().length < 24) {
    status.className = 'status danger'; status.textContent = 'The token looks too short. Use a long random secret.'; return;
  }
  const originPattern = `${new URL(url).origin}/*`;
  chrome.permissions.request({ origins: [originPattern] }, (granted) => {
    if (!granted) { status.className = 'status danger'; status.textContent = 'Chrome permission was not granted, so the extension cannot send articles to this website.'; return; }
    chrome.storage.local.set({ siteUrl: url, token: token.value.trim() }, () => {
      status.className = 'status'; status.textContent = 'Connection saved. Return to ChatGPT and publish an article.';
    });
  });
});
