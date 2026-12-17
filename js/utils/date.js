// ===== 日期工具 =====
// 一律使用「本地時間」。不要用 toISOString()，它是 UTC，台灣早上 8 點前會變成昨天。

const pad = (n) => String(n).padStart(2, "0");
const WEEKDAYS = "日一二三四五六";

// "2026-11-26"
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "2026-11"
export function thisMonth() {
  return today().slice(0, 7);
}

// shiftMonth("2026-01", -1) → "2025-12"
export function shiftMonth(month, n) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

// "2026 年 11 月"
export function monthLabel(month) {
  const [y, m] = month.split("-");
  return `${y} 年 ${Number(m)} 月`;
}

export function daysInMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

// "11/26（週四）"，今天和昨天會特別標示
export function dayLabel(date) {
  const [y, m, d] = date.split("-").map(Number);
  const w = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  const base = `${m}/${d}（週${w}）`;
  if (date === today()) return `今天 · ${base}`;
  const yd = new Date();
  yd.setDate(yd.getDate() - 1);
  if (date === `${yd.getFullYear()}-${pad(yd.getMonth() + 1)}-${pad(yd.getDate())}`) return `昨天 · ${base}`;
  return base;
}

// "11/26"
export function shortDate(date) {
  const [, m, d] = date.split("-").map(Number);
  return `${m}/${d}`;
}

// 時間戳記 → "2026/11/26 14:05"
export function formatDateTime(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
