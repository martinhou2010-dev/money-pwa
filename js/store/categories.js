// ===== 分類 =====
// 欄位：id, type("expense"|"income"), name, icon, order, archived
import * as db from "../db.js";

const DEFAULTS = {
  expense: [["餐飲", "🍱"], ["交通", "🚌"], ["購物", "🛒"], ["娛樂", "🎮"], ["居住", "🏠"], ["醫療", "💊"], ["教育", "📚"], ["其他", "📦"]],
  income: [["薪水", "💼"], ["獎金", "🎁"], ["投資", "📈"], ["其他", "💰"]],
};

// 第一次使用時建立預設分類
export async function ensureDefaults() {
  if ((await db.count("categories")) > 0) return;
  let order = 0;
  for (const type of ["expense", "income"]) {
    for (const [name, icon] of DEFAULTS[type]) {
      await db.put("categories", { type, name, icon, order: order++, archived: false });
    }
  }
}

// 全部（含已刪除），依排序
export async function all() {
  return (await db.getAll("categories")).sort((a, b) => a.order - b.order);
}

// 某類型、未刪除的分類
export async function list(type) {
  return (await all()).filter((c) => c.type === type && !c.archived);
}

// id → 分類 的對照表，顯示紀錄時查詢用
export async function mapById() {
  return new Map((await all()).map((c) => [c.id, c]));
}

export async function save(category) {
  const c = { ...category };
  if (c.id == null) {
    delete c.id;
    const existing = await all();
    c.order = existing.length ? Math.max(...existing.map((x) => x.order)) + 1 : 0;
    c.archived = false;
  }
  return db.put("categories", c);
}

// 「刪除」其實是封存：舊紀錄仍能正常顯示分類名稱
export async function archive(id) {
  const c = await db.get("categories", id);
  if (c) await db.put("categories", { ...c, archived: true });
}

// 交換兩個分類的順序
export async function swap(a, b) {
  await db.put("categories", { ...a, order: b.order });
  await db.put("categories", { ...b, order: a.order });
}
