// ===== 程式進入點 =====
import { openDB } from "./db.js";
import * as categories from "./store/categories.js";
import * as accounts from "./store/accounts.js";
import * as settings from "./store/settings.js";
import * as router from "./router.js";
import { applyAppearance, DEFAULT_STYLE, DEFAULT_THEME } from "./utils/theme.js";
import { toast } from "./components/toast.js";

import * as home from "./pages/home.js";
import * as list from "./pages/list.js";
import * as edit from "./pages/edit.js";
import * as report from "./pages/report.js";
import * as settingsPage from "./pages/settings.js";
import * as settingsCategories from "./pages/settings-categories.js";
import * as settingsAccounts from "./pages/settings-accounts.js";
import * as settingsBudgets from "./pages/settings-budgets.js";
import * as settingsStyle from "./pages/settings-style.js";

async function init() {
  // 1. 開資料庫，第一次使用時建立預設資料
  await openDB();
  await categories.ensureDefaults();
  await accounts.ensureDefaults();

  // 2. 套用風格與明暗主題
  const syncAppearance = async () => {
    const [style, theme] = await Promise.all([
      settings.get("style", DEFAULT_STYLE),
      settings.get("theme", DEFAULT_THEME),
    ]);
    applyAppearance(style, theme);
  };
  await syncAppearance();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncAppearance);

  // 3. 註冊頁面
  router.register("/home", home);
  router.register("/list", list);
  router.register("/edit", edit);
  router.register("/report", report);
  router.register("/settings", settingsPage);
  router.register("/settings/categories", settingsCategories);
  router.register("/settings/accounts", settingsAccounts);
  router.register("/settings/budgets", settingsBudgets);
  router.register("/settings/style", settingsStyle);

  // 所有頁面的「‹ 返回」按鈕統一處理
  document.addEventListener("click", (e) => {
    if (e.target.closest('[data-act="back"]')) router.back();
  });

  router.start();
  registerServiceWorker();
}

// Service Worker：離線快取 + 新版本提示
async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const hadController = !!navigator.serviceWorker.controller; // 第一次安裝時為 false
    const reg = await navigator.serviceWorker.register("./sw.js");

    const promptUpdate = (worker) =>
      toast("有新版本可以使用", { actionText: "立即更新", duration: 0, onAction: () => worker.postMessage("skipWaiting") });

    if (reg.waiting && hadController) promptUpdate(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) promptUpdate(worker);
      });
    });

    // 新版接手後重新整理一次
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloading) return;
      reloading = true;
      location.reload();
    });
  } catch (err) {
    console.warn("Service Worker 註冊失敗（需透過 https 或 localhost 開啟）", err);
  }
}

init().catch((err) => {
  console.error(err);
  document.getElementById("view").innerHTML = `<div class="empty">App 啟動失敗：${err.message}<br>請確認瀏覽器沒有使用無痕模式。</div>`;
});
