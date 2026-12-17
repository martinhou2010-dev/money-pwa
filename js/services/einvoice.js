// ===== 台灣電子發票 QR Code 解析 =====
// 依財政部「電子發票證明聯一維及二維條碼規格」
//
// 電子發票證明聯上有左右兩個 QR Code：
// 【左邊】前 77 碼是固定格式：
//   1~10  發票字軌（AB12345678）      11~17 開立日期（民國 1151126）
//   18~21 隨機碼                      22~29 銷售額（16 進位）
//   30~37 總計額（16 進位，含稅）       38~45 買方統編（一般消費者為 00000000）
//   46~53 賣方統編                    54~77 加密驗證資訊
//   接著用「:」分隔：自行使用區 : 左右合計品目筆數 : 交易品目總筆數 : 中文編碼 : 品名:數量:單價 : ...
//   中文編碼：0 = Big5、1 = UTF-8、2 = Base64
// 【右邊】以「**」開頭，接續其餘品目：**品名:數量:單價:品名:數量:單價...

const LEFT_RE = /^([A-Z]{2}\d{8})(\d{7})(\w{4})([0-9A-Fa-f]{8})([0-9A-Fa-f]{8})(\w{8})(\w{8})/;

// 是不是左邊的 QR Code
export function isLeft(text) {
  return LEFT_RE.test(text || "");
}

// 是不是右邊的 QR Code
export function isRight(text) {
  return (text || "").startsWith("**");
}

// raw = { text, bytes }：text 是掃描器解出的文字，bytes 是原始位元組（有的話）
// 有原始位元組時，依發票標示的編碼重新解碼，Big5 的中文品名才不會變亂碼
export function parseInvoice(leftRaw, rightRaw = null) {
  if (!leftRaw) return null;
  const encoding = readEncoding(leftRaw);
  const leftText = toText(leftRaw, encoding);
  const m = leftText.match(LEFT_RE);
  if (!m) return null;

  const [, invoiceNo, rocDate, randomCode, salesHex, totalHex, buyerId, sellerId] = m;
  const year = Number(rocDate.slice(0, 3)) + 1911;
  const month = rocDate.slice(3, 5);
  const day = rocDate.slice(5, 7);
  const total = parseInt(totalHex, 16);
  const sales = parseInt(salesHex, 16);

  const fields = leftText.slice(77).split(":"); // ["", 自行使用區, 品目筆數, 總筆數, 編碼, 品名, 數量, 單價, ...]
  const items = parseItems(fields.slice(5), encoding);

  if (rightRaw && isRight(rightRaw.text)) {
    const rightText = toText(rightRaw, encoding).replace(/^\*\*/, "");
    items.push(...parseItems(rightText.split(":"), encoding));
  }

  return {
    invoiceNo,
    date: `${year}-${month}-${day}`,
    randomCode,
    amount: total || sales, // 一般以總計額（含稅）為準
    buyerId,
    sellerId,
    totalItems: Number(fields[3]) || items.length,
    encoding,
    items,
  };
}

// 把「品名:數量:單價」三個一組轉成物件
function parseItems(fields, encoding) {
  const items = [];
  for (let i = 0; i + 2 < fields.length; i += 3) {
    let name = (fields[i] || "").trim();
    if (!name) continue;
    if (encoding === "2") name = decodeBase64(name);
    const qty = Number(fields[i + 1]);
    const price = Number(fields[i + 2]);
    items.push({ name, qty: Number.isFinite(qty) ? qty : 1, price: Number.isFinite(price) ? price : 0 });
  }
  return items;
}

// 讀取「中文編碼」欄位（標頭全是英數字，用任何編碼讀都一樣）
function readEncoding(raw) {
  const text = raw.bytes ? new TextDecoder("latin1").decode(raw.bytes) : raw.text;
  return (text.slice(77).split(":")[4] || "1").trim();
}

function toText(raw, encoding) {
  // 有些掃描器（例如 Android 內建）只給文字，而且可能用 ISO-8859-1 解讀了 Big5/UTF-8 位元組，
  // 造成中文變亂碼。這種亂碼每個字元都 ≤ 0xFF，可以一對一還原成原始位元組再重新解碼
  const bytes = raw.bytes || recoverBytes(raw.text);
  if (!bytes) return raw.text;
  try {
    return new TextDecoder(encoding === "0" ? "big5" : "utf-8", { fatal: !raw.bytes }).decode(bytes);
  } catch {
    return raw.text; // 還原失敗就保留原文字
  }
}

function recoverBytes(text) {
  if (!text || !/[\x80-\xff]/.test(text) || /[^\x00-\xff]/.test(text)) return null;
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}

function decodeBase64(s) {
  try {
    const bin = atob(s);
    return new TextDecoder("utf-8").decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return s;
  }
}

// 把品項整理成一句備註：「雞腿便當、綠茶、衛生紙」，太長就截斷
export function summarizeItems(invoice, maxLength = 30) {
  const names = [...new Set(invoice.items.map((i) => i.name))];
  if (!names.length) return `發票 ${invoice.invoiceNo}`;
  let text = "";
  let used = 0;
  for (const n of names) {
    const next = text ? `${text}、${n}` : n;
    if (next.length > maxLength) break;
    text = next;
    used++;
  }
  if (!text) text = names[0].slice(0, maxLength);
  const more = Math.max(invoice.totalItems, names.length) - Math.max(used, 1);
  return more > 0 ? `${text} 等${Math.max(invoice.totalItems, names.length)}項` : text;
}
