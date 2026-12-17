// ===== 明細：依月份瀏覽、搜尋、篩選 =====
import * as txStore from "../store/transactions.js";
import * as categories from "../store/categories.js";
import * as accounts from "../store/accounts.js";
import { summary, groupByDay } from "../services/stats.js";
import { thisMonth, dayLabel } from "../utils/date.js";
import { fmt } from "../utils/money.js";
import { esc } from "../utils/dom.js";
import { setParams } from "../router.js";
import { monthPicker } from "../components/month-picker.js";
import { txItem, bindTxClicks } from "../components/tx-item.js";

const TYPES = [["all", "全部"], ["expense", "支出"], ["income", "收入"]];

export async function render(el, params) {
  let month = params.month || thisMonth();
  const state = { type: "all", keyword: "", categoryId: "" };
  let monthTxs = [];

  const [catMap, accMap] = await Promise.all([categories.mapById(), accounts.mapById()]);

  el.innerHTML = `
    <header class="page-header"><h1>明細</h1></header>
    <div data-slot="month"></div>
    <div class="filters">
      <div class="segmented">
        ${TYPES.map(([v, label]) => `<button type="button" data-type="${v}">${label}</button>`).join("")}
      </div>
      <div class="filter-row">
        <input type="search" placeholder="🔍 搜尋備註、分類、品項" data-role="keyword" autocomplete="off">
        <select data-role="category"></select>
      </div>
    </div>
    <div class="list-summary"></div>
    <div data-slot="results"></div>`;

  const results = el.querySelector("[data-slot=results]");
  const catSelect = el.querySelector("[data-role=category]");

  el.querySelector("[data-slot=month]").replaceWith(
    monthPicker(month, async (m) => {
      month = m;
      setParams({ month });
      await load();
    })
  );

  el.querySelector(".segmented").addEventListener("click", (e) => {
    const type = e.target.closest("[data-type]")?.dataset.type;
    if (!type) return;
    state.type = type;
    state.categoryId = "";
    drawCategoryOptions();
    draw();
  });
  el.querySelector("[data-role=keyword]").addEventListener("input", (e) => {
    state.keyword = e.target.value.trim().toLowerCase();
    draw();
  });
  catSelect.addEventListener("change", () => {
    state.categoryId = catSelect.value;
    draw();
  });
  bindTxClicks(results);

  function drawCategoryOptions() {
    const cats = [...catMap.values()].filter((c) => !c.archived && (state.type === "all" || c.type === state.type));
    catSelect.innerHTML =
      `<option value="">所有分類</option>` +
      cats.map((c) => `<option value="${c.id}">${esc(c.icon)} ${esc(c.name)}${state.type === "all" ? (c.type === "income" ? "（收入）" : "") : ""}</option>`).join("");
    catSelect.value = state.categoryId;
  }

  async function load() {
    monthTxs = await txStore.byMonth(month);
    draw();
  }

  function draw() {
    el.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("active", b.dataset.type === state.type));

    const filtered = monthTxs.filter((t) => {
      if (state.type !== "all" && t.type !== state.type) return false;
      if (state.categoryId && t.categoryId !== Number(state.categoryId)) return false;
      if (state.keyword) {
        const items = (t.items || []).map((i) => i.name).join(" ");
        const text = `${t.note} ${catMap.get(t.categoryId)?.name ?? ""} ${items} ${t.invoiceNo ?? ""}`.toLowerCase();
        if (!text.includes(state.keyword)) return false;
      }
      return true;
    });

    const s = summary(filtered);
    el.querySelector(".list-summary").innerHTML = `
      <span>${filtered.length} 筆</span>
      <span>支出 <b class="expense">${fmt(s.expense)}</b></span>
      <span>收入 <b class="income">${fmt(s.income)}</b></span>`;

    const groups = groupByDay(txStore.sortDesc(filtered));
    results.innerHTML = groups.length
      ? groups.map((g) => `
          <section class="day-group">
            <div class="day-head">
              <span>${dayLabel(g.date)}</span>
              <span>${g.expense ? `支出 ${fmt(g.expense)}` : ""}${g.expense && g.income ? " · " : ""}${g.income ? `收入 ${fmt(g.income)}` : ""}</span>
            </div>
            <ul class="tx-list card">${g.items.map((t) => txItem(t, catMap, accMap)).join("")}</ul>
          </section>`).join("")
      : `<div class="empty card">${monthTxs.length ? "沒有符合條件的紀錄" : "這個月還沒有紀錄"}</div>`;
  }

  drawCategoryOptions();
  await load();
}
