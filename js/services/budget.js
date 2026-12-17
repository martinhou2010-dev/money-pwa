// ===== 預算使用狀況 =====
import { summary, byCategory } from "./stats.js";

// level：ok（< 80%）、warn（80%~100%）、over（超支）
export function budgetStatus(budgets, monthTxs, categoryMap) {
  const { expense } = summary(monthTxs);
  const usedByCat = new Map(byCategory(monthTxs, "expense").map((x) => [x.categoryId, x.total]));

  return budgets
    .map((b) => {
      const isTotal = b.categoryId == null;
      const cat = isTotal ? null : categoryMap.get(b.categoryId);
      if (!isTotal && (!cat || cat.archived)) return null; // 分類已刪除就不顯示
      const used = isTotal ? expense : usedByCat.get(b.categoryId) || 0;
      const ratio = b.amount ? used / b.amount : 0;
      return {
        ...b,
        label: isTotal ? "總預算" : `${cat.icon} ${cat.name}`,
        used,
        ratio,
        level: ratio >= 1 ? "over" : ratio >= 0.8 ? "warn" : "ok",
        order: isTotal ? -1 : cat.order,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.order - b.order);
}
