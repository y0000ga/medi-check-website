# Medi Check Frontend

藥品提醒與服藥管理 Web App 的前端專案，透過 WebView 嵌入行動端。

## 技術棧

- **框架**：[Nuxt 3](https://nuxt.com/) + Vue 3 + TypeScript
- **UI**：[Nuxt UI](https://ui.nuxt.com/)（基於 Tailwind CSS）
- **設計系統**：Healing Touch（詳見 `shared-docs/DESIGN.md`）
- **字體**：Be Vietnam Pro

## 開始使用

### 安裝依賴

```bash
npm install
```

### 環境設定

建立 `.env` 並設定後端 API 位置：

```env
NUXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

### 啟動開發伺服器

```bash
npm run dev
```

應用程式會在 [http://localhost:3000](http://localhost:3000) 啟動。

## 常用指令

| 指令 | 說明 |
|------|------|
| `npm run dev` | 啟動開發伺服器（含 Hot Reload） |
| `npm run build` | 建置正式版本 |
| `npm run preview` | 預覽建置後的結果 |
| `npm run generate` | 產生靜態站台 |

## 專案結構

```
├── assets/css/         # Tailwind 全域樣式
├── components/         # 共用與業務元件
│   └── auth/           # 登入/註冊相關元件
├── constants/          # 路由常數等全域常數
├── layouts/            # auth（無側欄）/ default（有側欄）
├── pages/              # 頁面元件（自動路由）
├── utils/              # 表單驗證等工具函式
├── nuxt.config.ts      # Nuxt 設定
└── tailwind.config.js  # Tailwind 設定
```

## 主要頁面路由

| 路由 | 說明 |
|------|------|
| `/` | 首頁（今日服藥事件） |
| `/login` | 登入 |
| `/register` | 註冊 |
| `/medications` | 藥品管理 |
| `/schedules` | 提醒排程管理 |
| `/histories` | 服藥紀錄 |
| `/care-relationships` | 照護關係與邀請管理 |
| `/settings` | 帳號設定 |

## 相關文件

| 文件 | 路徑 |
|------|------|
| 產品規格書 | `shared-docs/Medi_Check_產品規格書.md` |
| 技術規格書 | `shared-docs/Medi_Check_技術規格書.md` |
| 設計系統 | `shared-docs/DESIGN.md` |
| Agent 開發指引 | `AGENT_CONTEXT.md` |

後端 API Schema（OpenAPI）：`https://raw.githubusercontent.com/y0000ga/medi-check-backend/main/docs/openapi.json`
