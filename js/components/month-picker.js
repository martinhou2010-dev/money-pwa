// ===== 月份切換：‹ 2026 年 11 月 › =====
import { monthLabel, shiftMonth, thisMonth } from "../utils/date.js";

export function monthPicker(month, onChange) {
  const el = document.createElement("div");
  el.className = "month-picker";

  const draw = () => {
    el.innerHTML = `
      <button type="button" class="icon-btn" data-shift="-1" aria-label="上個月">‹</button>
      <button type="button" class="month-label" data-shift="0" title="回到本月">${monthLabel(month)}</button>
      <button type="button" class="icon-btn" data-shift="1" aria-label="下個月">›</button>`;
  };

  el.addEventListener("click", (e) => {
    const shift = e.target.closest("[data-shift]")?.dataset.shift;
    if (shift == null) return;
    const next = shift === "0" ? thisMonth() : shiftMonth(month, Number(shift));
    if (next === month) return;
    month = next;
    draw();
    onChange(month);
  });

  draw();
  return el;
}
