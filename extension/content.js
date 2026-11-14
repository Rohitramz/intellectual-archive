(() => {
  'use strict';

  // ChatGPT's DOM has several concurrent renderers. Keep selectors central and
  // prefer semantic attributes over generated class names.
  const MESSAGE_SELECTORS = [
    '[data-message-author-role="assistant"]',
    'article[data-turn="assistant"]',
    'section[data-turn="assistant"]',
    '[data-chatgpt-search-unit-key$=":assistant"]',
    '[data-content-search-unit-key$=":assistant"]',
    '[data-conversation-role="assistant"]',
    '[data-chatgpt-agent-turn-start]'
  ];
  const WRAPPER_SELECTOR = [
    '[data-turn-key]:has([data-conversation-role="assistant"], [data-chatgpt-agent-turn-start])',
    '[data-testid^="conversation-turn-"][data-turn="assistant"]',
    '[data-testid^="conversation-turn-"]:has([data-message-author-role="assistant"])'
  ].join(',');
  const HOST_ATTR = 'data-archive-publisher-host';
  const DEBUG_ID = 'archive-publisher-status';
  const EXCLUDED_SELECTOR = [
    'button', 'svg', 'nav', 'form', 'input', 'textarea', 'select',
    '[data-archive-publisher-host]', '[data-archive-publisher-control]',
    '[data-testid*="copy"]', '[data-testid*="feedback"]',
    '[data-testid*="action"]', '[aria-label*="Copy"]',
    '[aria-label*="Good response"]', '[aria-label*="Bad response"]'
  ].join(',');

  let scanQueued = false;
  let insertedCount = 0;

  function nodeToMarkdown(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node;
    const tag = el.tagName.toLowerCase();
    if (el.matches(EXCLUDED_SELECTOR)) return '';
    const inline = (n) => Array.from(n.childNodes).map(nodeToMarkdown).join('').replace(/\s+/g, ' ').trim();
    const children = () => Array.from(el.childNodes).map(nodeToMarkdown).join('');
    if (/^h[1-6]$/.test(tag)) return `${'#'.repeat(Number(tag[1]))} ${inline(el)}\n\n`;
    if (tag === 'p') return `${children().trim()}\n\n`;
    if (tag === 'br') return '\n';
    if (tag === 'hr') return '\n---\n\n';
    if (tag === 'strong' || tag === 'b') return `**${inline(el)}**`;
    if (tag === 'em' || tag === 'i') return `*${inline(el)}*`;
    if (tag === 'del' || tag === 's') return `~~${inline(el)}~~`;
    if (tag === 'code' && el.parentElement?.tagName.toLowerCase() !== 'pre') return `\`${inline(el)}\``;
    if (tag === 'pre') {
      const code = el.querySelector('code');
      const lang = code?.className.match(/language-([\w+-]+)/)?.[1] || '';
      return `\n\`\`\`${lang}\n${(code?.textContent || el.textContent || '').replace(/\n+$/, '')}\n\`\`\`\n\n`;
    }
    if (tag === 'a') {
      const label = inline(el); const href = el.getAttribute('href') || '';
      return label && /^https?:\/\//i.test(href) ? `[${label}](${href})` : label;
    }
    if (tag === 'img') {
      const alt = el.getAttribute('alt') || 'image'; const src = el.getAttribute('src') || '';
      return /^https?:\/\//i.test(src) ? `![${alt}](${src})` : alt;
    }
    if (tag === 'blockquote') return children().trim().split('\n').map(line => line ? `> ${line}` : '>').join('\n') + '\n\n';
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children).filter(c => c.tagName.toLowerCase() === 'li');
      return items.map((item, i) => `${tag === 'ol' ? `${i + 1}.` : '-'} ${Array.from(item.childNodes).map(nodeToMarkdown).join('').trim()}`).join('\n') + '\n\n';
    }
    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr')).map(row => `| ${Array.from(row.children).map(cell => (cell.innerText || cell.textContent || '').trim().replace(/\|/g, '\\|')).join(' | ')} |`);
      if (rows.length > 1) rows.splice(1, 0, `| ${Array.from(el.querySelector('tr')?.children || []).map(() => '---').join(' | ')} |`);
      return rows.join('\n') + '\n\n';
    }
    return children();
  }

  function findContentRoot(message) {
    const candidates = [
      message.querySelector('.markdown'),
      message.querySelector('[data-markdown-text-style="assistant-message"]'),
      message.querySelector('[class*="markdown"]'),
      message.querySelector('.prose'),
      message.querySelector('[data-message-content]'),
      message
    ].filter(Boolean);
    return candidates.find(el => ((el.innerText || el.textContent || '').trim().length >= 80)) || message;
  }

  function cleanMessageText(message) {
    const root = findContentRoot(message);
    const clone = root.cloneNode(true);
    clone.querySelectorAll(EXCLUDED_SELECTOR).forEach(n => n.remove());
    let markdown = Array.from(clone.childNodes).map(nodeToMarkdown).join('')
      .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (markdown.length < 250) markdown = (clone.innerText || clone.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
    return markdown;
  }

  function findCoverImage(message) {
    const root = findContentRoot(message);
    const candidates = Array.from(root.querySelectorAll('img'))
      .map((img) => ({ img, src: img.currentSrc || img.src || '', width: img.naturalWidth || 0, height: img.naturalHeight || 0, alt: (img.alt || '').toLowerCase() }))
      .filter((item) => /^https:\/\//i.test(item.src) && item.width >= 640 && item.height >= 280 && item.width / item.height >= 1.15 && item.width / item.height <= 2.4 && !/avatar|icon|logo|emoji|button|profile/.test(item.alt) && !/\.(svg|gif)(?:[?#]|$)/i.test(item.src))
      .sort((a, b) => (b.width * b.height) - (a.width * a.height));
    return candidates[0]?.src || '';
  }

  function isGenerating() {
    return Boolean(document.querySelector([
      'button[data-testid*="stop"]', 'button[aria-label*="Stop generating"]',
      'button[aria-label*="Stop response"]', 'button[aria-label*="Stop streaming"]'
    ].join(',')));
  }

  function assistantNodes() {
    const found = new Set();
    for (const selector of MESSAGE_SELECTORS) {
      try { document.querySelectorAll(selector).forEach(node => found.add(node)); } catch (_) {}
    }
    try { document.querySelectorAll(WRAPPER_SELECTOR).forEach(wrapper => {
      const inner = wrapper.querySelector(MESSAGE_SELECTORS.join(','));
      found.add(inner || wrapper);
    }); } catch (_) {}

    // Fallback for app-shell variants: assistant turn containers may be marked
    // only by a turn key and an assistant-specific descendant.
    document.querySelectorAll('[data-testid^="conversation-turn-"], article[data-turn], section[data-turn]').forEach(wrapper => {
      const role = wrapper.getAttribute('data-turn');
      if (role === 'assistant' || wrapper.querySelector('[data-message-author-role="assistant"], [data-conversation-role="assistant"], [data-chatgpt-agent-turn-start], [data-chatgpt-search-unit-key$=":assistant"], [data-content-search-unit-key$=":assistant"]')) {
        const inner = wrapper.querySelector(MESSAGE_SELECTORS.join(','));
        found.add(inner || wrapper);
      }
    });
    return Array.from(found).filter(node => node && node.isConnected);
  }

  function createStatusIndicator() {
    if (document.getElementById(DEBUG_ID)) return;
    const host = document.createElement('div');
    host.id = DEBUG_ID;
    host.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483646;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `div{font:11px system-ui,sans-serif;background:#24372b;color:#f6f7f2;border:1px solid #627765;border-radius:999px;padding:7px 10px;box-shadow:0 3px 14px #0002;opacity:.88}b{color:#b8e3bf}`;
    const label = document.createElement('div');
    label.innerHTML = '<b>Archive</b> extension active · scanning ChatGPT';
    shadow.append(style, label);
    (document.body || document.documentElement).appendChild(host);
  }

  function updateStatus(text) {
    const host = document.getElementById(DEBUG_ID);
    const label = host?.shadowRoot?.querySelector('div');
    if (label) label.innerHTML = `<b>Archive</b> ${text}`;
  }

  function createPublisher(message) {
    if (message.querySelector?.(`[${HOST_ATTR}]`) || message.hasAttribute?.(HOST_ATTR)) return;
    const text = cleanMessageText(message);
    if (text.length < 250) return;

    const host = document.createElement('div');
    host.className = 'archive-publisher-host';
    host.setAttribute(HOST_ATTR, 'true');
    host.style.cssText = 'display:block;margin:10px 0 4px;position:relative;z-index:3;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      .row{display:flex;align-items:center;gap:8px;font:12px/1.2 system-ui,-apple-system,sans-serif;color:#66716a;flex-wrap:wrap}
      button{border:1px solid #d8ded8;border-radius:999px;background:#f7f8f4;color:#25372b;padding:8px 12px;display:inline-flex;align-items:center;gap:7px;font:600 12px system-ui;cursor:pointer;transition:all .15s ease}
      button:hover{background:#e8eee7;border-color:#9eb09e;transform:translateY(-1px)}
      button:disabled{opacity:.65;cursor:wait;transform:none}
      .dot{width:7px;height:7px;border-radius:50%;background:#537b5d}.status{font-size:11px;color:#5d6c60}.error{color:#a33a32}
    `;
    const row = document.createElement('div'); row.className = 'row';
    const button = document.createElement('button'); button.type = 'button'; button.setAttribute('data-archive-publisher-control', 'true');
    button.innerHTML = '<span class="dot"></span><span>Publish to Archive</span>';
    const status = document.createElement('span'); status.className = 'status';
    button.addEventListener('click', () => {
      if (isGenerating()) { status.textContent = 'Wait until ChatGPT finishes generating.'; status.className = 'status error'; return; }
      const articleText = cleanMessageText(message);
      if (articleText.length < 250) { status.textContent = 'Response is too short to publish.'; status.className = 'status error'; return; }
      button.disabled = true; button.lastElementChild.textContent = 'Publishing…'; status.textContent = '';
      chrome.runtime.sendMessage({ type: 'ARCHIVE_PUBLISH', text: articleText, sourceUrl: location.href, coverImage: findCoverImage(message) }, response => {
        if (chrome.runtime.lastError) {
          status.textContent = chrome.runtime.lastError.message; status.className = 'status error';
          button.disabled = false; button.lastElementChild.textContent = 'Try again'; return;
        }
        if (!response?.ok) {
          status.textContent = response?.error || 'Could not publish.'; status.className = 'status error';
          button.disabled = false; button.lastElementChild.textContent = 'Try again'; return;
        }
        const title = response.data?.article?.title || 'Article';
        status.textContent = response.data?.duplicate ? 'Already in your archive.' : `Saved: ${title}`;
        button.lastElementChild.textContent = response.data?.duplicate ? 'Already saved' : 'Published';
      });
    });
    row.append(button, status); shadow.append(style, row);
    message.appendChild(host);
    insertedCount++;
  }

  function scan() {
    scanQueued = false;
    createStatusIndicator();
    const nodes = assistantNodes();
    let added = 0;
    nodes.forEach(node => {
      const before = insertedCount;
      createPublisher(node);
      if (insertedCount > before) added++;
    });
    updateStatus(nodes.length ? `${nodes.length} assistant block(s) found · ${insertedCount} publish control(s)` : 'active · no assistant blocks detected');
  }

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(scan);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queueScan, { once: true });
  else queueScan();
  const observer = new MutationObserver(queueScan);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(queueScan, 800);
  setTimeout(queueScan, 2000);
  setTimeout(queueScan, 5000);
})();
