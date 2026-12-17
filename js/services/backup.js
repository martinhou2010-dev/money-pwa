// ===== 備份：匯出 / 匯入 =====
import * as db from "../db.js";
import * as settings from "../store/settings.js";
import * as txStore from "../store/transactions.js";
import * as categories from "../store/categories.js";
import * as accounts from "../store/accounts.js";
import { today } from "../utils/date.js";
import { download } from "../utils/dom.js";

const APP_ID = "money-app";

// 完整備份（JSON）：所有資料表原封不動匯出，可用來還原
export async function exportJSON() {
  const data = { app: APP_ID, format: 1, exportedAt: new Date().toISOString() };
  for (const name of db.STORES) data[name] = await db.getAll(name);
  download(`記帳備份-${today()}.json`, JSON.stringify(data, null, 2), "application/json");
  await settings.set("lastBackupAt", Date.now());
}

// 從 JSON 還原（會覆蓋目前所有資料）
export async function importJSON(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("檔案格式錯誤，無法讀取");
  }
  if (data.app !== APP_ID || !Array.isArray(data.transactions)) {
    throw new Error("這不是記帳本的備份檔");
  }
  await db.replaceAll(data);
  // 備份檔若缺分類或帳戶，補上預設值
  await categories.ensureDefaults();
  await accounts.ensureDefaults();
}

// CSV：給 Excel / Google 試算表看，只能匯出不能還原
export async function exportCSV() {
  const [txs, cats, accs] = await Promise.all([txStore.all(), categories.mapById(), accounts.mapById()]);
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["日期", "類型", "分類", "帳戶", "金額", "備註", "發票號碼", "品項"]];
  for (const t of txStore.sortDesc(txs)) {
    rows.push([
      t.date,
      t.type === "income" ? "收入" : "支出",
      cats.get(t.categoryId)?.name ?? "",
      accs.get(t.accountId)?.name ?? "",
      t.amount,
      t.note,
      t.invoiceNo ?? "",
      (t.items || []).map((i) => `${i.name}x${i.qty}`).join("、"),
    ]);
  }
  // 開頭加 BOM（﻿），Excel 才會用 UTF-8 正確顯示中文
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  download(`記帳明細-${today()}.csv`, csv, "text/csv;charset=utf-8");
}
