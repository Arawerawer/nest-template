# nest-template

前後端分離專案的 NestJS 後端模板：輕量 DDD、Supabase Postgres + Auth（只驗 JWT），部署在 Cloud Run（推上 `main` 自動部署）。

---

## 技術棧

- NestJS 12（ESM）、TypeScript
- Drizzle ORM + postgres.js（Supabase Postgres）
- jose（用 Supabase JWKS 驗 JWT）
- zod（環境變數、API 格式）
- Vitest、oxlint、Prettier

---

## 檔案結構

```
nest-template/
├── src/
│   ├── main.ts                    # 啟動
│   ├── app.module.ts              # 組裝 shared + 各領域，註冊全域 pipe、filter
│   ├── shared/                    # 跨領域、和商業規則無關
│   │   ├── config/                # 環境變數（zod 驗證）
│   │   ├── auth/                  # AuthGuard、@Public()、@CurrentUser()
│   │   ├── database/              # Drizzle 連線
│   │   ├── domain/                # domain 錯誤的基底 class
│   │   ├── http/                  # domain 錯誤 → HTTP 狀態碼
│   │   └── health/                # GET /health
│   └── modules/                   # 一個領域一個資料夾
│       └── notes/
│           ├── notes.module.ts
│           ├── domain/            # Note entity（規則）、repository 介面、錯誤
│           ├── application/       # 一個動作一個檔：列表、新增、修改、刪除
│           ├── infrastructure/    # notes.table.ts（資料表定義）、repository 實作
│           └── presentation/      # controller、zod request／回傳格式
├── test/                          # e2e 測試
├── drizzle/                       # migration SQL（drizzle-kit 產生，要進 git）
├── drizzle.config.ts              # drizzle-kit 設定（走 5432）
├── .env.example                   # 環境變數範本
├── .node-version / .npmrc         # 鎖 Node、npm 版本
├── Procfile                       # Cloud Run 啟動指令（node dist/main.js）
├── DEPLOY.md                      # Cloud Run 從零開通步驟
├── .claude/skills/                # Nest 官方 AI skills
├── AGENTS.md                      # Nest 產生的 AI 說明
└── CLAUDE.md                      # 專案規則（和 AGENTS.md 衝突時以它為準）
```

---

## 開發環境

1. Node **26.13.1**、npm **11.20.0**：`nvm install 26.13.1` → `nvm use 26.13.1`。npm 版本不符時安裝會直接報錯。
2. `npm install`
3. 複製 `.env.example` 成 `.env`，到 Supabase 後台 → Connect 取得連線字串填入。
   - 密碼含 `@`、`#`、`/`、`:` 時要先做 URL 編碼（`@` → `%40`）。
   - `sb_secret_` 開頭的 secret key 用不到，不要放進來。
4. `npm run db:migrate` 建表（會改到 `.env` 指向的資料庫）。
5. `npm run start:dev`，打開 `http://localhost:3001/health`。

部署到 Cloud Run：照 [DEPLOY.md](DEPLOY.md) 從零開通。

---

## 常用指令

```bash
npm run start:dev     # 開發伺服器 http://localhost:3001
npm run typecheck     # 型別檢查
npm run lint          # oxlint
npm test              # 單元測試
npm run test:e2e      # e2e 測試（不連真的 Supabase）
npm run db:generate   # 比對 *.table.ts，產生 migration SQL
npm run db:migrate    # 套用 migration 到資料庫
```

---

## API

| 方法 | 路徑 | 登入 | 說明 |
|---|---|---|---|
| GET | `/health` | 不用 | 程式是否活著 |
| GET | `/notes` | 要 | 自己的筆記，新的在前 |
| POST | `/notes` | 要 | 新增（`title` 必填、`content`），回 201 |
| PATCH | `/notes/:id` | 要 | 修改，只改有傳的欄位 |
| DELETE | `/notes/:id` | 要 | 刪除，回 204 |
