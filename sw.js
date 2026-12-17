// ===== Service Worker：離線快取 + 版本更新 =====
// ★ 每次修改任何檔案並發佈時，把版本號改大（例如 1.0.1），手機才會收到更新提示
const VERSION = "1.2.0";
const CACHE_NAME = `money-app-${VERSION}`;

// 離線時需要的所有檔案（新增檔案時記得加進來）
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./css/base.css",
  "./css/themes.css",
  "./css/layout.css",
  "./css/components.css",
  "./js/main.js",
  "./js/router.js",
  "./js/db.js",
  "./js/store/transactions.js",
  "./js/store/categories.js",
  "./js/store/accounts.js",
  "./js/store/budgets.js",
  "./js/store/settings.js",
  "./js/services/stats.js",
  "./js/services/budget.js",
  "./js/services/backup.js",
  "./js/services/einvoice.js",
  "./js/services/classifier.js",
  "./js/services/qr-decoder.js",
  "./js/store/learned.js",
  "./js/components/scanner.js",
  "./js/pages/home.js",
  "./js/pages/list.js",
  "./js/pages/edit.js",
  "./js/pages/report.js",
  "./js/pages/settings.js",
  "./js/pages/settings-categories.js",
  "./js/pages/settings-accounts.js",
  "./js/pages/settings-budgets.js",
  "./js/pages/settings-style.js",
  "./js/components/toast.js",
  "./js/components/modal.js",
  "./js/components/month-picker.js",
  "./js/components/charts.js",
  "./js/components/tx-item.js",
  "./js/components/icon-field.js",
  "./js/utils/date.js",
  "./js/utils/money.js",
  "./js/utils/dom.js",
  "./js/utils/theme.js",
];

// 外部檔案：掃描 QR Code 用的 jsQR（iPhone 需要；網址要和 js/services/qr-decoder.js 一致）
const CDN_FILES = ["https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"];

// 安裝：下載所有檔案存進快取
// 注意：這裡「不」自動 skipWaiting，等使用者在畫面上按「立即更新」才換版
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(FILES);
      // 外部檔案下載失敗不影響安裝（之後第一次掃描時會再下載並快取）
      await Promise.allSettled(CDN_FILES.map((url) => cache.add(url)));
    })
  );
});

// 啟用：刪除舊版本快取
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("money-app-") && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 收到畫面傳來的「立即更新」
self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

// 讀取檔案：快取優先，沒有才上網（所以離線也能開）
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const isCdn = CDN_FILES.includes(req.url);
  if (req.method !== "GET" || (new URL(req.url).origin !== location.origin && !isCdn)) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: !isCdn }).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          // 外部檔案下載成功就存起來，下次離線也能用
          if (isCdn && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
