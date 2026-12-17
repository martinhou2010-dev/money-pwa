// ===== 報表：分類圓餅圖、排行、每日長條圖 =====
import * as txStore from "../store/transactions.js";
import * as categories from "../store/categories.js";
import { byCategory, byDay } from "../services/stats.js";
import { thisMonth, today, daysInMonth } from "../utils/date.js";
import { fmt } from "../utils/money.js";
import { esc } from "../utils/dom.js";
import { setParams, go } from "../router.js";
import { monthPicker } from "../components/month-picker.js";
import { donutChart, barChart, chartPalette } from "../components/charts.js";

export async function render(el, params) {
  let month = params.month || thisMonth();
  let type = params.type === "income" ? "income" : "expense";
  const catMap = await categories.mapById();

  el.innerHTML = `
    <header class="page-header"><h1>報表</h1></header>
    <div data-slot="month"></div>
    <div class="segmented">
      <button type="button" data-type="expense">支出</button>
      <button type="button" data-type="income">收入</button>
    </div>
    <div data-slot="content"></div>`;

  const content = el.querySelector("[data-slot=content]");

  el.querySelector("[data-slot=month]").replaceWith(
    monthPicker(month, async (m) => {
      month = m;
      setParams({ month, type });
      await draw();
    })
  );

  el.querySelector(".segmented").addEventListener("click", async (e) => {
    const t = e.target.closest("[data-type]")?.dataset.type;
    if (!t || t === type) return;
    type = t;
    setParams({ month, type });
    await draw();
  });

  // 點排行中的分類 → 跳到明細（用月份篩選）
  content.addEventListener("click", (e) => {
    if (e.target.closest(".rank-item")) go("/list", { month });
  });

  async function draw() {
    el.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("active", b.dataset.type === type));
    const txs = await txStore.byMonth(month);
    const ranks = byCategory(txs, type);
    const total = ranks.reduce((s, r) => s + r.total, 0);
    const label = type === "income" ? "收入" : "支出";

    if (!total) {
      content.innerHTML = `<div class="empty card">這個月沒有${label}紀錄</div>`;
      return;
    }

    // 當月已過天數（本月算到今天，過去月份算整月）
    const elapsed = month === thisMonth() ? Number(today().slice(8)) : daysInMonth(month);
    const daily = byDay(txs, month, type);
    const palette = chartPalette();
    const items = ranks.map((r, i) => ({ ...r, color: palette[i % palette.length], cat: catMap.get(r.categoryId) }));
    const color = type === "income" ? "var(--income)" : "var(--primary)";

    content.innerHTML = `
      <section class="card">
        <div class="donut-wrap">${donutChart(items.map((i) => ({ value: i.total, color: i.color })), { centerTop: `總${label}`, centerBottom: fmt(total) })}</div>
        <ul class="rank-list">
          ${items.map((i) => {
            const pct = (i.total / total) * 100;
            return `
              <li class="rank-item">
                <span class="dot" style="background:${i.color}"></span>
                <span class="rank-name">${esc(i.cat?.icon ?? "❓")} ${esc(i.cat?.name ?? "未分類")}</span>
                <span class="rank-pct">${pct.toFixed(1)}%</span>
                <b class="rank-amount">${fmt(i.total)}</b>
                <div class="rank-bar"><div style="width:${pct}%;background:${i.color}"></div></div>
              </li>`;
          }).join("")}
        </ul>
      </section>

      <section class="card">
        <div class="card-head"><span>每日${label}</span><span class="muted">平均每日 ${fmt(total / Math.max(elapsed, 1))}</span></div>
        ${barChart(daily, { color, highlight: daily.indexOf(Math.max(...daily)) })}
        <div class="muted small center">最高：${daily.indexOf(Math.max(...daily)) + 1} 日 ${fmt(Math.max(...daily))}</div>
      </section>`;
  }

  await draw();
}
