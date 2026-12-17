// ===== 記一筆 / 編輯紀錄 =====
// #/edit → 新增；#/edit?id=12 → 編輯；#/edit?scan=1 → 一進來就打開發票掃描
import * as txStore from "../store/transactions.js";
import * as categories from "../store/categories.js";
import * as accounts from "../store/accounts.js";
import * as settings from "../store/settings.js";
import * as learned from "../store/learned.js";
import { parseInvoice, summarizeItems } from "../services/einvoice.js";
import { classify, learningKeys } from "../services/classifier.js";
import { today, shortDate } from "../utils/date.js";
import { parseAmount, fmt } from "../utils/money.js";
import { esc } from "../utils/dom.js";
import { back } from "../router.js";
import { toast } from "../components/toast.js";
import { confirmDialog } from "../components/modal.js";
import { scanInvoice } from "../components/scanner.js";

export const hideTabbar = true;

export async function render(el, params) {
  const id = params.id ? Number(params.id) : null;
  const existing = id ? await txStore.get(id) : null;
  if (id && !existing) {
    el.innerHTML = `<header class="page-header"><button type="button" class="icon-btn" data-act="back">‹</button><h1>找不到紀錄</h1></header>
      <div class="empty card">這筆紀錄可能已被刪除</div>`;
    return;
  }

  const [allCats, allAccs, lastAccountId, learnedMap] = await Promise.all([
    categories.all(), accounts.all(), settings.get("lastAccountId"), learned.asMap(),
  ]);

  // t：目前表單的狀態
  const t = existing
    ? { ...existing }
    : { type: params.type === "income" ? "income" : "expense", categoryId: null, accountId: lastAccountId, date: params.date || today(), note: "" };

  let userPickedCategory = !!existing; // 使用者自己點過分類，就不再自動改
  let autoHint = "";

  // 已刪除的分類/帳戶不顯示，但如果是這筆紀錄原本用的就保留
  const catsOf = (type) => allCats.filter((c) => c.type === type && (!c.archived || c.id === t.categoryId));
  const accs = allAccs.filter((a) => !a.archived || a.id === t.accountId);
  if (!accs.some((a) => a.id === t.accountId)) t.accountId = accs[0]?.id ?? null;

  el.innerHTML = `
    <header class="page-header">
      <button type="button" class="icon-btn" data-act="back" aria-label="返回">‹</button>
      <h1>${existing ? "編輯紀錄" : "記一筆"}</h1>
      ${existing ? "" : `<button type="button" class="header-btn" data-act="scan">📷 掃描發票</button>`}
    </header>

    <form class="edit-form" novalidate>
      <div class="segmented big">
        <button type="button" data-type="expense">支出</button>
        <button type="button" data-type="income">收入</button>
      </div>

      <label class="amount-field">
        <span>$</span>
        <input name="amount" type="number" inputmode="numeric" placeholder="0" min="1" step="1"
          value="${existing ? existing.amount : ""}" aria-label="金額">
      </label>

      <div class="field-label">分類 <span class="auto-hint"></span></div>
      <div class="category-grid"></div>

      <div class="card form-card">
        <label class="row-field"><span>帳戶</span>
          <select name="account">
            ${accs.map((a) => `<option value="${a.id}" ${a.id === t.accountId ? "selected" : ""}>${esc(a.icon)} ${esc(a.name)}</option>`).join("")}
          </select>
        </label>
        <label class="row-field"><span>日期</span><input name="date" type="date" value="${t.date}" required></label>
        <label class="row-field"><span>備註</span><input name="note" type="text" maxlength="100" placeholder="可不填，例如：午餐" value="${esc(t.note)}" autocomplete="off"></label>
      </div>

      <div data-slot="invoice"></div>

      <button type="submit" class="btn btn-primary btn-block">儲存</button>
      ${existing ? `<button type="button" class="btn btn-danger-text btn-block" data-act="delete">刪除這筆紀錄</button>` : ""}
    </form>`;

  const form = el.querySelector("form");
  const grid = el.querySelector(".category-grid");
  const hintEl = el.querySelector(".auto-hint");
  const f = form.elements;

  function drawType() {
    form.classList.toggle("is-income", t.type === "income");
    el.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("active", b.dataset.type === t.type));
    const cats = catsOf(t.type);
    if (!cats.some((c) => c.id === t.categoryId)) t.categoryId = cats[0]?.id ?? null;
    grid.innerHTML =
      cats.map((c) => `
        <button type="button" class="cat-btn ${c.id === t.categoryId ? "active" : ""}" data-cat="${c.id}">
          <span class="cat-icon">${esc(c.icon)}</span><span class="cat-name">${esc(c.name)}</span>
        </button>`).join("") +
      `<a class="cat-btn cat-manage" href="#/settings/categories?type=${t.type}"><span class="cat-icon">⚙️</span><span class="cat-name">管理</span></a>`;
    hintEl.textContent = autoHint;
  }

  // 發票資訊卡（品項明細）
  function drawInvoice() {
    const slot = el.querySelector("[data-slot=invoice]");
    if (!t.invoiceNo) return (slot.innerHTML = "");
    const items = t.items || [];
    slot.innerHTML = `
      <div class="card invoice-card">
        <div class="card-head"><span>🧾 發票 ${esc(t.invoiceNo)}</span><span class="muted small">${items.length} 項</span></div>
        ${items.length
          ? `<ul class="invoice-items">${items.map((i) => `
              <li><span class="grow">${esc(i.name)}</span><span class="muted">×${i.qty}</span><b>${fmt(i.price * i.qty)}</b></li>`).join("")}</ul>`
          : `<div class="muted small">這張發票沒有附品項明細</div>`}
        ${t.sellerId ? `<div class="muted small">賣方統編 ${esc(t.sellerId)}</div>` : ""}
      </div>`;
  }

  // 自動分類：依店家、品項、備註判斷
  function autoClassify() {
    if (userPickedCategory) return;
    const result = classify(
      { sellerId: t.sellerId, items: t.items || [], note: f.note.value },
      { categories: catsOf(t.type).filter((c) => !c.archived), learned: learnedMap }
    );
    if (!result.categoryId) {
      autoHint = "";
    } else {
      t.categoryId = result.categoryId;
      autoHint = {
        seller: "🤖 依這家店上次的分類",
        note: "🤖 依這段備註上次的分類",
        keyword: `🤖 依「${result.word}」自動分類`,
      }[result.reason];
    }
    drawType();
  }

  // 掃描發票 → 填入表單
  async function startScan() {
    const scanned = await scanInvoice();
    if (!scanned) return;
    const inv = parseInvoice(scanned.left, scanned.right);
    if (!inv) return toast("無法辨識這張發票，請改用手動輸入");

    const dup = await txStore.findByInvoice(inv.invoiceNo);
    if (dup) {
      const again = await confirmDialog(
        `這張發票（${inv.invoiceNo}）已在 ${shortDate(dup.date)} 記過 ${fmt(dup.amount)}，確定要再記一次嗎？`,
        { title: "發票重複", okText: "仍要記帳" }
      );
      if (!again) return;
    }

    t.type = "expense";
    t.invoiceNo = inv.invoiceNo;
    t.sellerId = inv.sellerId;
    t.items = inv.items;
    f.amount.value = inv.amount;
    f.date.value = inv.date;
    f.note.value = summarizeItems(inv);
    userPickedCategory = false;
    autoClassify();
    drawInvoice();
    toast(`已讀取發票 ${fmt(inv.amount)}${inv.items.length ? `，共 ${inv.items.length} 項` : ""}`);
  }

  el.querySelector("[data-act=scan]")?.addEventListener("click", startScan);

  el.querySelector(".segmented").addEventListener("click", (e) => {
    const type = e.target.closest("[data-type]")?.dataset.type;
    if (!type || type === t.type) return;
    t.type = type;
    autoHint = "";
    drawType();
    autoClassify();
  });

  grid.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    t.categoryId = Number(b.dataset.cat);
    userPickedCategory = true;
    autoHint = "";
    hintEl.textContent = "";
    grid.querySelectorAll(".cat-btn").forEach((x) => x.classList.toggle("active", x === b));
  });

  // 手動輸入備註時也自動分類（停止打字 0.3 秒後判斷）
  let noteTimer = null;
  f.note.addEventListener("input", () => {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      if (!t.invoiceNo) autoClassify();
    }, 300);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const amount = parseAmount(f.amount.value);
    if (amount == null) {
      toast("請輸入大於 0 的整數金額");
      f.amount.focus();
      return;
    }
    if (!t.categoryId) return toast("請先選擇分類");
    if (!f.date.value) return toast("請選擇日期");

    const accountId = f.account.value ? Number(f.account.value) : null;
    const record = { ...t, amount, accountId, date: f.date.value, note: f.note.value.trim() };
    await txStore.save(record);
    if (accountId) await settings.set("lastAccountId", accountId);

    // 記住這次的分類，下次自動套用
    for (const key of learningKeys(record)) await learned.remember(key, record.categoryId);

    toast(existing ? "已更新" : `已新增 ${t.type === "income" ? "收入" : "支出"} $${amount.toLocaleString()}`);
    back("/home");
  });

  el.querySelector("[data-act=delete]")?.addEventListener("click", async () => {
    if (!(await confirmDialog("確定要刪除這筆紀錄嗎？", { okText: "刪除", danger: true }))) return;
    await txStore.remove(existing.id);
    toast("已刪除");
    back("/home");
  });

  drawType();
  drawInvoice();
  if (!existing && params.scan === "1") setTimeout(startScan, 50);
  else if (!existing) setTimeout(() => f.amount.focus(), 50);
}
