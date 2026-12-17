// ===== 名稱 + 圖示輸入欄位（分類、帳戶的編輯彈窗共用） =====
import { esc } from "../utils/dom.js";

const EMOJIS = ["🍱", "🍜", "☕", "🧋", "🚌", "🚗", "⛽", "🛒", "👕", "💄", "🎮", "🎬", "🏠", "💡", "📱", "💊",
  "📚", "✈️", "🐶", "🎁", "💼", "📈", "💰", "🧾", "💵", "🏦", "💳", "🏋️", "👶", "📦"];

export function nameIconFields({ name = "", icon = "📦", nameLabel = "名稱" } = {}) {
  return `
    <label class="field"><span>${esc(nameLabel)}</span>
      <input name="name" maxlength="12" value="${esc(name)}" autocomplete="off"></label>
    <label class="field"><span>圖示（可直接輸入表情符號）</span>
      <input name="icon" maxlength="4" value="${esc(icon)}" autocomplete="off"></label>
    <div class="emoji-grid">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join("")}</div>`;
}

export function bindNameIconFields(modal) {
  modal.querySelector(".emoji-grid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-emoji]");
    if (b) modal.querySelector("[name=icon]").value = b.dataset.emoji;
  });
}

export function readNameIcon(modal) {
  return {
    name: modal.querySelector("[name=name]").value.trim(),
    icon: modal.querySelector("[name=icon]").value.trim() || "📦",
  };
}
