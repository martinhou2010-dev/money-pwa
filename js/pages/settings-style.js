// ===== 風格與外觀畫廊 =====
import * as settings from "../store/settings.js";
import { STYLES, DEFAULT_STYLE, DEFAULT_THEME, THEME_LABELS, getStyleMeta, applyAppearance } from "../utils/theme.js";
import { esc } from "../utils/dom.js";
import { toast } from "../components/toast.js";

export const hideTabbar = true;

export async function render(el) {
  let currentStyle = await settings.get("style", DEFAULT_STYLE);
  let currentTheme = await settings.get("theme", DEFAULT_THEME);
  // 確保舊資料或無效值會回到有效預設
  currentStyle = getStyleMeta(currentStyle).id;

  el.innerHTML = `
    <header class="page-header">
      <button type="button" class="icon-btn" data-act="back" aria-label="返回">‹</button>
      <h1>風格與外觀</h1>
    </header>

    <div class="group-title">即時預覽</div>
    <section class="style-preview">
      <div class="summary-card">
        <div class="summary-month" data-slot="preview-meta"></div>
        <div class="summary-label">本月支出預覽</div>
        <div class="summary-main">$12,480</div>
        <div class="summary-row">
          <div><span>收入</span><b>$48,000</b></div>
          <div><span>結餘</span><b>$35,520</b></div>
        </div>
      </div>
      <div class="card style-preview-row">
        <span class="tx-icon">☕</span>
        <div class="tx-info">
          <div class="tx-name">手沖拿鐵與點心</div>
          <div class="tx-meta">飲食 · 現金</div>
        </div>
        <div class="tx-amount expense">-$165</div>
      </div>
    </section>

    <div class="group-title">明暗模式</div>
    <div class="segmented" data-role="theme-seg">
      <button type="button" data-theme-opt="auto">🌗 跟隨系統</button>
      <button type="button" data-theme-opt="light">☀️ 淺色</button>
      <button type="button" data-theme-opt="dark">🌙 深色</button>
    </div>

    <div class="group-title">選擇介面風格（共 ${STYLES.length} 種）</div>
    <div class="style-grid" data-role="style-grid">
      ${STYLES.map((s) => renderStyleCard(s, s.id === currentStyle)).join("")}
    </div>

    <p class="hint-text">所有風格皆會自動記憶，並同步套用於首頁、明細、報表圖表與手機頂部狀態列。</p>
  `;

  function syncUI() {
    const meta = getStyleMeta(currentStyle);
    el.querySelector("[data-slot=preview-meta]").textContent = `${meta.icon} ${meta.name} · ${THEME_LABELS[currentTheme] || "跟隨系統"}`;

    el.querySelectorAll("[data-theme-opt]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeOpt === currentTheme);
    });

    el.querySelectorAll("[data-style-id]").forEach((card) => {
      const active = card.dataset.styleId === currentStyle;
      card.classList.toggle("active", active);
      card.setAttribute("aria-pressed", String(active));
      const badge = card.querySelector("[data-slot=badge]");
      if (badge) badge.hidden = !active;
    });
  }

  el.querySelector("[data-role=theme-seg]").addEventListener("click", async (e) => {
    const opt = e.target.closest("[data-theme-opt]")?.dataset.themeOpt;
    if (!opt || opt === currentTheme) return;
    currentTheme = opt;
    await settings.set("theme", currentTheme);
    applyAppearance(currentStyle, currentTheme);
    syncUI();
  });

  el.querySelector("[data-role=style-grid]").addEventListener("click", async (e) => {
    const id = e.target.closest("[data-style-id]")?.dataset.styleId;
    if (!id || id === currentStyle) return;
    currentStyle = id;
    await settings.set("style", currentStyle);
    applyAppearance(currentStyle, currentTheme);
    syncUI();
    const meta = getStyleMeta(currentStyle);
    toast(`已切換為「${meta.name}」`);
  });

  syncUI();
}

function renderStyleCard(s, active) {
  const t = s.thumb;
  return `
    <button type="button" class="style-card ${active ? "active" : ""}" data-style-id="${esc(s.id)}" aria-pressed="${active}">
      <div class="style-thumb" style="background:${t.bg};">
        <div class="style-thumb-hero" style="background:${t.heroBg};color:${t.heroText};border-radius:${t.radius};border:${t.cardBorder};box-shadow:${t.cardShadow};">
          <span>${esc(s.icon)}</span>
          <span>$12,480</span>
        </div>
        <div class="style-thumb-rows">
          <div class="style-thumb-row" style="background:${t.cardBg};border:${t.cardBorder};border-radius:${t.radius};box-shadow:${t.cardShadow};">
            <span class="style-thumb-bar" style="background:${t.accent};"></span>
            <span class="style-thumb-amt" style="background:${t.expense};"></span>
          </div>
          <div class="style-thumb-row" style="background:${t.cardBg};border:${t.cardBorder};border-radius:${t.radius};box-shadow:${t.cardShadow};">
            <span class="style-thumb-bar" style="background:${t.income};"></span>
            <span class="style-thumb-amt" style="background:${t.income};"></span>
          </div>
        </div>
      </div>
      <div class="style-card-head">
        <span class="style-name">${esc(s.name)}</span>
        <span class="style-check" data-slot="badge" ${active ? "" : "hidden"}>使用中</span>
      </div>
      <div class="style-desc">${esc(s.desc)}</div>
      <div class="style-swatches">
        ${t.swatches.map((c) => `<span class="style-dot" style="background:${c};"></span>`).join("")}
      </div>
    </button>
  `;
}
