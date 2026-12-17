// ===== 帳戶管理 =====
import * as accounts from "../store/accounts.js";
import * as txStore from "../store/transactions.js";
import { accountBalances } from "../services/stats.js";
import { fmt, parseAmount } from "../utils/money.js";
import { esc } from "../utils/dom.js";
import { toast } from "../components/toast.js";
import { openModal, confirmDialog } from "../components/modal.js";
import { nameIconFields, bindNameIconFields, readNameIcon } from "../components/icon-field.js";

export const hideTabbar = true;

export async function render(el) {
  let list = [];

  el.innerHTML = `
    <header class="page-header">
      <button type="button" class="icon-btn" data-act="back" aria-label="返回">‹</button>
      <h1>帳戶管理</h1>
    </header>
    <ul class="card manage-list"></ul>
    <button type="button" class="btn btn-block" data-act="add">＋ 新增帳戶</button>
    <p class="hint-text">餘額 = 初始餘額 + 收入 − 支出。信用卡可把初始餘額設為負數（目前欠款）。</p>`;

  const ul = el.querySelector(".manage-list");

  async function draw() {
    const [accs, txs] = await Promise.all([accounts.list(), txStore.all()]);
    list = accountBalances(accs, txs);
    ul.innerHTML = list.map((a) => `
      <li class="manage-item" data-id="${a.id}">
        <span class="tx-icon">${esc(a.icon)}</span>
        <span class="grow">${esc(a.name)}<br><small class="muted">初始 ${fmt(a.initialBalance || 0)}</small></span>
        <b class="${a.balance < 0 ? "neg" : ""}">${fmt(a.balance)}</b>
        <button type="button" class="link-btn" data-item="edit">編輯</button>
        <button type="button" class="link-btn danger" data-item="delete">刪除</button>
      </li>`).join("");
  }

  async function edit(acc) {
    const ok = await openModal({
      title: acc ? "編輯帳戶" : "新增帳戶",
      body:
        nameIconFields({ name: acc?.name, icon: acc?.icon ?? "💵", nameLabel: "帳戶名稱" }) +
        `<label class="field"><span>初始餘額</span>
          <input name="initial" type="number" inputmode="numeric" step="1" value="${acc?.initialBalance ?? 0}"></label>`,
      okText: "儲存",
      onOpen: (m) => {
        bindNameIconFields(m);
        m.querySelector("[name=name]").focus();
      },
      onOk: async (m) => {
        const { name, icon } = readNameIcon(m);
        const initialBalance = parseAmount(m.querySelector("[name=initial]").value || "0", { allowNegative: true, allowZero: true });
        if (!name) {
          toast("請輸入帳戶名稱");
          return false;
        }
        if (initialBalance == null) {
          toast("初始餘額請輸入整數");
          return false;
        }
        const { balance, ...base } = acc || {}; // 餘額是算出來的，不存進資料庫
        await accounts.save(acc ? { ...base, name, icon, initialBalance } : { name, icon, initialBalance });
      },
    });
    if (ok) {
      toast("已儲存");
      draw();
    }
  }

  el.querySelector("[data-act=add]").addEventListener("click", () => edit(null));

  ul.addEventListener("click", async (e) => {
    const action = e.target.closest("[data-item]")?.dataset.item;
    if (!action) return;
    const acc = list.find((a) => a.id === Number(e.target.closest("[data-id]").dataset.id));
    if (action === "edit") return edit(acc);
    if (action === "delete") {
      if (list.length <= 1) return toast("至少要保留一個帳戶");
      if (!(await confirmDialog(`確定要刪除「${acc.name}」嗎？過去的紀錄會保留。`, { okText: "刪除", danger: true }))) return;
      await accounts.archive(acc.id);
      toast("已刪除");
      draw();
    }
  });

  await draw();
}
