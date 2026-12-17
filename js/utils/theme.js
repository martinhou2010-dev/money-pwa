// ===== 多風格與明暗主題管理 =====
// style: "minimal" | "paper" | "pastel" | "brutal" | "glass" | "cyber"
// theme: "auto"（跟隨系統）| "light" | "dark"

export const DEFAULT_STYLE = "minimal";
export const DEFAULT_THEME = "auto";

export const THEME_LABELS = {
  auto: "跟隨系統",
  light: "淺色",
  dark: "深色",
};

export const STYLES = [
  {
    id: "minimal",
    name: "極簡現代",
    icon: "✨",
    desc: "清爽高對比、俐落留白",
    themeColor: { light: "#f4f5f7", dark: "#16181d" },
    palette: ["#2f6fed", "#f5a524", "#e5484d", "#30a46c", "#8e4ec6", "#12a594", "#f76b15", "#d6409f", "#6e7bf2", "#8d8d8d"],
    thumb: {
      bg: "#f4f5f7",
      heroBg: "linear-gradient(135deg, #2f6fed, #5b4ce0)",
      heroText: "#ffffff",
      cardBg: "#ffffff",
      cardBorder: "1px solid #e6e8eb",
      cardShadow: "0 1px 2px rgba(0,0,0,0.06)",
      radius: "7px",
      accent: "#2f6fed",
      income: "#30a46c",
      expense: "#e5484d",
      swatches: ["#2f6fed", "#5b4ce0", "#30a46c", "#e5484d"],
    },
  },
  {
    id: "paper",
    name: "日系手帳",
    icon: "📔",
    desc: "暖紙格紋、奶茶大地色",
    themeColor: { light: "#f6f1e7", dark: "#1e1a17" },
    palette: ["#a85d38", "#d48a28", "#3c8662", "#c64b3b", "#7d6b5d", "#5b8a8a", "#b87a56", "#8c5c75", "#6e8b5e", "#9e8f80"],
    thumb: {
      bg: "#f6f1e7",
      heroBg: "linear-gradient(135deg, #8b5537, #68412b)",
      heroText: "#fffaf2",
      cardBg: "#fffdf8",
      cardBorder: "1px solid #dfd3c0",
      cardShadow: "0 1px 3px rgba(90,68,45,0.08)",
      radius: "5px",
      accent: "#a85d38",
      income: "#3c8662",
      expense: "#c64b3b",
      swatches: ["#f6f1e7", "#a85d38", "#3c8662", "#d48a28"],
    },
  },
  {
    id: "pastel",
    name: "可愛粉嫩",
    icon: "🧁",
    desc: "馬卡龍粉彩、圓潤療癒",
    themeColor: { light: "#fff5f8", dark: "#211820" },
    palette: ["#e85d93", "#ff9e7d", "#27b085", "#9d7cf2", "#f4b942", "#5bb8f5", "#f06e8c", "#52c4a8", "#c586e8", "#b39ba8"],
    thumb: {
      bg: "linear-gradient(135deg, #fff2f7, #f4fffb)",
      heroBg: "linear-gradient(135deg, #f2709c, #ffbe98)",
      heroText: "#ffffff",
      cardBg: "#ffffff",
      cardBorder: "1.5px solid #f8d8e4",
      cardShadow: "0 3px 8px rgba(232,93,147,0.12)",
      radius: "10px",
      accent: "#e85d93",
      income: "#27b085",
      expense: "#ee5d6c",
      swatches: ["#f2709c", "#ffbe98", "#27b085", "#9d7cf2"],
    },
  },
  {
    id: "brutal",
    name: "復古漫畫",
    icon: "⚡",
    desc: "粗黑邊框、鮮明硬派撞色",
    themeColor: { light: "#fff6d6", dark: "#15151a" },
    palette: ["#2b59ff", "#e63946", "#0e9f57", "#f5a623", "#9b51e0", "#00a8cc", "#ff6b35", "#e03e8c", "#3a86ff", "#495057"],
    thumb: {
      bg: "#fff6d6",
      heroBg: "#ffde59",
      heroText: "#141414",
      cardBg: "#ffffff",
      cardBorder: "2px solid #141414",
      cardShadow: "2px 2px 0 #141414",
      radius: "3px",
      accent: "#2b59ff",
      income: "#0e9f57",
      expense: "#e63946",
      swatches: ["#ffde59", "#2b59ff", "#ff5c5c", "#141414"],
    },
  },
  {
    id: "glass",
    name: "磨砂玻璃",
    icon: "🫧",
    desc: "極光漸層、半透明毛玻璃",
    themeColor: { light: "#e8f0fe", dark: "#0f1526" },
    palette: ["#5b5ce6", "#38bdf8", "#ec4899", "#10b981", "#a855f7", "#f59e0b", "#6366f1", "#14b8a6", "#f43f5e", "#94a3b8"],
    thumb: {
      bg: "linear-gradient(135deg, #dbeafe, #f3e8ff 52%, #cffafe)",
      heroBg: "linear-gradient(135deg, rgba(91,92,230,0.85), rgba(147,83,211,0.8))",
      heroText: "#ffffff",
      cardBg: "rgba(255,255,255,0.68)",
      cardBorder: "1px solid rgba(255,255,255,0.9)",
      cardShadow: "0 4px 10px rgba(91,92,230,0.12)",
      radius: "9px",
      accent: "#5b5ce6",
      income: "#16a377",
      expense: "#e5486d",
      swatches: ["#5b5ce6", "#a855f7", "#38bdf8", "#ec4899"],
    },
  },
  {
    id: "cyber",
    name: "賽博霓虹",
    icon: "🌌",
    desc: "深黑網格、螢光青紫微光",
    preferDark: true,
    themeColor: { light: "#edf5fb", dark: "#090d16" },
    palette: ["#00e5ff", "#ff3d9a", "#00f0a8", "#a855f7", "#ffd13b", "#38bdf8", "#ff6b4a", "#c084fc", "#2dd4bf", "#64748b"],
    thumb: {
      bg: "#090d16",
      heroBg: "linear-gradient(135deg, #0d1c36, #2b1136)",
      heroText: "#00e5ff",
      cardBg: "#121a2d",
      cardBorder: "1px solid rgba(0,229,255,0.45)",
      cardShadow: "0 0 8px rgba(0,229,255,0.2)",
      radius: "6px",
      accent: "#00e5ff",
      income: "#00f0a8",
      expense: "#ff3d9a",
      swatches: ["#090d16", "#00e5ff", "#ff3d9a", "#00f0a8"],
    },
  },
];

const STYLE_MAP = new Map(STYLES.map((s) => [s.id, s]));

export function getStyleMeta(id) {
  return STYLE_MAP.get(id) || STYLE_MAP.get(DEFAULT_STYLE);
}

export function getCurrentStyle() {
  return getStyleMeta(document.documentElement.dataset.style || DEFAULT_STYLE);
}

export function getChartPalette(styleId) {
  return getStyleMeta(styleId || document.documentElement.dataset.style).palette;
}

export function applyAppearance(style = DEFAULT_STYLE, theme = DEFAULT_THEME) {
  const root = document.documentElement;
  const meta = getStyleMeta(style);
  const validTheme = theme === "light" || theme === "dark" ? theme : DEFAULT_THEME;

  if (meta.id === DEFAULT_STYLE) delete root.dataset.style;
  else root.dataset.style = meta.id;

  if (validTheme === "light" || validTheme === "dark") root.dataset.theme = validTheme;
  else delete root.dataset.theme;

  // 快取到 localStorage，讓下次開啟網頁在 JS 載入前就能立即套用、避免閃白
  try {
    localStorage.setItem("money-pwa-style", meta.id);
    localStorage.setItem("money-pwa-theme", validTheme);
  } catch {
    // 忽略無痕或限制儲存錯誤
  }

  // 讓手機狀態列顏色跟著目前風格與明暗模式變化
  const isDark = meta.preferDark
    ? validTheme !== "light"
    : validTheme === "dark" || (validTheme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);

  const color = isDark ? meta.themeColor.dark : meta.themeColor.light;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute("content", isDark ? "black-translucent" : "default");
}

// 向下相容舊呼叫
export function applyTheme(theme) {
  applyAppearance(document.documentElement.dataset.style || DEFAULT_STYLE, theme);
}
