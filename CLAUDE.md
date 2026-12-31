# CLAUDE.md

@AGENTS.md

## 專案定位

NestJS 後端模板：開新專案時 clone 下來，靠 AI 快速開發，之後部署到 Cloud Run。

- CRUD 與商業邏輯全在這裡，直連 Supabase Postgres；不用 Supabase 的 Data API、Storage、Realtime。
- 只認 `Authorization: Bearer <Supabase JWT>`，不處理 cookie，不做登入／註冊。
- 路由不加 `/api` 前綴；不開 CORS（瀏覽器不會直接打這個服務）。

## 和 AGENTS.md、`.claude/skills` 衝突時，以這份為準

AGENTS.md 和官方 skills 是通用寫法，這個專案不一樣的地方：

- 分層用下面的輕量 DDD，不用 controller + service。
- 驗證 JWT 用 `jose` + 自己的 `AuthGuard`，**不用** `@nestjs/authentication`（登入由 Supabase 負責）。
- 資料庫用 `drizzle-orm` 0.45 穩定版 + `postgres`，**不用** `@nestjs/drizzle` 和 Drizzle v1 RC。
- 沒有裝 Observe、Swagger、Mau；沒問過使用者不要加。
- AGENTS.md 提到的 `AppController`、`AppService` 已刪除。

## 分層規則（`src/modules/<領域>/`）

依賴方向：`presentation → application → domain ← infrastructure`

| 層 | 放什麼 | 限制 |
|---|---|---|
| `domain/` | entity、value object、repository 介面（abstract class）、錯誤 | 純 TS，不 import Nest、Drizzle 或任何外層 |
| `application/` | 一個 use case 一個檔 | 只協調，規則寫在 entity |
| `infrastructure/` | table 定義、mapper、repository 實作 | 資料庫相關都在這 |
| `presentation/` | controller、zod schema | 只處理 HTTP |

- **寫入**走 entity + repository；**讀取**（`*.query.ts`）直接查 DB 回 DTO，可以 import `infrastructure/*.table.ts`。
- repository 介面用 abstract class 當 token（`{ provide: NoteRepository, useClass: DrizzleNoteRepository }`），不寫 `@Inject()`。
- domain 錯誤繼承 `shared/domain/domain-error.ts` 並設 `kind`，`DomainErrorFilter` 會轉成 404／403／400。
- 新增領域照 `modules/notes/` 的結構做；跨領域且和商業規則無關的才放 `shared/`。
- 先不做：`@nestjs/cqrs`、domain events、saga。目前每次寫入只有一句 SQL，不需要交易；一次要寫多張表時再加 `@nestjs-cls/transactional`。
- 必填、長度這類規則只寫在 entity；`presentation/*.schemas.ts` 的 request schema 只檢查型別。
- 別人的資料和不存在的資料一律回 404，不回 403，避免讓人猜出別人有哪些資料。

## 權限（重要）

Nest 用 `postgres` 角色連線，**會繞過 RLS**。每個查詢都要加 `user_id` 條件，寫入要在 entity 檢查擁有者，並補測試（參考 `list-notes.query.spec.ts`、`drizzle-note.repository.spec.ts`）。

## Auth

- `AuthGuard` 是全域 guard：所有端點預設要登入，不用登入的加 `@Public()`；使用者 id 用 `@CurrentUser()` 取得。
- 檢查 `iss`（`<SUPABASE_URL>/auth/v1`）、`aud`（`authenticated`）、`exp`、`sub`。
- 抓不到 JWKS 回 500，不回 401。

## 資料庫

- 執行時走 Transaction pooler（6543，`DATABASE_URL`，`prepare: false`）；migration 走 Session pooler（5432，`MIGRATION_DATABASE_URL`）。
- 注入資料庫：import `DatabaseModule`，constructor 寫 `db: PostgresJsDatabase`（不可以用 `import type`）。
- 改 schema：改 `*.table.ts` → `npm run db:generate` → 看過 SQL → `npm run db:migrate`。**`db:migrate` 會改到真的資料庫，跑之前要先問使用者**；不用 `drizzle-kit push`，不在 Supabase 後台手動改表。
- `*.table.ts` 不要 import 有副作用的檔案（drizzle-kit 會直接載入它）。
- 每張表都加 `.enableRLS()`，使用者欄位用外鍵指到 `authUsers.id`（`onDelete: 'cascade'`）；產生的 SQL 不能出現 `CREATE TABLE "auth"."users"`。

## 驗證

- request 用 zod：`@Body({ schema })`、`@Param('id', { schema })`，全域 `StandardSchemaValidationPipe` 已註冊在 `app.module.ts`。
- 環境變數在 `shared/config/env.schema.ts`；新增時 `.env.example` 一起改。

## 版本

- Node 26.13.1、npm 11.20.0，鎖在 `.node-version`、`.npmrc`、`package.json` 的 `packageManager` 和 `engines`，升級時一起改。
- `engines.node` 寫 `26.x`：給 Cloud Run buildpack 選版本，寫死精確版本可能找不到。
- `postgres` 停在 3.x：沒有驗證過 4.x 和 `drizzle-orm` 0.45 的搭配。
- ESM：相對 import 結尾要加 `.js`。

## 指令

- `npm run typecheck`、`npm run lint`、`npm test`、`npm run test:e2e`：改完都要跑。e2e 不會連到真的 Supabase。
- `npm run format`：Prettier（單引號、每行 100 字），寫完 code 跑一次。
- `npm run start:dev`、`npm run build`：由使用者自己跑，不要代跑。

## 部署（Cloud Run，已上線）

- 從零開通的步驟（給使用者照著點）在 `DEPLOY.md`；部署設定有變動時一起更新。

- 網址 `https://nest-template-921427723551.asia-east1.run.app`；GCP 專案 ID `nest-template-518108`，服務名 `nest-template`。
- 區域 `asia-east1`（台灣）；在 GCP 網頁後台接 GitHub 自動部署（Cloud Build trigger，分支 `^main$`），不用先裝 `gcloud`。**推上 `main` 就會自動部署。**
- 執行身分是服務帳戶 `nest-runtime`（只有 `database-url` 密鑰的「密鑰存取者」）；`DATABASE_URL` 從 Secret Manager 密鑰 `database-url` 版本 1 讀，改密碼時新增版本並把 Cloud Run 指到新版本。`SUPABASE_URL` 是一般環境變數。
- 允許公開存取（身分驗證由 `AuthGuard` 負責）；執行個體 0～2、以要求計費。
- 費用：帳單幣別是台幣；帳單帳戶有一個整個帳戶共用的 NT$50 預算通知（只寄信不停服務）；另設 Cloud Run 支出上限 `cloud-run-cap` NT$150（只管這個專案的 Cloud Run，超過就暫停服務、月初自動恢復，不是即時生效）。API 突然全部不通時先檢查是不是被停了。
- 先試 buildpacks，不寫 Dockerfile；buildpack 照 `engines.node` 選 Node 版本、`engines.npm` 選 npm 版本（不讀 `.node-version`、`packageManager`）。Cloud Run 2026-11-23 起 Node 26 GA。
  - buildpack 預設跑 `npm start`（`nest start` 需要 devDependencies）且只裝正式依賴，所以用 `Procfile`（`web: node dist/main.js`）指定啟動指令，用 `gcp-build` script 讓它先裝 devDependencies 再 `nest build`。兩個都不要刪。
- 要設的環境變數：`SUPABASE_URL`、`DATABASE_URL`（6543）；`MIGRATION_DATABASE_URL` 不用設，`PORT` 由 Cloud Run 給。
- Cloud Run 只有 IPv4，Supabase 免費方案直連只有 IPv6，資料庫一定走 pooler。
- migration 不在部署時自動跑，改 schema 時由本機 `npm run db:migrate`（先問使用者）。
- 部署後驗證：`GET /health` 200、`GET /notes` 不帶 token 401。

## 進度

- ✅ 最小版（2026-12-08）：JWKS Guard、`GET /health`、`GET /notes`；`notes` 表已在 Supabase 建好（migration `0000_create_notes`）。
- ✅ 部署到 Cloud Run（2026-12-31）：正式 `/health` 200、`/notes` 未登入 401 已驗證。
- ⏳ 筆記 CRUD（2026-12-31 寫完並推上 `main`）：`POST /notes`、`PATCH /notes/:id`、`DELETE /notes/:id`；單元和 e2e 測試通過，登入後實際寫入資料庫的結果待確認。
- WebSocket ＋ Redis：**模板先不做**，有專案需要（聊天、棋牌這類回合制對戰、協作）再加。

## 要加 WebSocket 時（2026-12-31 查過官方文件，尚未實作）

- 全域 `AuthGuard` 也會套用到 gateway，但目前只讀 HTTP header，直接加 gateway 會壞；`@CurrentUser()` 也要一起支援 WebSocket。
- 驗證用一次性票：先用 Bearer 打 API 換票（約 30 秒過期），連線時帶票；瀏覽器的 WebSocket 不能帶 `Authorization`。在 Socket.IO 的 `server.use()` 驗證，不要靠 `handleConnection()` 擋（Nest 不會等它完成）。
- 要開 CORS／Origin 白名單，上面「不開 CORS」的規則到時要改。
- 套件：`@nestjs/websockets`、`@nestjs/platform-socket.io`；多個執行個體才需要 `@socket.io/redis-adapter`。client 設 `transports: ['websocket']`。
- Redis adapter 只轉發訊息，不同步狀態；對戰狀態要存資料庫或 Redis。動作類即時對戰不要放 Nest，改用 Cloudflare Durable Objects。
- Redis 選 Upstash 東京（免費版每月 50 萬個指令）；BullMQ 閒置也會一直讀 Redis，先不要裝。
- 費用：有連線開著 Cloud Run 就持續計費，一台整月約 US$50（基準價粗估，台灣價格未確認），會碰到 `cloud-run-cap` NT$150 上限而整個 API 停掉。做法：只在需要的頁面連線、背景或閒置就斷線、執行個體上限設 1；上線前先和使用者確認支出上限。
- Cloud Run 單次連線最長 60 分鐘（預設 5 分鐘，要調），client 一定要能自動重連並重新換票。

## 文件維護

新增、刪除或搬移資料夾與重要檔案時，同步更新 `README.md` 的「檔案結構」。
