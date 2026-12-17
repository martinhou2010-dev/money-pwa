// ===== 自動分類 =====
// 判斷順序（越前面越準）：
//   1. 店家：同一個賣方統編，上次你選了什麼分類，這次就用一樣的
//   2. 備註：同一段備註（例如「午餐」），上次選什麼分類就用一樣的
//   3. 品項關鍵字：品名含「便當」→ 餐飲、含「汽油」→ 交通……（依金額加權）
// 都對不上就回傳 null，維持使用者目前的選擇

// 關鍵字對應的是「預設分類名稱」。分類改名或刪除後，該組規則會自動略過
const KEYWORDS = {
  餐飲: ["便當", "飯", "麵", "粥", "餐", "咖啡", "拿鐵", "美式", "茶", "奶", "豆漿", "果汁", "汽水", "可樂", "飲",
    "水", "咖哩", "漢堡", "薯條", "雞", "豬", "牛", "魚", "蝦", "蛋", "吐司", "麵包", "三明治", "飯糰", "壽司",
    "披薩", "水餃", "鍋", "沙拉", "餅", "糕", "甜", "冰", "布丁", "優格", "零食", "洋芋片", "巧克力", "糖", "啤酒",
    "酒", "肉", "菜", "水果", "蘋果", "香蕉", "早餐", "午餐", "晚餐", "宵夜", "外送", "滷", "炸", "烤", "湯"],
  交通: ["汽油", "柴油", "加油", "95無鉛", "92無鉛", "98無鉛", "停車", "高鐵", "台鐵", "火車", "捷運", "公車",
    "客運", "計程車", "uber", "eTag", "過路", "加值", "機車", "輪胎", "保養", "洗車"],
  購物: ["衛生紙", "面紙", "洗髮", "沐浴", "牙膏", "牙刷", "洗衣", "清潔", "洗碗", "垃圾袋", "電池", "衣", "褲",
    "裙", "鞋", "襪", "帽", "包", "傘", "毛巾", "化妝", "保養品", "乳液", "面膜", "充電", "耳機", "傳輸線", "家電",
    "收納", "杯", "碗", "盤", "鍋具", "袋"],
  娛樂: ["電影", "影城", "門票", "遊戲", "點數", "KTV", "唱歌", "演唱會", "展覽", "樂園", "健身", "球", "玩具", "公仔",
    "訂閱", "netflix", "spotify", "書店"],
  居住: ["電費", "水費", "瓦斯", "房租", "管理費", "網路費", "電信", "月租", "燈泡", "家具", "修繕"],
  醫療: ["藥", "錠", "膠囊", "口罩", "OK繃", "繃帶", "維他命", "保健", "掛號", "診所", "醫院", "眼藥", "酸痛", "感冒"],
  教育: ["書", "文具", "筆", "筆記本", "便利貼", "膠帶", "紙", "影印", "課程", "補習", "學費", "講義", "字典"],
};

// categories：目前類型（支出/收入）可選的分類；learned：Map(key → categoryId)
export function classify({ sellerId = "", items = [], note = "" }, { categories, learned }) {
  const valid = new Map(categories.map((c) => [c.id, c]));
  const pick = (id) => (valid.has(id) ? id : null);

  // 1. 店家
  if (sellerId && sellerId !== "00000000") {
    const id = pick(learned.get(`seller:${sellerId}`));
    if (id) return { categoryId: id, reason: "seller" };
  }

  // 2. 備註
  const noteKey = normalize(note);
  if (noteKey) {
    const id = pick(learned.get(`note:${noteKey}`));
    if (id) return { categoryId: id, reason: "note" };
  }

  // 3. 品項 / 備註關鍵字，依金額加權計分
  const byName = new Map(categories.map((c) => [c.name, c.id]));
  const scores = new Map();
  const texts = items.length
    ? items.map((i) => ({ text: i.name, weight: Math.max(i.price * (i.qty || 1), 1) }))
    : noteKey ? [{ text: note, weight: 1 }] : [];

  const topWord = new Map(); // 分類 → 貢獻最多分數的關鍵字（顯示給使用者看）
  for (const { text, weight } of texts) {
    const lower = text.toLowerCase();
    // 每個品項只算「最長」的那個關鍵字，避免「水費」同時被「水」（餐飲）和「水費」（居住）搶走
    let best = null;
    for (const [catName, words] of Object.entries(KEYWORDS)) {
      const catId = byName.get(catName);
      if (!catId) continue;
      for (const w of words) {
        if (lower.includes(w.toLowerCase()) && (!best || w.length > best.word.length)) best = { catId, word: w };
      }
    }
    if (!best) continue;
    const s = (scores.get(best.catId) || 0) + weight;
    scores.set(best.catId, s);
    if (!topWord.has(best.catId) || weight >= s / 2) topWord.set(best.catId, best.word);
  }
  if (!scores.size) return { categoryId: null, reason: null };
  const [categoryId] = [...scores].sort((a, b) => b[1] - a[1])[0];
  return { categoryId, reason: "keyword", word: topWord.get(categoryId) };
}

// 儲存紀錄時要學習的 key（給 store/learned.js 用）
export function learningKeys({ sellerId, note, invoiceNo }) {
  const keys = [];
  if (sellerId && sellerId !== "00000000") keys.push(`seller:${sellerId}`);
  const n = normalize(note);
  if (n && !invoiceNo && n.length <= 20) keys.push(`note:${n}`); // 發票的備註是自動產生的，不學
  return keys;
}

function normalize(text) {
  return (text || "").trim().toLowerCase();
}
