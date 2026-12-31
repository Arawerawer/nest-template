# 部署到 Cloud Run

clone 這個模板開新專案時，照這份從零開通：GitHub 推上 `main` 就自動部署到 Cloud Run。全程在 GCP 網頁後台操作，不用裝 `gcloud`。

下面用到的代稱，開始前先記下來：

| 代稱 | 意思 | 例子 |
|---|---|---|
| `<專案名稱>` | GitHub repo 名稱，也當 GCP 專案名稱、Cloud Run 服務名稱 | `nest-template` |
| `<專案ID>` | GCP 建專案時自動產生（首頁「專案 ID」） | `nest-template-518108` |
| `<GitHub帳號>` | GitHub 帳號 | `Arawerawer` |
| `<SUPABASE_URL>` | `.env` 裡的 `SUPABASE_URL` | `https://xxxx.supabase.co` |

---

## 0. 開始前確認

- **程式碼不用改**：模板已經有 `Procfile`（啟動指令）和 `package.json` 的 `gcp-build`（建置時先裝 devDependencies）。兩個都不要刪，刪了部署會失敗。
- 本機是 Node **26.13.1**、npm **11.20.0**（`nvm use 26.13.1` 後用 `node -v`、`npm -v` 確認）。Cloud Run 不用設版本，它會讀 `package.json` 的 `engines`。
- 程式碼已推上 GitHub 的 `main`。
- 本機 `.env` 已經填好，而且 `npm run start:dev` 能跑。

---

## 1. 建 GCP 專案、綁帳單

1. 到 https://console.cloud.google.com 新增專案，名稱填 `<專案名稱>`。
2. 記下首頁顯示的「專案 ID」，也就是 `<專案ID>`。
3. 到「帳單」確認這個專案已經連到帳單帳戶，沒連就按「連結帳單帳戶」。

> 帳單幣別是**台幣**（畫面上只顯示 `$`，但其實是 NT$）。帳單帳戶已有一個「$50 每月預算警告」，是 NT$50、所有專案共用、只寄信不停服務，不用另外設。

---

## 2. 建服務帳戶 `nest-runtime`

Cloud Run 用這個身分執行，它只拿得到資料庫密碼，比預設帳戶安全。

1. 上方搜尋框輸入「服務帳戶」，點「服務帳戶（IAM 與管理）」。
2. **確認左上角是新專案**，不是其他專案。
3. 點「建立服務帳戶」。
4. 名稱填 `nest-runtime`，ID 會自動帶出 → 「建立並繼續」。
5. 「授予專案存取權」**不要選任何角色** → 「繼續」→「完成」。

服務帳戶的 email 是 `nest-runtime@<專案ID>.iam.gserviceaccount.com`，下一步會用到。

---

## 3. 把 `DATABASE_URL` 放進 Secret Manager

### 3-1. 建立密鑰

1. 上方搜尋框輸入 `Secret Manager` 並點進去，出現「啟用」就按啟用。
2. 點「建立密鑰」。
3. 名稱填 `database-url`。
4. 「密鑰值」貼上 `.env` 裡 `DATABASE_URL` 的值：
   - 只貼 `postgresql://...:6543/postgres`，**不要包含前後的雙引號**。
   - 要用 **6543** 那條，不是 5432 的 `MIGRATION_DATABASE_URL`。
   - 結尾不要多貼換行或空白。
5. 其他維持預設 → 「建立密鑰」。

### 3-2. 授權給 `nest-runtime`

1. 在 `database-url` 頁面點「**權限**」分頁（在「備份」和「記錄」中間）。
2. 「授予存取權」→「新增主體」填 `nest-runtime@<專案ID>.iam.gserviceaccount.com`。
3. 角色選「**Secret Manager 密鑰存取者**」→「儲存」。

> 權限列表裡會看到你自己是「擁有者」，那是從專案繼承的，正常。

---

## 4. 建 Cloud Run 服務、接上 GitHub

### 4-1. 連結存放區

1. 上方搜尋框輸入 `Cloud Run` 並點進去，要求啟用 API 就按啟用。
2. 點「**連結存放區**」（或「建立服務」→「從存放區持續部署」）。
3. 選「**Cloud Build**」→「設定 Cloud Build」。
4. 供應商選 GitHub →「驗證」，登入 `<GitHub帳號>`。
5. 跳出安裝「Google Cloud Build」GitHub App 時：
   - 選「**Only select repositories**」，**只勾 `<專案名稱>`** →「Install」。
   - 之前裝過的話，到 GitHub 的 Settings → Applications → Google Cloud Build → Configure，把新 repo 加進去。
6. 回到 GCP，存放區選 `<GitHub帳號>/<專案名稱>`，勾同意 →「下一步」。

### 4-2. 建構設定

| 欄位 | 填什麼 |
|---|---|
| 分支版本 | `^main$` |
| 建構類型 | **Go、Node.js、Python……（透過 Google Cloud 的 Buildpacks）**，不要選 Dockerfile |
| 建構作業的結構定義目錄 | `/` |
| 進入點 | 留空（會用 `Procfile`） |
| 函式目標 | 留空 |

按「儲存」。

### 4-3. 服務設定（第一頁）

| 欄位 | 填什麼 |
|---|---|
| 服務名稱 | `<專案名稱>` |
| 區域 | **`asia-east1`（台灣）**：預設是 `europe-west1`，一定要改 |
| 驗證 | **允許公開存取**：身分驗證由 Nest 的 `AuthGuard` 負責 |

**環境變數**：點「新增變數」

- 名稱 `SUPABASE_URL`，值 `<SUPABASE_URL>`（結尾不要 `/`）
- `PORT` 不用填，Cloud Run 會給

**密鑰**：點「參照密鑰」

- 名稱 `DATABASE_URL`，密鑰選 `database-url`
- 版本**要點開下拉選單選 `1`**：欄位上顯示的「版本 1 *」只是標籤，沒選的話按建立會報「必須選取版本」

### 4-4. 進階設定

**先不要按「建立」**，點「編輯進階設定」，逐一檢查各分頁：

| 分頁 | 設定 |
|---|---|
| 資源調度 | 自動調整資源配置，執行個體下限 **0**、上限 **2**；計費模式「以要求為依據」 |
| 安全性 | 服務帳戶改成 **`nest-runtime`**；驗證是「允許公開存取」 |
| 容器 | 確認 `SUPABASE_URL` 和 `DATABASE_URL`（版本 1）都還在；其他維持預設 |

> 下限設 1 會 24 小時開一台、一直計費。上限 2 是費用天花板，也避免資料庫連線數爆掉。

都確認後按右上角「**建立**」。

---

## 5. 等建置、驗證

1. 服務頁面會顯示三步：「建立服務」→「建立 Cloud Build 觸發條件」→「從存放區建構及部署內容」，第三步大約 3～6 分鐘。
2. 一開始出現的修訂版本是 Google 的佔位映像檔，等建置完成會多一個新版本，接收 100% 的流量，網址也會出現在上方。
3. 驗證：

   ```bash
   curl https://<網址>/health   # 200 {"status":"ok"}
   curl https://<網址>/notes    # 401 Unauthorized
   ```

4. 把網址填進工作區 `CLAUDE.md` 的「共用資源」，以及 Next 的 Nest 網址環境變數。

之後每次推上 `main` 都會自動重新部署。

---

## 6. 設 Cloud Run 支出上限（防止費用爆掉）

執行個體上限 2 只能擋住運算費，**請求數的費用沒有上限**，被惡意狂打時還是可能噴錢。支出上限超過金額就會暫停 Cloud Run，月初自動恢復。

1. 帳單 →「預算和上限」→「建立新的資源群組」。
2. **定義**：選「**強制執行支出上限**」（不是「僅傳送警告」），名稱 `cloud-run-cap`。
3. **範圍**：專案下拉取消全選、**只勾新專案**；服務下拉取消全選、**只勾 `Cloud Run`**（不是 Cloud Run functions）。
4. **金額**：填 `150`（帳單幣別是台幣）。
5. **動作**：通知固定，直接按「完成」。
6. 列表上 `cloud-run-cap` 的「支出上限狀態」顯示「已設定」就完成了。

> 暫停不是即時的，超過後還會延遲一段時間才停，期間的費用照付。被停的時候 API 全部不能用；要提早恢復，就到這個預算頁面按「解除支出上限」。

---

## 常見問題

| 狀況 | 處理 |
|---|---|
| 建立時出現 `iam.serviceaccounts.actAs` 權限錯誤 | Cloud Build 沒權限用 `nest-runtime` 部署：到服務帳戶 `nest-runtime` →「權限」，給 Cloud Build 使用的服務帳戶「服務帳戶使用者」角色 |
| 建置失敗，`nest: not found` | `package.json` 的 `gcp-build` 被刪了 |
| 建置成功但容器起不來 | `Procfile` 被刪了，或 `dist/main.js` 路徑變了 |
| 容器起不來，log 顯示環境變數錯誤 | 密鑰值多了引號或換行：到 Secret Manager 新增版本，再把 Cloud Run 的密鑰版本改成新版號 |
| API 突然全部不通，但最近沒改程式 | 可能被支出上限停掉了：到「預算和上限」看 `cloud-run-cap` 的狀態 |
| GitHub 驗證出現 `redirect_uri is not associated` | 到 Cloud Build →「存放區」重設 GitHub 連線，或用無痕視窗再試 |

## 改資料庫密碼

Secret Manager → `database-url` →「新增版本」貼上新值 → Cloud Run 服務「編輯並部署新的修訂版本」→ 把 `DATABASE_URL` 的版本改成新版號 → 部署。
