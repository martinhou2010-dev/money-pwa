// ===== 統計計算（純函式：只吃資料、吐結果，不碰資料庫和畫面，最好測試） =====
import { daysInMonth } from "../utils/date.js";

// 收入、支出、結餘
export function summary(txs) {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}

// 各分類加總，大到小排序 → [{ categoryId, total }]
export function byCategory(txs, type) {
  const map = new Map();
  for (const t of txs) {
    if (t.type !== type) continue;
    map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount);
  }
  return [...map].map(([categoryId, total]) => ({ categoryId, total })).sort((a, b) => b.total - a.total);
}

// 每日加總 → 長度為當月天數的陣列
export function byDay(txs, month, type) {
  const days = new Array(daysInMonth(month)).fill(0);
  for (const t of txs) {
    if (t.type !== type) continue;
    days[Number(t.date.slice(8, 10)) - 1] += t.amount;
  }
  return days;
}

// 依日期分組（新到舊）→ [{ date, items, income, expense }]
export function groupByDay(sortedTxs) {
  const groups = [];
  for (const t of sortedTxs) {
    let g = groups[groups.length - 1];
    if (!g || g.date !== t.date) {
      g = { date: t.date, items: [], income: 0, expense: 0 };
      groups.push(g);
    }
    g.items.push(t);
    g[t.type === "income" ? "income" : "expense"] += t.amount;
  }
  return groups;
}

// 每個帳戶目前餘額 = 初始餘額 + 收入 - 支出
export function accountBalances(accounts, allTxs) {
  const bal = new Map(accounts.map((a) => [a.id, a.initialBalance || 0]));
  for (const t of allTxs) {
    if (!bal.has(t.accountId)) continue;
    bal.set(t.accountId, bal.get(t.accountId) + (t.type === "income" ? t.amount : -t.amount));
  }
  return accounts.map((a) => ({ ...a, balance: bal.get(a.id) }));
}
