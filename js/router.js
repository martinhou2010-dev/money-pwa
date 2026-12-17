// ===== 路由：依網址 # 後面的路徑切換頁面 =====
// 例如 #/list?month=2026-11 → path = "/list", params = { month: "2026-11" }
import { esc } from "./utils/dom.js";

const routes = {};
let renderId = 0;
let navCount = 0; // App 內換過幾次頁，用來判斷「返回」能不能用 history.back()

export function register(path, page) {
  routes[path] = page;
}

export function parse() {
  const hash = location.hash.slice(1) || "/home";
  const [path, query = ""] = hash.split("?");
  return { path, params: Object.fromEntries(new URLSearchParams(query)) };
}

function buildHash(path, params = {}) {
  const qs = new URLSearchParams(params).toString();
  return "#" + path + (qs ? "?" + qs : "");
}

// 前往某頁（會留下瀏覽紀錄，可以按返回）
export function go(path, params) {
  location.hash = buildHash(path, params);
}

// 只更新網址參數、不重畫頁面（例如切換月份時）
export function setParams(params) {
  history.replaceState(null, "", buildHash(parse().path, params));
}

// 返回上一頁；若是直接開啟這頁的，就回到 fallback
export function back(fallback = "/home") {
  if (navCount > 0) history.back();
  else go(fallback);
}

export async function render() {
  const id = ++renderId;
  const { path, params } = parse();
  const page = routes[path] || routes["/home"];

  // 底部導覽列：標示目前頁面；子頁面隱藏導覽列
  document.querySelectorAll(".tabbar [data-tab]").forEach((a) => {
    a.classList.toggle("active", path === a.dataset.tab);
  });
  document.body.classList.toggle("hide-tabbar", !!page.hideTabbar);

  // 先畫在新容器裡，畫完才換上去，避免快速切頁時畫面錯亂
  const container = document.createElement("div");
  container.className = "page";
  try {
    await page.render(container, params);
  } catch (err) {
    console.error(err);
    container.innerHTML = `<div class="empty">發生錯誤：${esc(err.message)}</div>`;
  }
  if (id !== renderId) return; // 期間又換頁了，丟棄這次結果
  document.getElementById("view").replaceChildren(container);
  window.scrollTo(0, 0);
}

export function start() {
  window.addEventListener("hashchange", () => {
    navCount++;
    render();
  });
  render();
}
