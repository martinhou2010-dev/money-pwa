// ===== 彈出視窗 =====
import { esc } from "../utils/dom.js";

// 開啟彈窗，回傳 Promise：按確定 → true（或 onOk 的回傳值），按取消 → false
// onOk(modal) 回傳 false 代表驗證失敗、不關閉彈窗
export function openModal({ title = "", body = "", okText = "確定", cancelText = "取消", danger = false, onOpen, onOk } = {}) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        ${title ? `<h2 class="modal-title">${esc(title)}</h2>` : ""}
        <div class="modal-body">${body}</div>
        <div class="modal-actions">
          ${cancelText ? `<button type="button" class="btn" data-modal="cancel">${esc(cancelText)}</button>` : ""}
          <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-modal="ok">${esc(okText)}</button>
        </div>
      </div>`;
    const modal = backdrop.querySelector(".modal");

    const close = (result) => {
      backdrop.remove();
      document.removeEventListener("keydown", onKey);
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
    };

    backdrop.addEventListener("click", async (e) => {
      if (e.target === backdrop) return close(false); // 點背景關閉
      const act = e.target.closest("[data-modal]")?.dataset.modal;
      if (act === "cancel") close(false);
      if (act === "ok") {
        const result = onOk ? await onOk(modal) : true;
        if (result !== false) close(result ?? true);
      }
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(backdrop);
    onOpen?.(modal);
  });
}

export function confirmDialog(message, { title = "確認", okText = "確定", danger = false } = {}) {
  return openModal({ title, body: `<p>${esc(message)}</p>`, okText, danger });
}
