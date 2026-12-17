// ===== 底部提示訊息 =====
import { esc } from "../utils/dom.js";

let timer = null;

// duration 設 0 代表不自動消失（例如「有新版本」提示）
export function toast(message, { actionText, onAction, duration = 2200 } = {}) {
  const el = document.getElementById("toast");
  el.innerHTML = `<span>${esc(message)}</span>${actionText ? `<button type="button">${esc(actionText)}</button>` : ""}`;
  el.classList.add("show");
  if (actionText) {
    el.querySelector("button").onclick = () => {
      el.classList.remove("show");
      onAction?.();
    };
  }
  clearTimeout(timer);
  if (duration > 0) timer = setTimeout(() => el.classList.remove("show"), duration);
}
