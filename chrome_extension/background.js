const API = 'http://127.0.0.1:8765';
const DEBUGGEE_VERSION = '1.3';
const attachedTabs = new Set();

async function api(path, method = 'POST', body = null) {
  const res = await fetch(API + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.ok;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureDebuggerAttached(tabId) {
  const debuggee = { tabId };
  if (attachedTabs.has(tabId)) return debuggee;
  try {
    await chrome.debugger.attach(debuggee, DEBUGGEE_VERSION);
    attachedTabs.add(tabId);
  } catch (e) {
    const msg = String(e?.message || e || '');
    if (!/Another debugger is already attached/i.test(msg)) throw e;
    attachedTabs.add(tabId);
  }
  return debuggee;
}

chrome.debugger.onDetach.addListener((source) => {
  if (source?.tabId != null) attachedTabs.delete(source.tabId);
});

async function sendMouseEvent(debuggee, type, x, y) {
  const params = {
    type,
    x,
    y,
    button: 'left',
    clickCount: 1,
    pointerType: 'mouse',
    buttons: type === 'mouseMoved' ? 0 : 1,
  };
  if (type === 'mouseMoved') {
    delete params.button;
    delete params.clickCount;
  }
  await chrome.debugger.sendCommand(debuggee, 'Input.dispatchMouseEvent', params);
}

async function performClick(tabId, click) {
  const debuggee = await ensureDebuggerAttached(tabId);
  const x = Math.round(Number(click.x) || 0);
  const y = Math.round(Number(click.y) || 0);

  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab?.windowId != null) await chrome.windows.update(tab.windowId, { focused: true });
    await chrome.tabs.update(tabId, { active: true });
  } catch (_e) {}

  await sendMouseEvent(debuggee, 'mouseMoved', x, y);
  await sleep(20);
  await sendMouseEvent(debuggee, 'mousePressed', x, y);
  await sleep(35);
  await sendMouseEvent(debuggee, 'mouseReleased', x, y);
  await sleep(55);
}

async function performClickSequence(tabId, clicks) {
  for (const click of clicks || []) {
    await performClick(tabId, click);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.source !== 'margonem-captcha-solver') return;

  (async () => {
    try {
      if (message.kind === 'log') {
        await api('/log', 'POST', message.payload || {});
        sendResponse({ ok: true });
        return;
      }
      if (message.kind === 'heartbeat') {
        await api('/heartbeat', 'POST', message.payload || {});
        sendResponse({ ok: true });
        return;
      }
      if (message.kind === 'cdp-click-sequence') {
        if (!sender?.tab?.id) {
          sendResponse({ ok: false, error: 'no-tab-id' });
          return;
        }
        await performClickSequence(sender.tab.id, message.clicks || []);
        sendResponse({ ok: true });
        return;
      }
      sendResponse({ ok: false, error: 'unknown-kind' });
    } catch (e) {
      await api('/log', 'POST', {
        level: 'error',
        message: 'background error: ' + String(e?.message || e),
      }).catch(() => {});
      sendResponse({ ok: false, error: String(e?.message || e) });
    }
  })();

  return true;
});
