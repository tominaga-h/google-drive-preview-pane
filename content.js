(() => {
  "use strict";

  const MIN_WIDTH = 280;
  const DEFAULT_WIDTH = 480;
  // Drive のフォルダアイコン（SVG パス）の先頭。表示言語に依存しない判定に使う
  const FOLDER_ICON_PATH_PREFIX = "M10,4H4C2.9,4";
  // 例: "資料 フォルダ" / "Gems ブルー色のフォルダ" / "X フォルダ 共有ドライブ内にあります"
  const FOLDER_LABEL_RE = /(フォルダ|folder)(\s|$)/i;

  let enabled = true;
  let width = DEFAULT_WIDTH;
  let currentId = null; // 表示中のファイル ID
  let dismissedId = null; // ×で閉じたファイル ID（選択が変わるまで再表示しない）

  // ---------- パネル ----------
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") node.textContent = v;
      else node.setAttribute(k, v);
    }
    node.append(...children);
    return node;
  }

  const titleEl = el("div", { id: "gdp-title" });
  const openEl = el("a", { id: "gdp-open", class: "gdp-btn", target: "_blank", rel: "noopener", title: "新しいタブで開く", text: "↗" });
  const closeEl = el("button", { id: "gdp-close", class: "gdp-btn", type: "button", title: "閉じる", text: "✕" });
  const resizer = el("div", { id: "gdp-resizer", title: "ドラッグで幅を変更" });
  const frame = el("iframe", { id: "gdp-frame", allow: "autoplay; fullscreen" });
  const loadingEl = el("div", { id: "gdp-loading", role: "status" }, [
    el("div", { class: "gdp-spinner" }),
    el("div", { text: "プレビューを準備中…" }),
  ]);
  const panel = el("div", { id: "gdp-panel" }, [
    resizer,
    el("div", { id: "gdp-header" }, [titleEl, openEl, closeEl]),
    el("div", { id: "gdp-body" }, [frame, loadingEl]),
  ]);
  // ファイル閲覧ページ（/file/d/{id}/view）で閉じたあとにプレビューを開き直すボタン
  const reopenEl = el("button", { id: "gdp-reopen", type: "button", text: "HTML プレビュー" });
  reopenEl.hidden = true;
  document.documentElement.append(panel, reopenEl);

  // ---------- 読み込み中表示 ----------
  // Drive のプレビューは iframe の load で、HTML は描画内容を viewer に渡した時点で消す
  let loadingMode = null; // "drive" | "html" | null

  function setLoading(mode) {
    loadingMode = mode;
    panel.classList.toggle("gdp-is-loading", mode !== null);
  }

  frame.addEventListener("load", () => {
    if (loadingMode === "drive" && frame.src.startsWith("https://drive.google.com/")) setLoading(null);
  });

  function applyWidth() {
    document.documentElement.style.setProperty("--gdp-width", `${width}px`);
  }

  // Drive は window の resize でレイアウトを再計算するので、幅が変わったら通知する
  function notifyResize() {
    window.dispatchEvent(new Event("resize"));
  }

  // ---------- HTML ファイルの描画 ----------
  // Drive 標準のプレビューは HTML を描画しないため、本体を取得してサンドボックスページで描画する
  const VIEWER_URL = chrome.runtime.getURL("viewer.html");
  let pendingHtml = null; // { id, html } viewer の準備完了を待っている描画内容

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  }

  function renderIntoViewer() {
    if (!pendingHtml || pendingHtml.id !== currentId || !pendingHtml.ready || pendingHtml.html == null) return;
    frame.contentWindow.postMessage({ type: "gdp-render", html: pendingHtml.html }, "*");
    pendingHtml = null;
    setLoading(null);
  }

  window.addEventListener("message", (e) => {
    if (e.source !== frame.contentWindow || e.data?.type !== "gdp-viewer-ready") return;
    if (pendingHtml) {
      pendingHtml.ready = true;
      renderIntoViewer();
    }
  });

  // 複数アカウントでログインしている場合、Drive の URL は /drive/u/{番号}/... になる
  function currentAuthUser() {
    const m = location.pathname.match(/\/u\/(\d+)(\/|$)/);
    return m ? m[1] : new URLSearchParams(location.search).get("authuser") || "0";
  }

  function authUserQuery() {
    return `authuser=${encodeURIComponent(currentAuthUser())}`;
  }

  function loadHtml(id) {
    pendingHtml = { id, ready: false, html: null };
    frame.src = `${VIEWER_URL}#${encodeURIComponent(id)}`;
    const done = (res) => {
      if (!pendingHtml || pendingHtml.id !== id) return; // 選択が変わった
      pendingHtml.html = res?.ok
        ? res.html
        : `<p style="font:14px sans-serif;color:#5f6368;padding:16px">${escapeHtml(res?.error || "読み込みに失敗しました")}</p>`;
      renderIntoViewer();
    };
    // 拡張の再読み込み直後などで background と通信できない場合もエラー表示にする（読み込み中のまま残さない）
    chrome.runtime
      .sendMessage({ type: "gdp-fetch-html", id, authuser: currentAuthUser() })
      .then(done, (err) => done({ ok: false, error: `読み込みに失敗しました（${err?.message || err}）` }));
  }

  function show(id, name, isHtml) {
    if (currentId !== id) {
      currentId = id;
      setLoading(isHtml ? "html" : "drive");
      if (isHtml) loadHtml(id);
      else frame.src =`https://drive.google.com/file/d/${encodeURIComponent(id)}/preview?${authUserQuery()}`;
      openEl.href = `https://drive.google.com/file/d/${encodeURIComponent(id)}/view?${authUserQuery()}`;
    }
    titleEl.textContent = name;
    titleEl.title = name;
    if (!document.documentElement.classList.contains("gdp-open")) {
      document.documentElement.classList.add("gdp-open");
      notifyResize();
    }
  }

  function hide() {
    if (!document.documentElement.classList.contains("gdp-open")) return;
    document.documentElement.classList.remove("gdp-open");
    currentId = null;
    pendingHtml = null;
    setLoading(null);
    frame.src = "about:blank";
    notifyResize();
  }

  closeEl.addEventListener("click", () => {
    dismissedId = currentId;
    hide();
    scheduleUpdate();
  });

  reopenEl.addEventListener("click", () => {
    dismissedId = null;
    scheduleUpdate();
  });

  // ---------- リサイズ ----------
  resizer.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    panel.classList.add("gdp-resizing");
    const onMove = (ev) => {
      const max = window.innerWidth - 320;
      width = Math.round(Math.min(Math.max(window.innerWidth - ev.clientX, MIN_WIDTH), max));
      applyWidth();
    };
    const onUp = () => {
      panel.classList.remove("gdp-resizing");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      chrome.storage.local.set({ width });
      notifyResize();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });

  // ---------- 選択の検出 ----------
  // 名前の列だけを見る。検索結果などでは「場所」列にもフォルダアイコンが出るため、行全体を見ると誤判定する
  function nameCell(row) {
    return row.querySelector("td, [role=gridcell]") || row;
  }

  function isFolder(row) {
    const label = row.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
    if (FOLDER_LABEL_RE.test(label.trim())) return true;
    return [...nameCell(row).querySelectorAll("svg path")].some((p) =>
      (p.getAttribute("d") || "").startsWith(FOLDER_ICON_PATH_PREFIX)
    );
  }

  const HTML_NAME_RE = /\.x?html?$/i;

  function isHtmlFile(row, name) {
    const label = row.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
    return HTML_NAME_RE.test(name) || /\sHTML(\s|$)/.test(label.trim());
  }

  // ---------- ファイル閲覧ページ ----------
  // /file/d/{id}/view では Drive が HTML をソースとして表示するので、プレビューを全画面で重ねる
  // 例: /file/d/{id}/view, /file/u/1/d/{id}/view
  const VIEW_PATH_RE = /^\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)/;

  function viewPageFile() {
    const m = location.pathname.match(VIEW_PATH_RE);
    if (!m) return null;
    // タイトルは "foo.html - Google ドライブ" の形式
    const name = document.title.replace(/\s+-\s+Google\s*(ドライブ|Drive)\s*$/i, "").trim();
    return { id: m[1], name: name || "(無題)" };
  }

  function updateViewPage(file) {
    const isHtml = enabled && HTML_NAME_RE.test(file.name);
    if (isHtml && file.id !== dismissedId) {
      reopenEl.hidden = true;
      closeEl.title = "閉じて Drive の表示に戻る";
      document.documentElement.classList.add("gdp-fullview");
      show(file.id, file.name, true);
    } else {
      reopenEl.hidden = !isHtml;
      hide();
    }
  }

  function fileName(row) {
    return (row.innerText || "").split("\n")[0].trim() || "(無題)";
  }

  function pickTarget() {
    // リスト表示は [role=row]、グリッド表示も data-id + aria-selected を持つ
    const selected = [...document.querySelectorAll('[data-id][aria-selected="true"]')].filter(
      (el) => el.dataset.id && el.dataset.id !== "_gd"
    );
    if (selected.length === 0) return null;
    // 複数選択時はフォーカス中の項目、なければ最後の項目
    const focused = document.activeElement?.closest?.('[data-id][aria-selected="true"]');
    return focused && selected.includes(focused) ? focused : selected[selected.length - 1];
  }

  function update() {
    const viewFile = viewPageFile();
    if (viewFile) return updateViewPage(viewFile);
    if (!enabled) return hide();
    const row = pickTarget();
    if (!row || isFolder(row)) {
      dismissedId = null;
      return hide();
    }
    const id = row.dataset.id;
    if (id === dismissedId) return;
    dismissedId = null;
    const name = fileName(row);
    show(id, name, isHtmlFile(row, name));
  }

  let scheduled = false;
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  }

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.target === panel || panel.contains(m.target)) continue;
      scheduleUpdate();
      return;
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["aria-selected"],
  });

  // 閲覧ページではタイトル（ファイル名）が後から確定することがあるので見張る
  if (VIEW_PATH_RE.test(location.pathname)) {
    new MutationObserver(scheduleUpdate).observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  // ✕で閉じたファイルでも、もう一度クリックしたら再表示する
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest?.("[data-id][aria-selected]")) {
        dismissedId = null;
        scheduleUpdate();
      }
    },
    true
  );

  // ---------- 設定 ----------
  chrome.storage.local.get({ enabled: true, width: DEFAULT_WIDTH }).then((s) => {
    enabled = s.enabled;
    width = Math.max(s.width, MIN_WIDTH);
    applyWidth();
    update();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.enabled) {
      enabled = changes.enabled.newValue;
      dismissedId = null;
      update();
    }
  });
})();
