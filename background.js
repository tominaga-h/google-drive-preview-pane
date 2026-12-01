// ツールバーアイコンのクリックでプレビュー機能の ON/OFF を切り替える
async function updateBadge(enabled) {
  await chrome.action.setBadgeText({ text: enabled ? "" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({ color: "#5f6368" });
}

chrome.runtime.onInstalled.addListener(async () => {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  await updateBadge(enabled);
});

chrome.runtime.onStartup.addListener(async () => {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  await updateBadge(enabled);
});

// ---------- HTML ファイル本体の取得 ----------
// content script（drive.google.com）からは CORS で読めないので、host_permissions を持つ
// service worker でログイン中の Cookie を付けて取得する
const MAX_HTML_BYTES = 10 * 1024 * 1024;
const FILE_ID_RE = /^[A-Za-z0-9_-]+$/;

function detectCharset(bytes) {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const m = head.match(/<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i);
  return m ? m[1].toLowerCase() : "utf-8";
}

async function fetchHtml(id, authuser) {
  if (!FILE_ID_RE.test(id)) throw new Error("不正なファイルIDです");
  const au = /^\d+$/.test(String(authuser)) ? authuser : "0";
  const url = `https://drive.usercontent.google.com/download?id=${id}&export=download&authuser=${au}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error(`取得に失敗しました (HTTP ${res.status})`);
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.byteLength > MAX_HTML_BYTES) throw new Error("ファイルが大きすぎるためプレビューできません");
  let decoder;
  try {
    decoder = new TextDecoder(detectCharset(buf));
  } catch {
    decoder = new TextDecoder("utf-8");
  }
  return decoder.decode(buf);
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "gdp-fetch-html") return;
  fetchHtml(msg.id, msg.authuser).then(
    (html) => sendResponse({ ok: true, html }),
    (err) => sendResponse({ ok: false, error: String(err.message || err) })
  );
  return true; // 非同期で応答する
});

chrome.action.onClicked.addListener(async () => {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  const next = !enabled;
  await chrome.storage.local.set({ enabled: next });
  await updateBadge(next);
});
