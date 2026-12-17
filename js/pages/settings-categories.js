// ===== 分類管理 =====
import * as categories from "../store/categories.js";
import { esc } from "../utils/dom.js";
import { setParams } from "../router.js";
import { toast } from "../components/toast.js";
import { openModal, confirmDialog } from "../components/modal.js";
import { nameIconFields, bindNameIconFields, readNameIcon } from "../components/icon-field.js";

export const hideTabbar = true;

export async function render(el, params) {
  let type = params.type === "income" ? "income" : "expense";
  let list = [];

  el.innerHTML = `
    <header class="page-header">
      <button type="button" class="icon-btn" data-act="back" aria-label="返回">‹</button>
      <h1>分類管理</h1>
    </header>
    <div class="segmented">
      <button type="button" data-type="expense">支出分類</button>
      <button type="button" data-type="income">收入分類</button>
    </div>
    <ul class="card manage-list"></ul>
    <button type="button" class="btn btn-block" data-act="add">＋ 新增分類</button>
    <p class="hint-text">刪除分類後，過去的紀錄仍會保留並顯示原分類名稱。</p>`;

  const ul = el.querySelector(".manage-list");

  async function draw() {
    el.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("active", b.dataset.type === type));
    list = await categories.list(type);
    ul.innerHTML = list.map((c, i) => `
      <li class="manage-item" data-id="${c.id}">
        <span class="tx-icon">${esc(c.icon)}</span>
        <span class="grow">${esc(c.name)}</span>
        <button type="button" class="icon-btn sm" data-item="up" ${i === 0 ? "disabled" : ""} aria-label="上移">↑</button>
        <button type="button" class="icon-btn sm" data-item="down" ${i === list.length - 1 ? "disabled" : ""} aria-label="下移">↓</button>
        <button type="button" class="link-btn" data-item="edit">編輯</button>
        <button type="button" class="link-btn danger" data-item="delete">刪除</button>
      </li>`).join("");
  }

  async function edit(cat) {
    const ok = await openModal({
      title: cat ? "編輯分類" : `新增${type === "income" ? "收入" : "支出"}分類`,
      body: nameIconFields({ name: cat?.name, icon: cat?.icon ?? "📦" }),
      okText: "儲存",
      onOpen: (m) => {
        bindNameIconFields(m);
        m.querySelector("[name=name]").focus();
      },
      onOk: async (m) => {
        const { name, icon } = readNameIcon(m);
        if (!name) {
          toast("請輸入名稱");
          return false;
        }
        await categories.save(cat ? { ...cat, name, icon } : { type, name, icon });
      },
    });
    if (ok) {
      toast("已儲存");
      draw();
    }
  }

  el.querySelector(".segmented").addEventListener("click", (e) => {
    const t = e.target.closest("[data-type]")?.dataset.type;
    if (!t || t === type) return;
    type = t;
    setParams({ type });
    draw();
  });

  el.querySelector("[data-act=add]").addEventListener("click", () => edit(null));

  ul.addEventListener("click", async (e) => {
    const action = e.target.closest("[data-item]")?.dataset.item;
    if (!action) return;
    const idx = list.findIndex((c) => c.id === Number(e.target.closest("[data-id]").dataset.id));
    const cat = list[idx];

    if (action === "up" && idx > 0) await categories.swap(cat, list[idx - 1]);
    if (action === "down" && idx < list.length - 1) await categories.swap(cat, list[idx + 1]);
    if (action === "edit") return edit(cat);
    if (action === "delete") {
      if (list.length <= 1) return toast("至少要保留一個分類");
      if (!(await confirmDialog(`確定要刪除「${cat.name}」嗎？`, { okText: "刪除", danger: true }))) return;
      await categories.archive(cat.id);
      toast("已刪除");
    }
    draw();
  });

  await draw();
}
