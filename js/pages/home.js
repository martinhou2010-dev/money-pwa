// ===== 首頁：本月總覽、預算、帳戶、最近紀錄 =====
import * as txStore from "../store/transactions.js";
import * as categories from "../store/categories.js";
import * as accounts from "../store/accounts.js";
import * as budgets from "../store/budgets.js";
import { summary, accountBalances } from "../services/stats.js";
import { budgetStatus } from "../services/budget.js";
import { thisMonth, monthLabel } from "../utils/date.js";
import { fmt } from "../utils/money.js";
import { esc } from "../utils/dom.js";
import { txItem, bindTxClicks } from "../components/tx-item.js";

export async function render(el) {
  const month = thisMonth();
  const [monthTxs, allTxs, catMap, accList, accMap, budgetList] = await Promise.all([
    txStore.byMonth(month), txStore.all(), categories.mapById(), accounts.list(), accounts.mapById(), budgets.all(),
  ]);

  const s = summary(monthTxs);
  const budgetRows = budgetStatus(budgetList, monthTxs, catMap);
  const balances = accountBalances(accList, allTxs);
  const recent = txStore.sortDesc(allTxs).slice(0, 5);

  el.innerHTML = `
    <header class="page-header">
      <h1>記帳本</h1>
      <div class="header-actions">
        <a class="header-btn icon-only" href="#/settings/style" aria-label="切換風格" title="風格與外觀">🎨</a>
        <a class="header-btn" href="#/edit?scan=1">📷 掃描發票</a>
      </div>
    </header>

    <section class="summary-card">
      <div class="summary-month">${monthLabel(month)}</div>
      <div class="summary-label">本月支出</div>
      <div class="summary-main">${fmt(s.expense)}</div>
      <div class="summary-row">
        <div><span>收入</span><b>${fmt(s.income)}</b></div>
        <div><span>結餘</span><b>${fmt(s.balance)}</b></div>
      </div>
    </section>

    ${budgetRows.length
      ? `<section class="card">
           <div class="card-head"><span>本月預算</span><a href="#/settings/budgets">調整</a></div>
           ${budgetRows.map(budgetBar).join("")}
         </section>`
      : `<a class="card card-link" href="#/settings/budgets">🎯 設定每月預算，控制花費 <span class="chev">›</span></a>`}

    <section class="card">
      <div class="card-head"><span>帳戶餘額</span><a href="#/settings/accounts">管理</a></div>
      <div class="account-grid">
        ${balances.map((a) => `
          <div class="account-chip">
            <span class="account-name">${esc(a.icon)} ${esc(a.name)}</span>
            <b class="${a.balance < 0 ? "neg" : ""}">${fmt(a.balance)}</b>
          </div>`).join("")}
      </div>
    </section>

    <section>
      <div class="section-head"><span>最近紀錄</span>${recent.length ? '<a href="#/list">查看全部 ›</a>' : ""}</div>
      ${recent.length
        ? `<ul class="tx-list card">${recent.map((t) => txItem(t, catMap, accMap, { showDate: true })).join("")}</ul>`
        : `<div class="empty card">還沒有紀錄<br>點下方「＋」記下第一筆吧！</div>`}
    </section>`;

  bindTxClicks(el);
}

function budgetBar(b) {
  const pct = Math.min(b.ratio, 1) * 100;
  const left = b.amount - b.used;
  return `
    <div class="budget">
      <div class="budget-head">
        <span>${esc(b.label)}</span>
        <span class="budget-left ${b.level}">${left >= 0 ? `剩 ${fmt(left)}` : `超支 ${fmt(-left)}`}</span>
      </div>
      <div class="progress"><div class="progress-bar ${b.level}" style="width:${pct}%"></div></div>
      <div class="budget-sub">${fmt(b.used)} / ${fmt(b.amount)}（${Math.round(b.ratio * 100)}%）</div>
    </div>`;
}
