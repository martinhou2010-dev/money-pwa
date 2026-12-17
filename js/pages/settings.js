// ===== 設定首頁 =====
import * as db from "../db.js";
import * as settings from "../store/settings.js";
import * as txStore from "../store/transactions.js";
import * as learned from "../store/learned.js";
import { exportJSON, importJSON, exportCSV } from "../services/backup.js";
import { formatDateTime } from "../utils/date.js";
import { DEFAULT_STYLE, DEFAULT_THEME, THEME_LABELS, getStyleMeta } from "../utils/theme.js";
import { esc } from "../utils/dom.js";
import { toast } from "../components/toast.js";
import { confirmDialog } from "../components/modal.js";

export async function render(el) {
  const [style, theme, lastBackupAt, txs, version, learnedCount] = await Promise.all([
    settings.get("style", DEFAULT_STYLE),
    settings.get("theme", DEFAULT_THEME),
    settings.get("lastBackupAt"),
    txStore.all(),
    appVersion(),
    learned.count(),
  ]);
  const styleMeta = getStyleMeta(style);
  const themeLabel = THEME_LABELS[theme] || "跟隨系統";

  el.innerHTML = `
    <header class="page-header"><h1>設定</h1></header>

    <div class="group-title">管理</div>
    <div class="card menu">
      <a class="menu-item" href="#/settings/categories"><span>🏷️ 分類管理</span><span class="chev">›</span></a>
      <a class="menu-item" href="#/settings/accounts"><span>💳 帳戶管理</span><span class="chev">›</span></a>
      <a class="menu-item" href="#/settings/budgets"><span>🎯 預算設定</span><span class="chev">›</span></a>
    </div>

    <div class="group-title">自動分類</div>
    <div class="card menu">
      <button type="button" class="menu-item" data-act="reset-learned">
        <span>🤖 重設自動分類記憶</span><span class="muted small">已記住 ${learnedCount} 筆</span>
      </button>
    </div>
    <p class="hint-text">App 會記住你對每家店（依發票統編）和每段備註選的分類，下次自動套用。分類亂掉時可以重設。</p>

    <div class="group-title">外觀</div>
    <div class="card menu">
      <a class="menu-item" href="#/settings/style">
        <span>🎨 風格與外觀</span>
        <span class="menu-val">${esc(styleMeta.icon)} ${esc(styleMeta.name)} · ${esc(themeLabel)} <span class="chev">›</span></span>
      </a>
    </div>

    <div class="group-title">資料備份</div>
    <div class="card menu">
      <button type="button" class="menu-item" data-act="export-json"><span>💾 匯出完整備份（JSON）</span><span class="chev">›</span></button>
      <button type="button" class="menu-item" data-act="import-json"><span>📥 從備份檔還原</span><span class="chev">›</span></button>
      <button type="button" class="menu-item" data-act="export-csv"><span>📄 匯出明細（CSV，Excel 可開）</span><span class="chev">›</span></button>
    </div>
    <p class="hint-text">
      共 ${txs.length} 筆紀錄 · 上次備份：${lastBackupAt ? formatDateTime(lastBackupAt) : "<b class='warn-text'>從未備份</b>"}<br>
      資料只存在這支手機的瀏覽器裡，換手機或刪除 App 前請先備份。
    </p>

    <div class="group-title">其他</div>
    <div class="card menu">
      <button type="button" class="menu-item danger" data-act="clear"><span>🗑️ 清除所有資料</span></button>
    </div>
    <p class="hint-text center">我的記帳本 ${version}</p>

    <input type="file" accept="application/json,.json" hidden data-role="file">`;

  const fileInput = el.querySelector("[data-role=file]");
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    const ok = await confirmDialog("還原會「覆蓋」目前手機上的所有資料，確定要繼續嗎？", { title: "從備份還原", okText: "還原", danger: true });
    if (!ok) return;
    try {
      await importJSON(file);
      try {
        localStorage.removeItem("money-pwa-style");
        localStorage.removeItem("money-pwa-theme");
      } catch {}
      toast("還原完成");
      setTimeout(() => location.reload(), 600);
    } catch (err) {
      toast(err.message);
    }
  });

  el.addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "export-json") {
      await exportJSON();
      toast("備份檔已下載");
      setTimeout(() => render(el), 300); // 更新「上次備份」時間
    } else if (act === "import-json") {
      fileInput.click();
    } else if (act === "export-csv") {
      await exportCSV();
      toast("CSV 已下載");
    } else if (act === "reset-learned") {
      if (!(await confirmDialog("忘記所有店家與備註的分類記憶？記帳紀錄不受影響。", { okText: "重設" }))) return;
      await learned.clear();
      toast("已重設");
      render(el);
    } else if (act === "clear") {
      const ok = await confirmDialog("所有紀錄、分類、帳戶、預算都會被刪除，而且無法復原。建議先匯出備份。", {
        title: "清除所有資料", okText: "全部清除", danger: true,
      });
      if (!ok) return;
      await db.clearAll();
      try {
        localStorage.removeItem("money-pwa-style");
        localStorage.removeItem("money-pwa-theme");
      } catch {}
      location.hash = "#/home";
      location.reload(); // 重新啟動時會自動建立預設分類和帳戶
    }
  });
}

// 從快取名稱讀出版本號（版本號只需要在 sw.js 維護一處）
async function appVersion() {
  if (!("caches" in window)) return "";
  try {
    const key = (await caches.keys()).find((k) => k.startsWith("money-app-"));
    return key ? key.replace("money-app-", "") : "開發模式";
  } catch {
    return "";
  }
}
