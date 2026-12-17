// ===== 設定（key-value） =====
import * as db from "../db.js";

export async function get(key, defaultValue = null) {
  const row = await db.get("settings", key);
  return row ? row.value : defaultValue;
}

export function set(key, value) {
  return db.put("settings", { key, value });
}
