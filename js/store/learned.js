// ===== 自動分類的學習紀錄 =====
// 欄位：key（"seller:12345678" 或 "note:午餐"）, categoryId, count, updatedAt
import * as db from "../db.js";

// 全部讀成 Map(key → categoryId)，給 services/classifier.js 使用
export async function asMap() {
  return new Map((await db.getAll("learned")).map((r) => [r.key, r.categoryId]));
}

export async function remember(key, categoryId) {
  const old = await db.get("learned", key);
  return db.put("learned", {
    key,
    categoryId,
    count: old && old.categoryId === categoryId ? old.count + 1 : 1,
    updatedAt: Date.now(),
  });
}

export async function count() {
  return db.count("learned");
}

export async function clear() {
  for (const r of await db.getAll("learned")) await db.remove("learned", r.key);
}
