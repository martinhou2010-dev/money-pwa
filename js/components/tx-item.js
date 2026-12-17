// ===== 一筆紀錄的列表項目（首頁、明細共用） =====
import { esc } from "../utils/dom.js";
import { fmt } from "../utils/money.js";
import { shortDate } from "../utils/date.js";
import { go } from "../router.js";

export function txItem(t, categoryMap, accountMap, { showDate = false } = {}) {
  const c = categoryMap.get(t.categoryId) || { icon: "❓", name: "未分類" };
  const a = accountMap.get(t.accountId);
  const meta = [t.invoiceNo ? "🧾" : "", showDate ? shortDate(t.date) : "", a?.name, t.note].filter(Boolean).map(esc).join(" · ");
  const sign = t.type === "income" ? "+" : "-";
  return `
    <li class="tx-item" data-id="${t.id}" role="button" tabindex="0">
      <span class="tx-icon">${esc(c.icon)}</span>
      <div class="tx-info">
        <div class="tx-name">${esc(c.name)}</div>
        ${meta ? `<div class="tx-meta">${meta}</div>` : ""}
      </div>
      <div class="tx-amount ${t.type}">${sign}${fmt(t.amount)}</div>
    </li>`;
}

// 點一筆紀錄 → 進入編輯頁
export function bindTxClicks(container) {
  const open = (e) => {
    const li = e.target.closest(".tx-item");
    if (li) go("/edit", { id: li.dataset.id });
  };
  container.addEventListener("click", open);
  container.addEventListener("keydown", (e) => {
    if (e.key === "Enter") open(e);
  });
}
