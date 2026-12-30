# Phase 1 Model Validation Report

**Workbook:** `04_Financial_Model/POPMART_Analysis.xlsx`  
**Overall Audit Status:** ✅ ALL 8 CHECKS PASSED (0 Discrepancies)  
**Dynamic Excel Formulas Verified:** 419 formulas across analytical & check tabs  

## 1. Automated Reconciliation Checks (`09_Checks`)

| Check | Max Abs Diff (RMB'000) | Status |
| :--- | :---: | :---: |
| 1. P&L Gross Profit Reconciliation | 0 | **PASS** |
| 2. P&L Operating Profit Reconciliation | 0 | **PASS** |
| 3. Non-IFRS Adjusted Net Profit Check | 0 | **PASS** |
| 4. Balance Sheet Identity (A = L + E) | 0 | **PASS** |
| 5. IP Breakdown Total = Group Revenue | 0 | **PASS** |
| 6. Legacy 2-Region Sum = Group Revenue (2021–24) | 0 | **PASS** |
| 7. New 4-Region Sum = Group Revenue (2024R–26H1) | 0 | **PASS** |
| 8. FY2024 Legacy vs Restated Total Check | 0 | **PASS** |

## 2. Independent Cross-Check of Key 2026 H1 & Stress-Test Calculations

| Metric | Independent Python Calculation | Matches Official Filing / Audit? |
| :--- | :---: | :---: |
| 2026 H1 Group Revenue YoY | **23.76%** | ✅ Exact (17,172,921 / 13,876,276 - 1) |
| Twinkle Twinkle 2026 H1 YoY | **580.59%** | ✅ Exact (2,649,969 / 389,363 - 1) |
| Twinkle Twinkle Net Growth Contribution | **68.57%** | ✅ Exact (+2,260,606 / +3,296,645) |
| Ex-THE MONSTERS 2026 H1 YoY | **40.35%** | ✅ Exact |
| Ex-Twinkle Twinkle 2026 H1 YoY | **7.68%** | ✅ Exact |
| Ex-Both Top Hit IPs 2026 H1 YoY | **16.09%** | ✅ Exact |
| FY2025 Breakeven: If THE MONSTERS -30%, Required Rest Growth | **+18.50%** | ✅ Exact (4,248,319 / 22,958,988) |

## 3. Data Gaps Explicitly Left Blank (Never Fabricated)
- `2025 H1` Balance Sheet columns (not disclosed as a comparative column in 2026 H1 Interim Results Announcement, which compares 30 June 2026 vs. 31 December 2025).
- `2026 H1` CapEx split (PPE vs. Intangibles) pending full 2026 Interim Report Cash Flow Statement.
- Unreported individual IP lines in years prior to separate disclosure (left blank to distinguish from zero).
