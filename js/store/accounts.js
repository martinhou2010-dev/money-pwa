// ===== 帳戶 =====
// 欄位：id, name, icon, initialBalance, order, archived
// 餘額不另外存，由 services/stats.js 用「初始餘額 + 所有交易」即時計算
import * as db from "../db.js";

const DEFAULTS = [["現金", "💵"], ["銀行", "🏦"], ["信用卡", "💳"]];

export async function ensureDefaults() {
  if ((await db.count("accounts")) > 0) return;
  let order = 0;
  for (const [name, icon] of DEFAULTS) {
    await db.put("accounts", { name, icon, initialBalance: 0, order: order++, archived: false });
  }
}

export async function all() {
  return (await db.getAll("accounts")).sort((a, b) => a.order - b.order);
}

export async function list() {
  return (await all()).filter((a) => !a.archived);
}

export async function mapById() {
  return new Map((await all()).map((a) => [a.id, a]));
}

export async function save(account) {
  const a = { ...account };
  if (a.id == null) {
    delete a.id;
    const existing = await all();
    a.order = existing.length ? Math.max(...existing.map((x) => x.order)) + 1 : 0;
    a.archived = false;
  }
  return db.put("accounts", a);
}

export async function archive(id) {
  const a = await db.get("accounts", id);
  if (a) await db.put("accounts", { ...a, archived: true });
}
