# 我的記帳本（PWA）

可離線使用、可安裝到手機主畫面的個人記帳 Web App。Android / iOS 共用一套程式，不需要任何套件或打包工具。

## 功能

- 收入／支出記帳，新增、編輯、刪除
- 明細：月份切換、依日分組、關鍵字搜尋、類型與分類篩選
- 首頁：本月收支結餘、預算進度、帳戶餘額、最近紀錄
- 報表：分類甜甜圈圖與排行、每日長條圖
- 預算：每月總預算與分類預算（80% 黃色警示、超支紅色）
- 分類管理（新增、編輯、排序、刪除）、帳戶管理（含初始餘額）
- 備份：JSON 完整備份與還原、CSV 匯出（Excel 可開）
- 📷 掃描電子發票 QR Code：自動帶入金額、日期、品項明細，並偵測重複記帳
- 🤖 自動分類：依店家（統編）、備註、品項關鍵字判斷，會記住你的選擇越用越準
- 🎨 多種視覺風格（極簡現代、日系手帳、可愛粉嫩、復古漫畫、磨砂玻璃、賽博霓虹），皆支援跟隨系統／淺色／深色與圖表配色連動
- 離線使用、新版本提示更新

## 在電腦上執行

### Windows：雙擊 `start.bat`

會自動啟動本機伺服器並打開瀏覽器，不需要安裝任何東西（使用 Windows 內建的 PowerShell）。
要停止，直接關閉黑色視窗即可。

- 若出現「Windows 已保護您的電腦」：按「其他資訊」→「仍要執行」
- 8000 埠被佔用時，會自動改用 8001、8002…，網址以視窗顯示的為準
- 記帳資料存在瀏覽器裡，且跟網址（含埠號）綁定。埠號變了，看到的會是另一份空白資料

### 其他方式

ES Modules 和 Service Worker 不能用「雙擊 index.html」的方式執行，需要一個本機伺服器：

```bash
cd money-pwa
python -m http.server 8000
# 打開 http://localhost:8000
```

或在 VS Code 安裝「Live Server」擴充套件，對 index.html 按右鍵 →「Open with Live Server」。

用 Chrome 按 F12 → 點左上角手機圖示，就能模擬手機畫面。

## 發佈到網路與安裝到手機

1. 把整個資料夾上傳到 Netlify（拖曳即可）、GitHub Pages 或 Cloudflare Pages（都免費並提供 https）
2. 手機打開網址：
   - iPhone：用 Safari →「分享」→「加入主畫面」
   - Android：用 Chrome → 選單 →「安裝應用程式」
3. 安裝後即可完全離線使用。記帳資料只存在手機裡，不會上傳。

## 修改程式後發佈新版

1. 修改 `sw.js` 第一段的 `VERSION`（例如 `1.0.0` → `1.0.1`）
2. 如果新增了檔案，把路徑加進 `sw.js` 的 `FILES` 清單
3. 重新上傳。手機下次開啟時會出現「有新版本可以使用 → 立即更新」

## 專案結構

```
index.html          外框與底部導覽列
manifest.json       PWA 設定（名稱、圖示、全螢幕）
sw.js               Service Worker（離線快取、版本更新）
css/                base（色彩、深色模式）、layout（版面）、components（元件）
js/
  main.js           進入點：初始化資料庫、註冊頁面、註冊 SW
  router.js         依網址 #/xxx 切換頁面
  db.js             IndexedDB 封裝（資料庫版本升級寫在這裡）
  store/            資料層：transactions、categories、accounts、budgets、settings
  services/         服務層：stats（統計）、budget（預算）、backup（備份）
  pages/            每個頁面一個檔案
  components/       共用元件：彈窗、提示、月份切換、圖表、列表項目
  utils/            日期、金額、DOM、主題
```

分層規則：pages → services → store → db，上層只呼叫下層。
以後要加雲端同步，只需要改 store/，畫面不用動。

## 掃描發票

- 支援「電子發票證明聯」（上面有左右兩個 QR Code）。傳統手寫／收銀機發票沒有 QR Code，請手動輸入
- 左邊 QR Code 有金額與日期，右邊是其餘品項；只讀到左邊也能記帳
- 相機需要 https（或 localhost）才能開啟；開不了相機時可用「拍照辨識」
- Android Chrome 使用瀏覽器內建掃描；iPhone 使用 jsQR（第一次需網路下載，之後可離線）
- jsQR 網址寫在 `js/services/qr-decoder.js` 與 `sw.js`，兩邊要一致

## 自動分類怎麼判斷

1. 店家：同一個賣方統編，上次選什麼分類就用什麼
2. 備註：同一段備註（例如「午餐」），上次選什麼分類就用什麼
3. 品項關鍵字：寫在 `js/services/classifier.js` 的 `KEYWORDS`，可以自己增加
4. 你手動點過分類，就不會再被自動改掉

設定頁可以「重設自動分類記憶」。

## 注意事項

- 資料存在瀏覽器的 IndexedDB。清除瀏覽器資料、刪除 App 或換手機前，請先到「設定 → 匯出完整備份」。
- 不要用無痕模式，關閉後資料會消失。
- 在 iPhone 上，主畫面的 App 和 Safari 分頁的資料是分開存放的。
