# 員工工作盤點系統

記錄每日工作 → 分析時間分佈 → 匯出 Excel，資料同步儲存到 Notion。

---

## 技術架構

- **前端**：Next.js 14 + React
- **後端**：Next.js API Routes
- **資料庫**：Notion Database
- **部署**：Vercel（免費）

---

## 完整設定步驟

### STEP 1：安裝 Node.js

1. 開啟瀏覽器，前往 https://nodejs.org
2. 點擊左邊的 **LTS** 版本下載（綠色按鈕）
3. 執行安裝程式，一路按「Next」即可
4. 安裝完成後，開啟 VS Code 的終端機（Terminal）：
   - 選單：Terminal → New Terminal
5. 輸入以下指令確認安裝成功：

```
node -v
npm -v
```

兩個都顯示版本號就代表成功。

---

### STEP 2：設定 Notion Database

#### 2-1 建立 Notion Integration

1. 前往 https://www.notion.so/my-integrations
2. 點擊「**+ New integration**」
3. 填寫名稱（例如：work-inventory），選擇你的 Workspace
4. 點擊「**Submit**」
5. 複製 **Internal Integration Token**（`secret_` 開頭），先記下來

#### 2-2 建立 Notion Database

1. 在 Notion 建立一個新頁面
2. 輸入 `/database`，選擇「**Table - Full page**」
3. 建立以下欄位（點擊欄位名稱可以修改類型）：

| 欄位名稱 | 類型 |
|---------|------|
| 工作描述 | Title（預設就是） |
| 日期 | Date |
| 開始時間 | Text |
| 結束時間 | Text |
| 工作類別 | Select |
| 任務標籤 | Multi-select |

4. 點擊右上角「**⋯**」→「**Add connections**」→ 搜尋你剛剛建立的 Integration 並加入

#### 2-3 取得 Database ID

1. 在瀏覽器開啟這個 Database 頁面
2. 複製網址，格式如下：
   ```
   https://www.notion.so/你的名字/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx?v=...
   ```
3. 中間那串 32 位英數字就是 **Database ID**，先記下來

---

### STEP 3：設定專案

1. 把這個資料夾放到你想存放的位置（例如桌面）
2. 在 VS Code 開啟這個資料夾：File → Open Folder
3. 在終端機執行：

```bash
npm install
```

等待套件安裝完成（約 1–2 分鐘）。

4. 複製環境變數範本：

```bash
cp .env.local.example .env.local
```

5. 用 VS Code 開啟 `.env.local`，填入你的資訊：

```
NOTION_TOKEN=secret_你的token貼在這裡
NOTION_DATABASE_ID=你的DatabaseID貼在這裡
```

---

### STEP 4：本機測試

在終端機執行：

```bash
npm run dev
```

開啟瀏覽器前往 http://localhost:3000

試著新增一筆工作紀錄，然後到 Notion 確認資料有沒有出現。

---

### STEP 5：上傳到 GitHub

#### 5-1 安裝 Git

前往 https://git-scm.com/download 下載安裝，一路按 Next。

#### 5-2 建立 GitHub 帳號

前往 https://github.com 註冊帳號（免費）。

#### 5-3 建立 Repository

1. 登入 GitHub，點擊右上角「**+**」→「**New repository**」
2. 填寫名稱（例如：work-inventory）
3. 選擇「**Private**」（私有，別人看不到你的程式碼）
4. 點擊「**Create repository**」

#### 5-4 推上 GitHub

在 VS Code 終端機執行（把 YOUR_USERNAME 換成你的 GitHub 帳號名稱）：

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/work-inventory.git
git push -u origin main
```

---

### STEP 6：部署到 Vercel

1. 前往 https://vercel.com，點擊「**Sign Up**」
2. 選擇「**Continue with GitHub**」，用 GitHub 帳號登入
3. 點擊「**Add New Project**」
4. 找到你的 `work-inventory` repository，點擊「**Import**」
5. 展開「**Environment Variables**」，新增兩個變數：
   - `NOTION_TOKEN` = 你的 token
   - `NOTION_DATABASE_ID` = 你的 Database ID
6. 點擊「**Deploy**」

等待約 1 分鐘，部署完成後 Vercel 會給你一個網址（例如 `work-inventory.vercel.app`），這就是你的工具網址！

---

## 日常使用

- 之後修改程式碼，只要 `git push`，Vercel 會自動重新部署
- 資料都存在你的 Notion，隨時可以在 Notion 直接查看或編輯
- Excel 匯出功能直接在瀏覽器執行，不需要依賴其他服務

---

## 常見問題

**Q：新增紀錄時出現錯誤？**
A：確認 `.env.local` 的 token 和 Database ID 是否正確，以及 Notion Database 有沒有連接你的 Integration。

**Q：Vercel 部署後出現 500 錯誤？**
A：確認 Vercel 的 Environment Variables 有正確填入（不要有多餘的空格）。

**Q：欄位名稱顯示錯誤？**
A：Notion Database 的欄位名稱必須跟上面表格完全一致（包含中文）。
