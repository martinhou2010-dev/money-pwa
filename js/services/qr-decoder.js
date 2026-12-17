// ===== QR Code 解碼 =====
// 優先使用瀏覽器內建的 BarcodeDetector（Android Chrome 有，速度快、可同時讀到兩個 QR）
// 沒有的話（例如 iPhone Safari），改用開源函式庫 jsQR
//   第一次需要網路下載 jsQR（約 250KB），之後由 Service Worker 快取，離線也能掃
import { isLeft } from "./einvoice.js";

export const JSQR_URL = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";

let mode = null; // "native" | "jsqr"
let detector = null;
let loading = null;

export function preloadDecoder() {
  if (!loading) loading = init().catch((err) => {
    loading = null; // 失敗的話下次再試
    throw err;
  });
  return loading;
}

async function init() {
  if ("BarcodeDetector" in window) {
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (formats.includes("qr_code")) {
        detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        return (mode = "native");
      }
    } catch { /* 不支援就改用 jsQR */ }
  }
  await loadScript(JSQR_URL);
  if (typeof window.jsQR !== "function") throw new Error("掃描元件載入失敗");
  return (mode = "jsqr");
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.jsQR) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("無法下載掃描元件，請確認網路連線（第一次使用需要網路）"));
    document.head.appendChild(s);
  });
}

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

// jsQR 一次只能讀到一個 QR Code，所以把畫面分成「整張 / 左 60% / 右 60%」分別讀
const REGIONS = [
  [0, 1],     // 整張
  [0, 0.6],   // 左邊（金額在這個 QR）
  [0.4, 0.6], // 右邊
];

// 讀取一個畫面區域 → [{ text, bytes }]
async function decode(source, width, height, maxWidth, regionIndexes) {
  if (mode === "native") {
    const found = await detector.detect(source);
    return found.map((f) => ({ text: f.rawValue, bytes: null }));
  }
  const scale = Math.min(1, maxWidth / width);
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  canvas.width = w;
  canvas.height = h;
  ctx.drawImage(source, 0, 0, w, h);

  const results = [];
  for (const i of regionIndexes) {
    const [start, size] = REGIONS[i];
    const x = Math.round(w * start);
    const rw = Math.round(w * size);
    const img = ctx.getImageData(x, 0, rw, h);
    const r = window.jsQR(img.data, rw, h, { inversionAttempts: "dontInvert" });
    if (r && r.data && !results.some((o) => o.text === r.data)) {
      results.push({ text: r.data, bytes: Uint8Array.from(r.binaryData || []) });
    }
  }
  return results;
}

// 相機畫面：每次只讀一個區域，輪流進行，手機才不會卡
let tick = 0;
export function decodeVideoFrame(video) {
  const region = tick++ % REGIONS.length;
  return decode(video, video.videoWidth, video.videoHeight, 1280, [region]);
}

// 照片：每個區域都讀，並試幾種縮放大小（太大或太小 jsQR 都容易失敗）
export async function decodeImageFile(file) {
  await preloadDecoder();
  const bitmap = await createImageBitmap(file);
  const all = [];
  for (const maxWidth of [1600, 1000, 2400]) {
    const found = await decode(bitmap, bitmap.width, bitmap.height, maxWidth, [0, 1, 2]);
    for (const f of found) if (!all.some((o) => o.text === f.text)) all.push(f);
    if (all.some((o) => isLeft(o.text)) && all.length >= 2) break;
    if (mode === "native") break;
  }
  bitmap.close?.();
  return all;
}
