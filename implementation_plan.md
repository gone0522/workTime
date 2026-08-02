# 工時管理系統 (WorkTime System) — 實作計畫

根據 2026/07/02 BA 需求分析文件，建立一個涵蓋專案管理、年度業績、月度業績追蹤、公費管理、工時分配的完整系統。

---

## User Review Required

> [!IMPORTANT]
> 以下標記 ❓ 的問題需要您確認後才能開始開發。請逐一回覆。

---

## Open Questions

### Q1 — 技術選型

> [!IMPORTANT]
> **這個系統要以什麼形式開發？**
> - **選項 A (建議)**: 純前端 Single-Page App（HTML + CSS + JavaScript），資料存放在 `localStorage` / IndexedDB，不需後端伺服器。適合個人或小團隊使用。
> - **選項 B**: 使用 Vite + React 框架，前端 SPA + 本地存儲。
> - **選項 C**: 前後端分離（Node.js + SQLite / PostgreSQL），適合多人協作。
>
> 目前需求看起來像是**個人/小團隊管理工具**，建議選 A 或 B。

### Q2 — 資料來源與匯入

> [!IMPORTANT]
> 需求中提到的外部資料來源：
> 1. **EIS Report (Revenue and WIP reconciliation report)** — 這個報表是什麼格式？Excel(.xlsx)、CSV、PDF？
> 2. **EIS Report (Time Detail Report)** — 同上，報表格式？
> 3. **Billing Rate PDF** (`FY27 Billing rate and Std cost rate_confirmed_20260622.pdf`) — 是否可以提供此文件？需手動輸入還是自動解析？
>
> 這些資料來源決定了是否需要檔案匯入功能（Excel/CSV parser）。

### Q3 — 多使用者 vs 個人使用

> [!WARNING]
> 需求提到有多位同事（L同事、C同事等），以及不同職級（P, SM/AD, M, SA, Associate）。
> - 這個系統是**一位管理者**使用來追蹤團隊所有人的工時？
> - 還是**每位成員**各自登入使用？
>
> 這會影響是否需要使用者認證、權限控管機制。

### Q4 — 會計年度定義確認

> [!IMPORTANT]
> 需求中提到 `FY26 = 2025/07/01 ~ 2026/06/30`。
> - 請確認：FY27 = 2026/07/01 ~ 2027/06/30，以此類推？
> - 系統是否需要支援切換不同 FY 的檢視？

### Q5 — 年度轉換流程

> [!WARNING]
> 年度轉換的需求描述了一個較複雜的狀態流轉：
> 1. 已結束的 code → 狀態改為「已結轉至下年度」
> 2. 有剩餘公費的專案 → 複製一筆新記錄 + 修改原記錄
>
> 請確認：
> - 年度轉換是否為一次性操作（每年執行一次）？
> - 轉換後是否還需要看到舊年度的原始記錄？（歷史紀錄保留）
> - 「需要到公司系統下載 EIS Report 進行數值修改」→ 修改後的結果是要匯回系統還是僅在公司系統操作？

### Q6 — ECR 規則

> [!IMPORTANT]
> 需求中提到 ECR 相關規則（EP 投入 < 2%、Second partner = 0%、EM < 10%），這些是：
> - **硬性驗證規則**（系統自動檢查並警告）？
> - 還是僅作為**參考指引**（顯示在 UI 上供人工判斷）？

### Q7 — 股票獨立性規則

> [!IMPORTANT]
> 「承接專案期間 +6 個月，專案成員不得持有該客戶股票」
> - 這個規則需要系統自動追蹤並提醒嗎？
> - 還是僅作為注意事項顯示？

---

## 領域模型 (Domain Model)

基於需求分析，識別以下核心領域概念：

### 核心實體 (Entities)

| 實體 | 說明 | 關鍵屬性 |
|------|------|----------|
| **Engagement** (專案) | 一個簽約的顧問案件 | client_code, client_name, job_year, job_code, job_name, status, r_rate, total_est_net_fee, start_date, end_date |
| **RevenueAllocation** (收入分配) | 專案收入在不同年度的分配 | fy_carryover, fy_new, fy_opportunity, fy_reserved_next, fy_usable_current |
| **MonthlyTarget** (月度目標) | 月度業績目標設定 | fy_year, month, target_amount, cumulative_target |
| **MonthlyActual** (月度實際) | 月度業績實際數值 | fy_year, month, actual_amount, cumulative_actual |
| **ProjectMonthlyBilling** (專案月度公費) | 各專案每月的公費安排 | engagement_id, month, planned_amount, actual_amount |
| **TeamMember** (團隊成員) | 專案成員 | name, grade, billing_rate |
| **TimeEntry** (工時記錄) | 個人在特定專案的工時 | member_id, engagement_id, date, hours |
| **BillingRate** (計費費率) | 各職級的每小時費率 | grade, rate_per_hour, effective_from |

### 關鍵計算公式

```
公費 = billing_rate × 專案時數 × r_rate

U-rate = 當月敲的總工時 / (當月工作天數×8 - 個人請假時數)

已簽約金額 = Σ(狀態為 Open 的專案金額)
           = FY25留下 + FY26新增 + FY26機會

驗證: 今年度金額 + 明年度金額 = 已簽約金額
```

### 狀態機 — 專案狀態

```
空白 → Open → Doing → Closed
                  ↓
           已結轉至下年度
                  ↓
             新年度轉換
```

---

## Proposed Changes

### Phase 1 — 基礎架構與專案管理 (Module O)

建立專案的核心結構與專案管理 CRUD 介面。

#### [NEW] [index.html](file:///c:/Users/HP/Documents/workspace/workTime/index.html)
- 主頁面入口，SPA 路由
- 側邊導航欄：專案管理 / 年度業績 / 月度業績 / 專案公費 / 工時分配 / 實際工時
- 頂部顯示當前 FY 與切換

#### [NEW] [index.css](file:///c:/Users/HP/Documents/workspace/workTime/index.css)
- 設計系統：色彩變數、字型、間距、陰影
- 深色模式支援
- 表格、表單、卡片等共用元件樣式
- Glassmorphism 效果的面板

#### [NEW] [js/app.js](file:///c:/Users/HP/Documents/workspace/workTime/js/app.js)
- SPA 路由控制
- 模組載入管理

#### [NEW] [js/store.js](file:///c:/Users/HP/Documents/workspace/workTime/js/store.js)
- 資料存儲層（localStorage / IndexedDB）
- 資料模型定義
- CRUD 操作封裝

#### [NEW] [js/modules/project-management.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/project-management.js)
- 專案清單列表（可排序、篩選）
- 新增 / 編輯 / 刪除專案
- 欄位：status, 建立日期, client_code, client_name, job_year, job_code, job_name, start_date, end_date, r_rate, total_est_net_fee, OPE, total_job_revenue
- 新增欄位：engagement_partner, engagement_manager, second_partner, others
- 收入分配：FY25留下, FY26新增, FY26機會, 預留FY27, FY26可敲

---

### Phase 2 — 年度業績 (Module A)

#### [NEW] [js/modules/annual-performance.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/annual-performance.js)
- 年度業績儀表板
- 已簽約金額自動加總（依狀態 Open 的專案）
- 依收入來源分類：FY25留下 / FY26新增 / FY26機會
- 今年度使用額度 vs 預留明年度額度
- 驗證邏輯：今年度 + 明年度 = 已簽約金額
- 專案清單明細展開

---

### Phase 3 — 月度業績 (Module B)

#### [NEW] [js/modules/monthly-performance.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/monthly-performance.js)
- 年度目標設定（如 FY27: 4,400 萬）
- 平均每月公費自動計算
- 12 個月的目標 vs 實際對照表
- 累計數值自動加總
- 圖表：目標 vs 實際趨勢折線圖

---

### Phase 4 — 專案月度公費 (Module C)

#### [NEW] [js/modules/project-billing.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/project-billing.js)
- 專案清單：顯示總收入、今年度可敲金額
- 各月平均分配計算（總金額 / 專案月數）
- 可手動調整每月分配
- 實際已敲金額記錄

---

### Phase 5 — 工時分配與 U-Rate (Module D)

#### [NEW] [js/modules/time-allocation.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/time-allocation.js)
- 各專案月度認列目標（連結 Module C）
- 人員時數記錄：member × project × month
- 公費計算：billing_rate × hours × r_rate
- U-rate 計算與顯示
- 職級 U-rate 目標對照（P: 30%, SM/AD: 50%, M: 70%）
- ECR 規則提示

#### [NEW] [js/modules/billing-rates.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/billing-rates.js)
- 職級費率管理（可更新）
- 各職級 billing rate 設定

---

### Phase 6 — 實際工時 (Module E)

#### [NEW] [js/modules/actual-hours.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/actual-hours.js)
- EIS Report 匯入（格式待確認 — 見 Q2）
- 實際工時記錄顯示
- 與 Module D 對照比較

---

### Phase 7 — 年度轉換 (跨模組)

#### [NEW] [js/modules/year-transition.js](file:///c:/Users/HP/Documents/workspace/workTime/js/modules/year-transition.js)
- 年度轉換精靈（wizard）
- 自動識別需轉換的專案
- 批次狀態更新
- 公費餘額自動複製與分拆

---

### 共用模組

#### [NEW] [js/utils/calculations.js](file:///c:/Users/HP/Documents/workspace/workTime/js/utils/calculations.js)
- 所有計算公式封裝（公費、U-rate、加總等）

#### [NEW] [js/utils/formatters.js](file:///c:/Users/HP/Documents/workspace/workTime/js/utils/formatters.js)
- 金額格式化（千分位）
- 日期格式化
- 百分比格式化

#### [NEW] [js/utils/charts.js](file:///c:/Users/HP/Documents/workspace/workTime/js/utils/charts.js)
- 圖表繪製（使用 Canvas API 或 Chart.js）

---

## 開發順序與里程碑

```mermaid
gantt
    title 工時系統開發里程碑
    dateFormat  YYYY-MM-DD
    section Phase 1
    基礎架構 & 設計系統    :p1a, 2026-08-03, 1d
    專案管理 CRUD          :p1b, after p1a, 1d
    section Phase 2
    年度業績儀表板          :p2, after p1b, 1d
    section Phase 3
    月度業績追蹤            :p3, after p2, 1d
    section Phase 4
    專案月度公費            :p4, after p3, 1d
    section Phase 5
    工時分配 & U-Rate       :p5, after p4, 1d
    section Phase 6
    實際工時匯入            :p6, after p5, 1d
    section Phase 7
    年度轉換                :p7, after p6, 1d
```

---

## Verification Plan

### Automated Tests
- 計算公式單元測試（公費計算、U-rate、年度加總）
- 驗證邏輯測試（今年度 + 明年度 = 已簽約金額）

### Manual Verification
- 使用需求文件中的範例資料建入系統
- 驗證專案清單顯示正確
- 驗證年度業績加總數字正確（已簽約 51,656,903 = FY25 11,221,903 + FY26 40,435,000）
- 驗證月度目標累計正確（累計至 6 月 = 44,000,000）
- 驗證公費計算公式：4,725 × 8 × 35% = 13,230 ✓
- 驗證 U-rate 計算：80/(160-0) = 50% ✓、80/(160-40) = 66.7% ✓
