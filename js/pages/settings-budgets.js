// ===== 預算設定 =====
import * as budgets from "../store/budgets.js";
import * as categories from "../store/categories.js";
import { parseAmount } from "../utils/money.js";
import { esc } from "../utils/dom.js";
import { back } from "../router.js";
import { toast } from "../components/toast.js";

export const hideTabbar = true;

export async function render(el) {
  const [list, cats] = await Promise.all([budgets.all(), categories.list("expense")]);
  const amountOf = (categoryId) => list.find((b) => (b.categoryId ?? null) === categoryId)?.amount ?? "";

  const input = (categoryId) => `
    <input type="number" inputmode="numeric" min="0" step="1" placeholder="不設定"
      data-cat="${categoryId ?? "total"}" value="${amountOf(categoryId)}">`;

  el.innerHTML = `
    <header class="page-header">
      <button type="button" class="icon-btn" data-act="back" aria-label="返回">‹</button>
      <h1>預算設定</h1>
    </header>

    <div class="group-title">每月總預算</div>
    <div class="card form-card">
      <label class="row-field"><span>💰 總預算</span>${input(null)}</label>
    </div>

    <div class="group-title">分類預算（選填）</div>
    <div class="card form-card">
      ${cats.map((c) => `<label class="row-field"><span>${esc(c.icon)} ${esc(c.name)}</span>${input(c.id)}</label>`).join("")}
    </div>

    <button type="button" class="btn btn-primary btn-block" data-act="save">儲存</button>
    <p class="hint-text">預算每月自動套用。使用超過 80% 會顯示黃色，超支顯示紅色。留空代表不設定。</p>`;

  el.querySelector("[data-act=save]").addEventListener("click", async () => {
    const inputs = [...el.querySelectorAll("[data-cat]")];
    const values = [];
    for (const inp of inputs) {
      const text = inp.value.trim();
      const amount = text === "" ? 0 : parseAmount(text, { allowZero: true });
      if (amount == null) {
        inp.focus();
        return toast("預算請輸入 0 以上的整數");
      }
      values.push([inp.dataset.cat === "total" ? null : Number(inp.dataset.cat), amount]);
    }
    for (const [categoryId, amount] of values) await budgets.set(categoryId, amount);
    toast("預算已儲存");
    back("/settings");
  });
}
