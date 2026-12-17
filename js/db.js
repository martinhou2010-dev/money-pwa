// ===== 資料庫層：IndexedDB 封裝 =====
// IndexedDB 是瀏覽器內建的資料庫，資料存在手機裡，離線也能用。
// 原生 API 是「事件」寫法，這裡把它包成 Promise，其他檔案就能用 async/await。

const DB_NAME = "money-app";
const DB_VERSION = 2; // 資料表結構有變動時 +1，並在 onupgradeneeded 裡寫升級步驟

export const STORES = ["transactions", "categories", "accounts", "budgets", "settings", "learned"];

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    // 第一次開啟，或版本號變大時執行
    req.onupgradeneeded = (event) => {
      const db = req.result;
      if (event.oldVersion < 1) {
        const tx = db.createObjectStore("transactions", { keyPath: "id", autoIncrement: true });
        tx.createIndex("date", "date"); // 依日期查詢用
        db.createObjectStore("categories", { keyPath: "id", autoIncrement: true });
        db.createObjectStore("accounts", { keyPath: "id", autoIncrement: true });
        db.createObjectStore("budgets", { keyPath: "key" });
        db.createObjectStore("settings", { keyPath: "key" });
      }
      // 版本 2（App 1.1.0）：掃描發票與自動分類
      // 舊使用者升級時只會執行這段，原有資料完全不動
      if (event.oldVersion < 2) {
        const tx = req.transaction.objectStore("transactions");
        tx.createIndex("invoiceNo", "invoiceNo"); // 檢查發票是否重複記帳
        db.createObjectStore("learned", { keyPath: "key" }); // 自動分類的學習紀錄
      }
      // 未來新增版本 3 時，照樣加一段 if (event.oldVersion < 3) { ... }
    };

    req.onsuccess = () => {
      const db = req.result;
      // 其他分頁開了新版要升級資料庫時，這裡先關閉連線並重新整理，避免卡住
      db.onversionchange = () => {
        db.close();
        location.reload();
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("請先關閉其他開著記帳本的分頁，再重新整理"));
  });
  return dbPromise;
}

// 把 IDBRequest 轉成 Promise
function wrap(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function store(name, mode = "readonly") {
  const db = await openDB();
  return db.transaction(name, mode).objectStore(name);
}

export async function getAll(name) {
  return wrap((await store(name)).getAll());
}

export async function get(name, key) {
  return wrap((await store(name)).get(key));
}

// 新增或更新；回傳主鍵（新增時是自動產生的 id）
export async function put(name, value) {
  return wrap((await store(name, "readwrite")).put(value));
}

export async function remove(name, key) {
  return wrap((await store(name, "readwrite")).delete(key));
}

export async function count(name) {
  return wrap((await store(name)).count());
}

// 用索引查一段範圍，例如 date 在 2026-11-01 ~ 2026-11-31 之間
export async function getRange(name, indexName, lower, upper) {
  const s = await store(name);
  return wrap(s.index(indexName).getAll(IDBKeyRange.bound(lower, upper)));
}

// 在「同一個交易」裡清空所有資料表並寫入新資料（還原備份用）
// 同一個交易代表：中途出錯會整批取消，不會只還原一半
export async function replaceAll(data) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, "readwrite");
    for (const name of STORES) {
      const s = tx.objectStore(name);
      s.clear();
      for (const row of data[name] || []) s.put(row);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

// 用索引找第一筆符合的資料（例如依發票號碼）
export async function findOne(name, indexName, value) {
  const s = await store(name);
  return wrap(s.index(indexName).get(value));
}

export async function clearAll() {
  return replaceAll({});
}
