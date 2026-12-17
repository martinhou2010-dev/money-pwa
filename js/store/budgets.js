// ===== 預算（每月固定套用） =====
// 欄位：key("total" 或 "cat-3"), categoryId(總預算為 null), amount
import * as db from "../db.js";

const keyOf = (categoryId) => (categoryId == null ? "total" : `cat-${categoryId}`);

export function all() {
  return db.getAll("budgets");
}

// 金額為 0 或空白就移除該預算
export async function set(categoryId, amount) {
  const key = keyOf(categoryId);
  if (!amount) return db.remove("budgets", key);
  return db.put("budgets", { key, categoryId: categoryId ?? null, amount });
}
