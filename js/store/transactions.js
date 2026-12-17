// ===== 交易紀錄 =====
// 欄位：id, type("expense"|"income"), amount(整數), categoryId, accountId,
//       date("2026-11-26"), note, createdAt, updatedAt
//       掃描發票的紀錄另有：invoiceNo, sellerId, items([{ name, qty, price }])
import * as db from "../db.js";

export function all() {
  return db.getAll("transactions");
}

export function get(id) {
  return db.get("transactions", id);
}

// 某個月份的所有紀錄（用 date 索引查詢，資料多也很快）
export function byMonth(month) {
  return db.getRange("transactions", "date", `${month}-01`, `${month}-31`);
}

// 這張發票是否已經記過
export function findByInvoice(invoiceNo) {
  return db.findOne("transactions", "invoiceNo", invoiceNo);
}

export async function save(record) {
  const t = { ...record };
  const now = Date.now();
  if (t.id == null) {
    delete t.id;
    t.createdAt = now;
  }
  t.updatedAt = now;
  return db.put("transactions", t);
}

export function remove(id) {
  return db.remove("transactions", id);
}

// 新的在前：先比日期，同一天再比建立時間
export function sortDesc(list) {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
}
