// ===== 金額工具 =====
// 金額一律用「整數（元）」儲存，避免 0.1 + 0.2 ≠ 0.3 的浮點數誤差

// 1234 → "$1,234"；-50 → "-$50"
export function fmt(n) {
  const v = Math.round(n);
  const s = "$" + Math.abs(v).toLocaleString("zh-TW");
  return v < 0 ? "-" + s : s;
}

// 把輸入框的字串轉成整數；不合法回傳 null
export function parseAmount(text, { allowNegative = false, allowZero = false } = {}) {
  const t = String(text).trim();
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isInteger(n)) return null;
  if (!allowNegative && n < 0) return null;
  if (!allowZero && n === 0) return null;
  return n;
}
