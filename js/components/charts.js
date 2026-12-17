// ===== 圖表（純 SVG，不需要任何套件） =====
import { esc } from "../utils/dom.js";
import { fmt } from "../utils/money.js";
import { getChartPalette } from "../utils/theme.js";

// 圖表用色（依目前風格與排名動態分配）
export const PALETTE = getChartPalette();
export function chartPalette() {
  return getChartPalette();
}

// 甜甜圈圖
// 技巧：圓的半徑設 15.9155，周長剛好 = 100，dasharray 就能直接用百分比
export function donutChart(items, { centerTop = "", centerBottom = "" } = {}) {
  const R = 15.9155;
  const total = items.reduce((s, i) => s + i.value, 0);
  let offset = 25; // 從 12 點鐘方向開始畫
  const arcs = total
    ? items
        .map((i) => {
          const pct = (i.value / total) * 100;
          const arc = `<circle cx="21" cy="21" r="${R}" fill="none" stroke="${i.color}" stroke-width="5"
            stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"></circle>`;
          offset -= pct;
          return arc;
        })
        .join("")
    : "";
  return `
    <svg class="donut" viewBox="0 0 42 42" role="img" aria-label="${esc(centerTop)} ${esc(centerBottom)}">
      <circle cx="21" cy="21" r="${R}" fill="none" stroke="var(--track)" stroke-width="5"></circle>
      ${arcs}
      <text x="21" y="19.6" class="donut-top">${esc(centerTop)}</text>
      <text x="21" y="25.2" class="donut-bottom">${esc(centerBottom)}</text>
    </svg>`;
}

// 每日長條圖
export function barChart(values, { color = "var(--primary)", highlight = -1 } = {}) {
  const W = values.length * 10;
  const H = 100;
  const chartH = H - 14;
  const max = Math.max(...values, 1);
  const bars = values
    .map((v, i) => {
      const h = v ? Math.max((v / max) * chartH, 1.5) : 0;
      return `<rect x="${i * 10 + 2}" y="${chartH - h}" width="6" height="${h}" rx="1.5"
        fill="${color}" opacity="${i === highlight ? 1 : 0.55}"><title>${i + 1} 日：${fmt(v)}</title></rect>`;
    })
    .join("");
  const labels = values
    .map((_, i) => (i === 0 || (i + 1) % 5 === 0 ? `<text x="${i * 10 + 5}" y="${H - 2}" class="bar-label">${i + 1}</text>` : ""))
    .join("");
  return `
    <svg class="bar-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="每日金額">
      <line x1="0" y1="${chartH + 0.5}" x2="${W}" y2="${chartH + 0.5}" stroke="var(--border)"></line>
      ${bars}${labels}
    </svg>`;
}
