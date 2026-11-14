chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'ARCHIVE_PUBLISH') return;
  (async () => {
    const { siteUrl, token } = await chrome.storage.local.get(['siteUrl', 'token']);
    if (!siteUrl || !token) throw new Error('Set your archive website URL and publishing token in the extension Options first.');
    const cleanUrl = siteUrl.replace(/\/+$/, '');
    const response = await fetch(`${cleanUrl}/api/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ text: message.text, source_url: message.sourceUrl, cover_image: message.coverImage || null, source: 'chatgpt-extension' })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Publishing failed (${response.status}).`);
    sendResponse({ ok: true, data });
  })().catch((error) => sendResponse({ ok: false, error: error.message || 'Could not publish.' }));
  return true;
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') chrome.runtime.openOptionsPage();
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
