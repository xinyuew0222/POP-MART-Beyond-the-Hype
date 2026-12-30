"""
Historical pre-audit replica only. Never use these outputs as current data.
Build Phase 1 Excel deliverables for:
POP MART — Beyond the Hype: Can POP MART Build a Sustainable IP Portfolio?

Generates:
1. 02_Sources/Source_Register.xlsx
2. 03_Data/Data_Dictionary.xlsx
3. 04_Financial_Model/POPMART_Analysis.xlsx

All raw financial figures are entered in RMB'000 directly from official HKEX filings
stored in 02_Sources/ with exact PDF page traceability.
"""

import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Isolate the historical generator from the reviewed model, including when imported.
# Reproduce the current audit via ../Validation/validate_phase1_model.py instead.
from tempfile import mkdtemp

BASE_DIR = mkdtemp(prefix="popmart_pre_audit_")
for folder in ("02_Sources", "03_Data", "04_Financial_Model"):
    os.makedirs(os.path.join(BASE_DIR, folder))

# --- Shared Visual Styling (Clean Institutional / Consulting Palette) ---
NAVY = "1B365D"
SLATE_BG = "E8EEF5"
LIGHT_GRAY = "F7F9FC"
ASSUMP_BG = "FFF9DB"
PASS_BG = "E6F4EA"
PASS_FG = "137333"
FAIL_BG = "FCE8E6"
FAIL_FG = "C5221F"
BORDER_COLOR = "D0D7DE"

FONT_FAMILY = "Calibri"
F_TITLE = Font(name=FONT_FAMILY, size=14, bold=True, color=NAVY)
F_SUBTITLE = Font(name=FONT_FAMILY, size=10, italic=True, color="4A5568")
F_HEADER = Font(name=FONT_FAMILY, size=10, bold=True, color="FFFFFF")
F_SECTION = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)
F_RAW = Font(name=FONT_FAMILY, size=10, color="0000FF")          # Blue = Hardcoded raw filing input
F_RAW_BOLD = Font(name=FONT_FAMILY, size=10, bold=True, color="0000FF")
F_FORMULA = Font(name=FONT_FAMILY, size=10, color="000000")      # Black = Formula output
F_FORMULA_BOLD = Font(name=FONT_FAMILY, size=10, bold=True, color="000000")
F_ASSUMP = Font(name=FONT_FAMILY, size=10, bold=True, color="0000FF")
F_NOTE = Font(name=FONT_FAMILY, size=9, italic=True, color="555555")
F_TEXT = Font(name=FONT_FAMILY, size=10, color="1F2937")
F_PASS = Font(name=FONT_FAMILY, size=10, bold=True, color=PASS_FG)
F_FAIL = Font(name=FONT_FAMILY, size=10, bold=True, color=FAIL_FG)

FILL_HEADER = PatternFill("solid", fgColor=NAVY)
FILL_SECTION = PatternFill("solid", fgColor=SLATE_BG)
FILL_ZEBRA = PatternFill("solid", fgColor=LIGHT_GRAY)
FILL_ASSUMP = PatternFill("solid", fgColor=ASSUMP_BG)
FILL_PASS = PatternFill("solid", fgColor=PASS_BG)

THIN_SIDE = Side(style="thin", color=BORDER_COLOR)
MED_NAVY = Side(style="medium", color=NAVY)
BORDER_CELL = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
BORDER_TOTAL = Border(top=THIN_SIDE, bottom=Side(style="double", color=NAVY))

FMT_INT = "#,##0;(#,##0);\"-\""
FMT_DEC1 = "#,##0.0;(#,##0.0);\"-\""
FMT_PCT = "0.0%"
FMT_PCT2 = "0.00%"
FMT_MULT = "0.00\"x\""


def style_table_header(ws, row_idx, max_col):
    ws.row_dimensions[row_idx].height = 24
    for c in range(1, max_col + 1):
        cell = ws.cell(row=row_idx, column=c)
        cell.font = F_HEADER
        cell.fill = FILL_HEADER
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = BORDER_CELL


def style_section_row(ws, row_idx, title, max_col):
    ws.row_dimensions[row_idx].height = 20
    ws.cell(row=row_idx, column=1, value=title)
    for c in range(1, max_col + 1):
        cell = ws.cell(row=row_idx, column=c)
        cell.font = F_SECTION
        cell.fill = FILL_SECTION
        cell.border = BORDER_CELL
        if c == 1:
            cell.alignment = Alignment(horizontal="left", vertical="center")


def auto_fit_columns(ws, min_width=12, max_width=55, overrides=None):
    overrides = overrides or {}
    for col in ws.columns:
        col_idx = col[0].column
        col_letter = get_column_letter(col_idx)
        if col_idx in overrides:
            ws.column_dimensions[col_letter].width = overrides[col_idx]
            continue
        max_len = 0
        for cell in col:
            val = "" if cell.value is None else str(cell.value)
            if val.startswith("="):
                val = "12,345,678"
            max_len = max(max_len, min(len(val), max_width))
        ws.column_dimensions[col_letter].width = max(min_width, min(max_len + 4, max_width))


# ==============================================================================
# SOURCE REGISTER DATA (Shared by Source_Register.xlsx & POPMART_Analysis.xlsx)
# ==============================================================================
SOURCES = [
    ("SRC-01", "POP MART (09992.HK)", "Annual Results Announcement (FY2022, incl. FY2021)", "FY2021–FY2022", "2023-03-29", "Audited (Extracted)", "RMB'000", "P&L p.2; BS p.4–5; Channels p.18–21; IP p.22; Non-IFRS p.25; Working Capital p.26", "https://www1.hkexnews.hk/listedco/listconews/sehk/2023/0329/2023032900311.pdf", "02_Sources/Annual_Reports/POPMART_2022_Annual_Results_Announcement.pdf", "Legacy IP basis (Proprietary / Exclusive / Non-exclusive) & Legacy 2-region basis"),
    ("SRC-02", "POP MART (09992.HK)", "Annual Report 2022 (Full Audited)", "FY2021–FY2022", "2023-04-21", "Audited", "RMB'000", "Consolidated Statement of Cash Flows p.185 (PDF p.186)", "http://www.hkexnews.hk/listedco/listconews/sehk/2023/0421/2023042100897.pdf", "02_Sources/Annual_Reports/POPMART_2022_Annual_Report.pdf", "Primary source for FY2021–FY2022 OCF and CapEx"),
    ("SRC-03", "POP MART (09992.HK)", "Annual Results Announcement (FY2024, incl. FY2023)", "FY2023–FY2024", "2025-03-26", "Audited (Extracted)", "RMB'000", "P&L p.2; BS p.4–5; Regions p.29; IP p.30; Non-IFRS & Inventory p.34", "https://www1.hkexnews.hk/listedco/listconews/sehk/2025/0326/2025032600227.pdf", "02_Sources/Annual_Reports/POPMART_2024_Annual_Results_Announcement.pdf", "New IP basis (Artist IPs vs Licensed IPs); Legacy 2-region basis (Mainland China vs HKMT & Overseas)"),
    ("SRC-04", "POP MART (09992.HK)", "Annual Report 2024 (Full Audited)", "FY2023–FY2024", "2025-04-23", "Audited", "RMB'000", "Consolidated Statement of Cash Flows p.195 (PDF p.196)", "https://www1.hkexnews.hk/listedco/listconews/sehk/2025/0423/2025042300687.pdf", "02_Sources/Annual_Reports/POPMART_2024_Annual_Report.pdf", "Primary source for FY2023–FY2024 OCF and CapEx"),
    ("SRC-05", "POP MART (09992.HK)", "Annual Results Announcement (FY2025, incl. FY2024)", "FY2024–FY2025", "2026-03-25", "Audited (Extracted)", "RMB'000", "Highlights p.1; P&L p.2; BS p.4–5; 4 Regions p.28–32; IP p.33; Working Capital p.38", "https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0325/2026032500285.pdf", "02_Sources/Annual_Reports/POPMART_2025_Annual_Results_Announcement.pdf", "New 4-region basis (The PRC incl. HKMT, Asia Pacific, Americas, Europe & other regions); FY2024 restated"),
    ("SRC-06", "POP MART (09992.HK)", "Annual Report 2025 (Full Audited)", "FY2024–FY2025", "2026-04-21", "Audited", "RMB'000", "Consolidated Statement of Cash Flows p.225 (PDF p.226)", "https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0421/2026042100394.pdf", "02_Sources/Annual_Reports/POPMART_2025_Annual_Report.pdf", "Primary source for FY2024–FY2025 OCF and CapEx"),
    ("SRC-07", "POP MART (09992.HK)", "Interim Results Announcement (2026 H1, incl. 2025 H1)", "2025 H1 & 2026 H1", "2026-08-20", "Unaudited", "RMB'000", "Highlights p.1; P&L p.2; BS p.4–5; 4 Regions p.25–29; IP p.30; Non-IFRS p.34; Cash/Inventory p.35", "https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0820/2026082000353.pdf", "02_Sources/Interim_Reports/POPMART_2026_Interim_Results_Announcement.pdf", "Contains 2026 H1 OCF (RMB 3,637.3M, p.35) & 201 inventory days (6-month basis vs FY2025 123 days)"),
    ("SRC-08", "POP MART (09992.HK)", "Latest Business Update for 2026 Q3", "2026 Q3 vs 2025 Q3", "2026-10-27", "Unaudited (Ranges)", "YoY % Range", "Page 1–2 (Group, 4 Regions, PRC Offline/Online)", "https://www1.hkexnews.hk/listedco/listconews/sehk/2026/1027/2026102700268.pdf", "02_Sources/Quarterly_Updates/POPMART_2026_Q3_Business_Update.pdf", "Voluntary update; unaudited YoY % ranges only; no IP-level breakdown disclosed"),
]


def build_source_register():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Source_Register"
    ws.views.sheetView[0].showGridLines = True

    ws["A1"] = "POP MART — Beyond the Hype | Official Primary Source Register"
    ws["A1"].font = F_TITLE
    ws["A2"] = "Policy: Every financial and operating figure in this project must trace to an official exchange filing and exact page number. Last updated: 2026-12-30."
    ws["A2"].font = F_SUBTITLE

    headers = [
        "Source ID", "Company", "Filing Name", "Period Covered", "Release Date",
        "Audit Status", "Reporting Unit", "Key Tables & Exact Page Numbers",
        "Official HKEX URL", "Local Archive Path", "Scope / Accounting Notes"
    ]
    for col, h in enumerate(headers, 1):
        ws.cell(row=4, column=col, value=h)
    style_table_header(ws, 4, len(headers))

    for idx, row_data in enumerate(SOURCES, start=5):
        for col, val in enumerate(row_data, 1):
            cell = ws.cell(row=idx, column=col, value=val)
            cell.font = F_TEXT
            cell.border = BORDER_CELL
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            if idx % 2 == 1:
                cell.fill = FILL_ZEBRA
        ws.row_dimensions[idx].height = 36

    ws.freeze_panes = "A5"
    auto_fit_columns(ws, overrides={1: 11, 2: 20, 3: 36, 4: 17, 5: 13, 6: 18, 7: 14, 8: 44, 9: 48, 10: 45, 11: 44})
    out_path = os.path.join(BASE_DIR, "02_Sources", "Source_Register.xlsx")
    wb.save(out_path)
    return out_path


# ==============================================================================
# DATA DICTIONARY
# ==============================================================================
DICTIONARY_ROWS = [
    ("Revenue", "Income Statement", "Total group revenue recognized from product sales & others (RMB'000)", "公司总营业收入：衡量整体生意规模的顶层指标。", "2026 Q3 only discloses unaudited YoY % ranges, not exact RMB figures.", "SRC-01/03/05/07 p.2"),
    ("Gross Profit Margin", "Profitability", "Gross Profit / Revenue", "毛利率：每卖 100 元商品扣除生产成本后剩多少钱。泡泡玛特接近 70% 的毛利率体现极强 IP 溢价。", "Mix shift (plush vs figures, overseas vs PRC, online vs wholesale) drives margin swings.", "Calculated from P&L"),
    ("Operating Profit Margin", "Profitability", "Operating Profit / Revenue", "经营利润率：扣除门店租金、人工、营销和总部费用后的真实主业赚钱能力。", "Includes 'Other income' and 'Other (losses)/gains - net' (e.g., FX swings: -RMB 688.8M in 2026 H1).", "Calculated from P&L"),
    ("Non-IFRS Adjusted Net Profit", "Profitability", "Profit for the period + Share-based payment expenses", "经调整净利润：剔除股权激励（非现金费用）后的核心盈利口径，港股消费股常用。", "Non-IFRS metric; always compare alongside IFRS Profit for the period.", "SRC-01 p.25; SRC-03 p.34; SRC-05 p.1; SRC-07 p.34"),
    ("Operating Cash Flow (OCF)", "Cash Flow", "Net cash generated from operating activities", "经营性现金流净额：主业真金白银收进来的现金。如果利润大涨但 OCF 没跟上，说明可能是纸面富贵。", "2026 H1 OCF (RMB 3,637.3M) is from MD&A text (SRC-07 p.35); 2021–2025 from audited Cash Flow Statements.", "SRC-02 p.185; SRC-04 p.195; SRC-06 p.225; SRC-07 p.35"),
    ("Cash Conversion Ratio", "Cash Quality", "Operating Cash Flow / Profit for the period", "盈利含金量（净现比）：>100% 通常说明回款极好；明显 <100% 往往意味着资金压在了存货或应收账款里。", "In 2026 H1, OCF/Profit dropped to ~71.3% alongside inventory build-up and tax payments.", "Calculated"),
    ("Free Cash Flow (FCF)", "Cash Quality", "OCF - CapEx (Purchases of PPE + Purchases of Intangible Assets)", "自由现金流：主业赚的现金扣掉开新店、买设备、买IP版权等资本开支后，真正可自由支配的钱。", "2026 H1 CapEx breakdown requires full 2026 Interim Report; left blank in 2026 H1 until verified.", "Calculated from Audited CF"),
    ("Inventory Turnover Days (Disclosed)", "Working Capital", "Company-disclosed inventory turnover days in MD&A", "存货周转天数：货从入库到卖出去平均需要多少天。天数突然飙升可能是提前备货，也可能是卖不动积压。", "CRITICAL CAVEAT: 123 days (FY2025) is full-year basis; 201 days (2026 H1) is 6-month basis—not directly like-for-like without noting seasonality.", "SRC-01 p.26; SRC-03 p.34; SRC-05 p.38; SRC-07 p.35"),
    ("Total Lease Liabilities", "Balance Sheet / Leverage", "Non-current lease liabilities + Current lease liabilities", "租赁负债总额：线下直营门店的长期租金承诺。门店扩张越快，固定租金成本越高，营收下滑时经营杠杆反噬越明显。", "Jumped from RMB 0.96B (2024) to RMB 2.86B (2025) to RMB 3.73B (2026 H1).", "SRC-01/03/05/07 p.5"),
    ("CR1 (Top-1 IP Concentration)", "IP Concentration", "MAX(Individual Disclosed IP Revenue) / Group Total Revenue", "第一大单 IP 收入占比：衡量当前“最依赖哪一个 IP 赚钱”。", "Lower CR1 does not automatically equal lower risk if a second volatile mega-hit replaces the first.", "Calculated from 03_Raw_IP"),
    ("CR3 (Top-3 IP Concentration)", "IP Concentration", "Sum of Top 3 Disclosed Individual IPs / Group Total Revenue", "前三大 IP 合计收入占比：衡量头部 IP 矩阵的整体集中程度。", "Valid only when all true top-3 IPs are separately disclosed (verified across 2021–2026 H1).", "Calculated from 03_Raw_IP"),
    ("Incremental Revenue Contribution", "Growth Driver", "(IP_t - IP_{t-1}) / (Group Revenue_t - Group Revenue_{t-1})", "增长贡献率：衡量“这一期新增加的收入，有多少比例是靠某一个 IP 拉动的”。2026 H1 星星人高达 68.6%。", "Can exceed 100% or be negative when other IPs decline; must be read alongside base IP growth.", "Calculated from 03_Raw_IP"),
    ("Ex-Top-IP Organic Growth", "Growth Driver", "(Total_t - TopIP_t) / (Total_{t-1} - TopIP_{t-1}) - 1", "剔除爆款后的其余业务增速：检验拿掉超级爆款后，公司其他 IP 基本盘到底健不健康。", "Arithmetic decomposition only; does not capture cross-selling halo effects of flagship IPs.", "Calculated from 03_Raw_IP"),
    ("IP Lifecycle Matrix", "IP Repeatability", "Multi-year revenue trajectory (2021–2025 annual & 2025 H1 vs 2026 H1) for core IPs", "IP 生命周期矩阵：追踪每个头部 IP 从爆发、见顶到回落/企稳的完整轨迹，回答“能否持续造星”。", "First disclosure year != launch year; blank cells mean not separately disclosed (NOT zero).", "03_Raw_IP & 05_IP_Analysis"),
    ("Geographic Segment Reclassification", "Disclosure Caveat", "2021–2024: Mainland China vs HKMT & Overseas; 2025–2026: PRC (incl. HKMT) vs APAC / Americas / Europe & others", "地区口径切换警示：2025 年起港澳台被划入中国区（The PRC），不可直接把 2023 年“内地”和 2025 年“中国区”混在一起算增速！", "Modeled as two separate tables in 04_Raw_Geography to prevent silent口径 errors.", "SRC-03 p.29; SRC-05 p.28–32; SRC-07 p.25–29"),
]


def build_data_dictionary():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Data_Dictionary"
    ws.views.sheetView[0].showGridLines = True

    ws["A1"] = "POP MART — Beyond the Hype | Financial & Analytical Data Dictionary"
    ws["A1"].font = F_TITLE
    ws["A2"] = "Bilingual Mentor Reference: Definitions, Formulas, Business Meaning (大白话解释), and Analytical Caveats."
    ws["A2"].font = F_SUBTITLE

    headers = [
        "Metric / Term", "Category", "Exact Formula / Definition",
        "Business Meaning (商业意义与大白话)", "Analytical Caveat / Limitation (口径与局限性)",
        "Primary Filing Reference"
    ]
    for col, h in enumerate(headers, 1):
        ws.cell(row=4, column=col, value=h)
    style_table_header(ws, 4, len(headers))

    for idx, row_data in enumerate(DICTIONARY_ROWS, start=5):
        for col, val in enumerate(row_data, 1):
            cell = ws.cell(row=idx, column=col, value=val)
            cell.font = F_FORMULA_BOLD if col == 1 else F_TEXT
            cell.border = BORDER_CELL
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            if idx % 2 == 1:
                cell.fill = FILL_ZEBRA
        ws.row_dimensions[idx].height = 42

    ws.freeze_panes = "A5"
    auto_fit_columns(ws, overrides={1: 28, 2: 18, 3: 36, 4: 44, 5: 44, 6: 26})
    out_path = os.path.join(BASE_DIR, "03_Data", "Data_Dictionary.xlsx")
    wb.save(out_path)
    return out_path


# ==============================================================================
# MAIN FINANCIAL MODEL: POPMART_Analysis.xlsx (10 Sheets)
# ==============================================================================
def build_popmart_model():
    wb = openpyxl.Workbook()
    # Remove default sheet
    wb.remove(wb.active)

    # --------------------------------------------------------------------------
    # 00_Readme
    # --------------------------------------------------------------------------
    ws0 = wb.create_sheet("00_Readme")
    ws0["A1"] = "POP MART — Beyond the Hype: Financial & IP Analysis Workbook"
    ws0["A1"].font = F_TITLE
    ws0["A2"] = "Can POP MART Build a Sustainable IP Portfolio? | Phase 1 Foundation Model (Last Updated: 2026-12-30)"
    ws0["A2"].font = F_SUBTITLE

    readme_rows = [
        ("SECTION 1: MODEL ARCHITECTURE & CONVENTIONS", ""),
        ("Reporting Currency & Unit", "All raw financial statement & IP inputs are in RMB'000 (exact HKEX filing unit) to prevent rounding drift."),
        ("Color Coding Standard", "BLUE font = Hardcoded primary filing input | BLACK font = Dynamic Excel formula | YELLOW fill + BLUE bold = Editable scenario assumption."),
        ("Periods Covered", "FY2021, FY2022, FY2023, FY2024, FY2025 (Full Year Audited) | 2025 H1, 2026 H1 (Interim Unaudited) | 2026 Q3 (Unaudited YoY Ranges)."),
        ("Non-Disclosed Cells", "Blank cells in 03_Raw_IP mean the IP was NOT separately disclosed in that filing (merged into 'Other Artist IPs'). Never treat blank as zero."),
        ("", ""),
        ("SECTION 2: CRITICAL DISCLOSURE & ACCOUNTING DISCONTINUITIES", ""),
        ("1. IP Classification Shift", "2021–2022: Proprietary IPs + Exclusive Licensed IPs (incl. THE MONSTERS) + Non-exclusive Licensed IPs. 2023–2026: Artist IPs + Licensed IPs."),
        ("2. Geographic Segment Shift", "2021–2024: Mainland China vs HKMT & Overseas. 2025–2026: The PRC (incl. HKMT) vs APAC, Americas, Europe & other regions (2024 restated)."),
        ("3. Inventory Turnover Days", "Disclosed 123 days (FY2025) is full-year basis; 201 days (2026 H1) is 6-month interim basis. Always flag period mismatch."),
        ("", ""),
        ("SECTION 3: WORKBOOK TAB INDEX", ""),
        ("00_Readme", "Model guide, unit conventions, color legend, and critical disclosure warnings."),
        ("01_Sources", "Complete HKEX official filing register with exact URLs and PDF page numbers."),
        ("02_Raw_Financials", "Raw P&L, Balance Sheet highlights, Audited Cash Flows (OCF & CapEx), Non-IFRS Profit, Working Capital Days."),
        ("03_Raw_IP", "Raw IP revenue breakdown (RMB'000) across FY2021–FY2025 & 2025 H1 / 2026 H1."),
        ("04_Raw_Geography", "Two separate tables: Legacy 2-region basis (2021–2024) & New 4-region basis (2024R–2026 H1 + 2026 Q3 YoY ranges)."),
        ("05_IP_Analysis", "Formula-driven IP share %, CR1, CR3, YoY growth, Incremental Growth Contribution, Ex-Top-IP growth, Lifecycle matrix."),
        ("06_Financial_Quality", "Formula-driven margins, OCF/Net Profit cash conversion, FCF, inventory ratios, and lease liability tracking."),
        ("07_Assumptions", "Editable Bear / Base / Bull scenario assumptions & interactive breakeven stress-test input."),
        ("08_Scenarios", "Formula-driven scenario outputs, breakeven sensitivity table (THE MONSTERS -10% to -50%), and 2D operating profit grid."),
        ("09_Checks", "Automated reconciliation & consistency audit checks (all must show PASS)."),
    ]
    for r_idx, (k, v) in enumerate(readme_rows, start=4):
        if k.startswith("SECTION"):
            style_section_row(ws0, r_idx, k, 2)
        else:
            c1 = ws0.cell(row=r_idx, column=1, value=k)
            c2 = ws0.cell(row=r_idx, column=2, value=v)
            c1.font = F_FORMULA_BOLD
            c2.font = F_TEXT
            if k:
                c1.border = BORDER_CELL
                c2.border = BORDER_CELL
                c2.alignment = Alignment(wrap_text=True)
            ws0.row_dimensions[r_idx].height = 22
    auto_fit_columns(ws0, overrides={1: 30, 2: 105})

    # --------------------------------------------------------------------------
    # 01_Sources
    # --------------------------------------------------------------------------
    ws1 = wb.create_sheet("01_Sources")
    ws1["A1"] = "01. Primary Official Source Register (HKEX Filings)"
    ws1["A1"].font = F_TITLE
    src_headers = ["Source ID", "Filing Name", "Period", "Date", "Audit Status", "Key Pages", "Official HKEX URL", "Notes"]
    for col, h in enumerate(src_headers, 1):
        ws1.cell(row=3, column=col, value=h)
    style_table_header(ws1, 3, len(src_headers))
    for i, s in enumerate(SOURCES, start=4):
        vals = [s[0], s[2], s[3], s[4], s[5], s[7], s[8], s[10]]
        for col, v in enumerate(vals, 1):
            cell = ws1.cell(row=i, column=col, value=v)
            cell.font = F_TEXT
            cell.border = BORDER_CELL
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            if i % 2 == 0:
                cell.fill = FILL_ZEBRA
        ws1.row_dimensions[i].height = 34
    ws1.freeze_panes = "A4"
    auto_fit_columns(ws1, overrides={1: 11, 2: 36, 3: 17, 4: 13, 5: 18, 6: 44, 7: 50, 8: 42})

    # --------------------------------------------------------------------------
    # 02_Raw_Financials
    # Columns: A=Line Item, B=FY2021, C=FY2022, D=FY2023, E=FY2024, F=FY2025, G=2025 H1, H=2026 H1, I=Source & Exact Page
    # --------------------------------------------------------------------------
    ws2 = wb.create_sheet("02_Raw_Financials")
    ws2["A1"] = "02. Raw Consolidated Financial Statements (Unit: RMB'000 unless noted)"
    ws2["A1"].font = F_TITLE
    ws2["A2"] = "All BLUE cells are verbatim inputs from official HKEX filings. Negative signs follow filing presentation for expenses."
    ws2["A2"].font = F_SUBTITLE

    fin_headers = ["Line Item (RMB'000)", "FY2021", "FY2022", "FY2023", "FY2024", "FY2025", "2025 H1", "2026 H1", "Source & Page"]
    for col, h in enumerate(fin_headers, 1):
        ws2.cell(row=4, column=col, value=h)
    style_table_header(ws2, 4, len(fin_headers))

    # Row map will be exact so downstream formulas reference exact rows!
    fin_rows = [
        ("SECTION", "A. Consolidated Statement of Profit or Loss"),
        # Row 6
        ("Revenue", 4490651, 4617324, 6301002, 13037749, 37120052, 13876276, 17172921, "SRC-01/03/05/07 p.2"),
        # Row 7
        ("Cost of sales", -1732027, -1962781, -2436931, -4329984, -10355136, -4115212, -5207181, "SRC-01/03/05/07 p.2"),
        # Row 8
        ("Gross profit (Reported)", 2758624, 2654543, 3864071, 8707765, 26764916, 9761064, 11965740, "SRC-01/03/05/07 p.2"),
        # Row 9
        ("Distribution and selling expenses", -1106078, -1470753, -2004706, -3650464, -8082433, -3192590, -3931123, "SRC-01/03/05/07 p.2"),
        # Row 10
        ("General and administrative expenses", -557509, -686280, -707300, -947093, -1770114, -770405, -926526, "SRC-01/03/05/07 p.2"),
        # Row 11
        ("Impairment (losses)/reversal on financial assets", -1435, -4500, -745, -3446, -11805, -746, 2651, "SRC-01/03/05/07 p.2"),
        # Row 12
        ("Other income", 54425, 45572, 74900, 84288, 149921, 67232, 302837, "SRC-01/03/05/07 p.2"),
        # Row 13
        ("Other (losses)/gains - net", 1785, 44798, 4426, -36778, -160011, 179186, -688833, "SRC-01/03/05/07 p.2"),
        # Row 14
        ("Operating profit (Reported)", 1149812, 583380, 1230646, 4154272, 16890474, 6043741, 6724746, "SRC-01/03/05/07 p.2"),
        # Row 15
        ("Finance income - net", 7363, 29103, 151880, 163352, 76495, 65506, 11479, "SRC-01/03/05/07 p.2"),
        # Row 16
        ("Share of profit of equity-accounted investments", 14016, 27046, 33229, 48188, 69653, 47625, 30633, "SRC-01/03/05/07 p.2"),
        # Row 17
        ("Profit before income tax", 1171191, 639529, 1415755, 4365812, 17036622, 6156872, 6766858, "SRC-01/03/05/07 p.2"),
        # Row 18
        ("Income tax expense", -316624, -163728, -326984, -1057467, -4024580, -1475159, -1666548, "SRC-01/03/05/07 p.2"),
        # Row 19
        ("Profit for the year/period", 854567, 475801, 1088771, 3308345, 13012042, 4681713, 5100310, "SRC-01/03/05/07 p.2"),
        # Row 20
        ("Profit attributable to owners of the Company", 854339, 475660, 1082344, 3125473, 12775689, 4574368, 5038384, "SRC-01/03/05/07 p.2"),
        # Row 21
        ("Share-based payment expenses (Non-IFRS adj.)", 147068, 97739, 101748, 94817, 71604, 27917, 55467, "SRC-01 p.25; SRC-03 p.34; SRC-05 p.1 (calc); SRC-07 p.34"),
        # Row 22
        ("Non-IFRS adjusted net profit (Reported)", 1001635, 573540, 1190519, 3403162, 13083646, 4709630, 5155777, "SRC-01 p.25; SRC-03 p.34; SRC-05 p.1; SRC-07 p.34"),

        ("SECTION", "B. Consolidated Balance Sheet Highlights (As at Period End)"),
        # Row 24
        ("Cash and cash equivalents", 5264710, 685314, 2116750, 6109017, 13775087, None, 12442065, "SRC-01/03/05/07 p.4 (2023 from 2024 AR p.4)"),
        # Row 25
        ("Term deposits (>3m and <=1y)", 0, 4356220, 3885362, 3511143, 3449922, None, 1520187, "SRC-01/03/05/07 p.4"),
        # Row 26
        ("Trade receivables", 171334, 194369, 321337, 477723, 921240, None, 627306, "SRC-01/03/05/07 p.4"),
        # Row 27
        ("Inventories", 788829, 866985, 904708, 1524521, 5472839, None, 6101530, "SRC-01/03/05/07 p.4"),
        # Row 28
        ("Total current assets", 6757289, 6615535, 7683469, 12236081, 24914643, None, 22092339, "SRC-01/03/05/07 p.4"),
        # Row 29
        ("Right-of-use assets", 609517, 701627, 726053, 927558, 2791171, None, 3602656, "SRC-01/03/05/07 p.4"),
        # Row 30
        ("Total non-current assets", 1566337, 1964527, 2285394, 2634591, 7186711, None, 8935797, "SRC-01/03/05/07 p.4"),
        # Row 31
        ("Total assets", 8323626, 8580062, 9968863, 14870672, 32101354, None, 31028136, "SRC-01/03/05/07 p.4"),
        # Row 32
        ("Trade payables", 266098, 259006, 444944, 1010109, 1858216, None, 905150, "SRC-01/03/05/07 p.5"),
        # Row 33
        ("Lease liabilities - current", 256909, 293567, 351799, 363092, 586274, None, 665736, "SRC-01/03/05/07 p.5"),
        # Row 34
        ("Total current liabilities", 1092706, 1130747, 1733301, 3370028, 7168161, None, 4672550, "SRC-01/03/05/07 p.5"),
        # Row 35
        ("Lease liabilities - non-current", 364543, 447564, 425954, 601469, 2275301, None, 3061836, "SRC-01/03/05/07 p.5"),
        # Row 36
        ("Total non-current liabilities", 410914, 483990, 455180, 616005, 2280826, None, 3067111, "SRC-01/03/05/07 p.5"),
        # Row 37
        ("Total liabilities", 1503620, 1614737, 2188481, 3986033, 9448987, None, 7739661, "SRC-01/03/05/07 p.5"),
        # Row 38
        ("Total equity", 6820006, 6965325, 7780382, 10884639, 22652367, None, 23288475, "SRC-01/03/05/07 p.5"),

        ("SECTION", "C. Cash Flow & Working Capital Metrics"),
        # Row 40
        ("Net cash generated from operating activities (OCF)", 779097, 891022, 1990596, 4954220, 10865152, None, 3637300, "SRC-02 p.185; SRC-04 p.195; SRC-06 p.225; SRC-07 p.35 (RMB 3,637.3M)"),
        # Row 41
        ("Purchases of property, plant and equipment (CapEx - PPE)", -287502, -266132, -324179, -372668, -985250, None, None, "SRC-02 p.185; SRC-04 p.195; SRC-06 p.225"),
        # Row 42
        ("Purchases of intangible assets (CapEx - Intangibles)", -46246, -81491, -68287, -144022, -186287, None, None, "SRC-02 p.185; SRC-04 p.195; SRC-06 p.225"),
        # Row 43
        ("Inventory turnover days (Disclosed, days)", 128, 156, 133, 102, 123, None, 201, "SRC-01 p.26; SRC-03 p.34; SRC-05 p.38; SRC-07 p.35 (6m basis)"),
        # Row 44
        ("Trade receivables turnover days (Disclosed, days)", 10, 15, 15, 11, 7, None, 8, "SRC-01 p.26; SRC-03 p.34; SRC-05 p.38; SRC-07 p.35"),
        # Row 45
        ("Trade payables turnover days (Disclosed, days)", 40, 49, None, None, 51, None, 48, "SRC-01 p.26; SRC-07 p.35 (2025 & 2026 H1)"),
    ]

    for idx, item in enumerate(fin_rows, start=5):
        if item[0] == "SECTION":
            style_section_row(ws2, idx, item[1], len(fin_headers))
        else:
            ws2.cell(row=idx, column=1, value=item[0]).font = F_FORMULA_BOLD if "Total" in item[0] or "Reported" in item[0] or item[0] in ("Revenue", "Profit for the year/period") else F_TEXT
            ws2.cell(row=idx, column=1).border = BORDER_CELL
            for c_offset, val in enumerate(item[1:8], start=2):
                cell = ws2.cell(row=idx, column=c_offset, value=val)
                cell.font = F_RAW_BOLD if "Total" in item[0] or "Reported" in item[0] or item[0] in ("Revenue", "Profit for the year/period") else F_RAW
                cell.number_format = FMT_INT
                cell.alignment = Alignment(horizontal="right")
                cell.border = BORDER_CELL
            src_cell = ws2.cell(row=idx, column=9, value=item[8])
            src_cell.font = F_NOTE
            src_cell.border = BORDER_CELL
            ws2.row_dimensions[idx].height = 20

    ws2.freeze_panes = "B5"
    auto_fit_columns(ws2, overrides={1: 48, 2: 14, 3: 14, 4: 14, 5: 14, 6: 14, 7: 14, 8: 14, 9: 46})

    # --------------------------------------------------------------------------
    # 03_Raw_IP
    # Columns: A=IP / Category, B=FY2021, C=FY2022, D=FY2023, E=FY2024, F=FY2025, G=2025 H1, H=2026 H1, I=Disclosure Note
    # --------------------------------------------------------------------------
    ws3 = wb.create_sheet("03_Raw_IP")
    ws3["A1"] = "03. Raw Revenue Breakdown by IP (Unit: RMB'000)"
    ws3["A1"].font = F_TITLE
    ws3["A2"] = "CRITICAL NOTE: Blank cells indicate the IP was NOT separately disclosed in that period (included in 'Other Artist/Proprietary IPs'). NEVER treat blank as zero."
    ws3["A2"].font = F_SUBTITLE

    ip_headers = ["IP / Product Category (RMB'000)", "FY2021", "FY2022", "FY2023", "FY2024", "FY2025", "2025 H1", "2026 H1", "Source & Classification Note"]
    for col, h in enumerate(ip_headers, 1):
        ws3.cell(row=4, column=col, value=h)
    style_table_header(ws3, 4, len(ip_headers))

    # Note: FY2024 in 2025 AR Ann (p.33) splits Twinkle Twinkle (120,788) out of Other Artist IPs (1,532,703) vs 2024 AR Ann (p.30) which split Zsiga (244,519) out of Other Artist IPs (1,408,972).
    # Note: 120,788 + 1,532,703 = 1,653,491; 244,519 + 1,408,972 = 1,653,491! Exact match!
    # Therefore for FY2024 we can include BOTH Twinkle Twinkle (120,788, SRC-05 p.33) AND Zsiga (244,519, SRC-03 p.30), making remaining Other Artist IPs = 1,288,184 (reconciled to exact RMB'000!).
    ip_rows = [
        ("SECTION", "A. Individually Disclosed Core Artist IPs (2021–2022: Proprietary + Exclusive Licensed IPs)"),
        # Row 6
        ("THE MONSTERS", 304431, 263002, 367871, 3040664, 14161064, 4814017, 4454361, "2021–22 under Exclusive Licensed (SRC-01 p.22); 2023–26H1 under Artist IPs"),
        # Row 7
        ("MOLLY", 705098, 802155, 1020305, 2093172, 2897084, 1357248, 900631, "Disclosed in all periods (SRC-01/03/05/07)"),
        # Row 8
        ("SKULLPANDA", 595256, 851611, 1024788, 1308262, 3539542, 1220504, 1551211, "Disclosed in all periods (SRC-01/03/05/07)"),
        # Row 9
        ("DIMOO", 566735, 577948, 737666, 909561, 2776695, 1105135, 1619217, "Disclosed in all periods (SRC-01/03/05/07)"),
        # Row 10
        ("CRYBABY", None, None, 71149, 1164885, 2929006, 1218170, 1632570, "Separately disclosed from FY2023 onward (SRC-03 p.30)"),
        # Row 11
        ("HIRONO", 52253, 140768, 351201, 726525, 1735235, 728420, 1008855, "Disclosed in all periods (SRC-01/03/05/07)"),
        # Row 12
        ("Twinkle Twinkle", None, None, None, 120788, 2055580, 389363, 2649969, "Separately disclosed from FY2024 onward (SRC-05 p.33; SRC-07 p.30)"),
        # Row 13
        ("HACIPUPU", None, None, 151758, 224288, 848021, None, None, "Disclosed FY2023–FY2025 (SRC-03 p.30; SRC-05 p.33); merged in 2026 H1"),
        # Row 14
        ("Zsiga", None, None, 99777, 244519, None, 211256, 298341, "Disclosed FY2023–24 (SRC-03 p.30) & 2025H1–26H1 (SRC-07 p.30)"),
        # Row 15
        ("Sweet Bean", 161526, 147940, None, None, None, None, None, "Disclosed FY2021–22 (SRC-01 p.22); merged into Other Artist IPs from 2023"),
        # Row 16
        ("PUCKY", 182245, 119130, None, None, None, None, None, "Disclosed FY2021–22 under Exclusive Licensed (SRC-01 p.22)"),
        # Row 17
        ("Other Artist / Proprietary & Exclusive IPs (Residual)", 789790, 737151, 997711, 1288184, 2464023, 1184452, 1174314, "2021–22 = Other Prop + Other Excl; 2024 adjusted for both Twinkle & Zsiga"),
        # Row 18 - Formula Subtotal Artist IPs
        ("Subtotal: Artist IPs (incl. 2021–22 Prop + Excl)", "=SUM(B6:B17)", "=SUM(C6:C17)", "=SUM(D6:D17)", "=SUM(E6:E17)", "=SUM(F6:F17)", "=SUM(G6:G17)", "=SUM(H6:H17)", "Formula check: matches reported Artist IPs (2023–26H1) & Prop+Excl (2021–22)"),

        ("SECTION", "B. Licensed IPs & External Procurement"),
        # Row 20
        ("Licensed IPs (2021–22: Non-exclusive Licensed IPs)", 620463, 550266, 1035731, 1600658, 3381994, 1524840, 1771199, "SRC-01 p.22; SRC-03 p.30; SRC-05 p.33; SRC-07 p.30"),
        # Row 21 - Formula Subtotal Proprietary Products
        ("Subtotal: Proprietary Products", "=B18+B20", "=C18+C20", "=D18+D20", "=E18+E20", "=F18+F20", "=G18+G20", "=H18+H20", "Formula check: matches reported Proprietary Products"),
        # Row 22
        ("External procurement, consignment & others", 512854, 427353, 443045, 316243, 331808, 122871, 112253, "2021–22 combines External procurement + Others (SRC-01 p.22)"),
        # Row 23 - Formula Grand Total
        ("Total Group Revenue (Sum Check)", "=B21+B22", "=C21+C22", "=D21+D22", "=E21+E22", "=F21+F22", "=G21+G22", "=H21+H22", "Reconciled to 02_Raw_Financials Row 6 in 09_Checks"),
    ]

    for idx, item in enumerate(ip_rows, start=5):
        if item[0] == "SECTION":
            style_section_row(ws3, idx, item[1], len(ip_headers))
        else:
            is_sub = item[0].startswith("Subtotal") or item[0].startswith("Total")
            ws3.cell(row=idx, column=1, value=item[0]).font = F_FORMULA_BOLD if is_sub else F_TEXT
            ws3.cell(row=idx, column=1).border = BORDER_TOTAL if item[0].startswith("Total") else BORDER_CELL
            for c_offset, val in enumerate(item[1:8], start=2):
                cell = ws3.cell(row=idx, column=c_offset, value=val)
                if isinstance(val, str) and val.startswith("="):
                    cell.font = F_FORMULA_BOLD if is_sub else F_FORMULA
                else:
                    cell.font = F_RAW
                cell.number_format = FMT_INT
                cell.alignment = Alignment(horizontal="right")
                cell.border = BORDER_TOTAL if item[0].startswith("Total") else BORDER_CELL
            sc = ws3.cell(row=idx, column=9, value=item[8])
            sc.font = F_NOTE
            sc.border = BORDER_CELL
            ws3.row_dimensions[idx].height = 20

    ws3.freeze_panes = "B5"
    auto_fit_columns(ws3, overrides={1: 44, 2: 14, 3: 14, 4: 14, 5: 14, 6: 14, 7: 14, 8: 14, 9: 52})

    # --------------------------------------------------------------------------
    # 04_Raw_Geography
    # Two clean tables: Legacy 2-region (2021–2024) & New 4-region (2024R–2026 H1 + 2026 Q3)
    # --------------------------------------------------------------------------
    ws4 = wb.create_sheet("04_Raw_Geography")
    ws4["A1"] = "04. Raw Geographic & Channel Breakdown (Unit: RMB'000)"
    ws4["A1"].font = F_TITLE
    ws4["A2"] = "CRITICAL: Presented as TWO separate tables because POP MART reclassified Hong Kong, Macao & Taiwan from Overseas into 'The PRC' starting FY2025."
    ws4["A2"].font = F_SUBTITLE

    # Table A: Legacy 2-Region Basis (Rows 4–10)
    leg_headers = ["Table A: Legacy 2-Region Basis (RMB'000)", "FY2021", "FY2022", "FY2023", "FY2024 (Orig)", "Source & Page"]
    for col, h in enumerate(leg_headers, 1):
        ws4.cell(row=4, column=col, value=h)
    style_table_header(ws4, 4, len(leg_headers))

    leg_rows = [
        ("Mainland China", 4306936, 4163386, 5234901, 7972074, "SRC-01 p.18; SRC-03 Segment Note"),
        ("Hong Kong, Macao, Taiwan & Overseas", 183715, 453938, 1066101, 5065675, "SRC-01 p.18; SRC-03 p.29"),
        ("Total Revenue (Legacy Basis Sum)", "=SUM(B5:B6)", "=SUM(C5:C6)", "=SUM(D5:D6)", "=SUM(E5:E6)", "Reconciled in 09_Checks"),
        ("Overseas & HKMT Share (%)", "=B6/B7", "=C6/C7", "=D6/D7", "=E6/E7", "Formula"),
    ]
    for r_i, row_d in enumerate(leg_rows, start=5):
        ws4.cell(row=r_i, column=1, value=row_d[0]).font = F_FORMULA_BOLD if "Total" in row_d[0] else F_TEXT
        ws4.cell(row=r_i, column=1).border = BORDER_CELL
        for c_i, val in enumerate(row_d[1:5], start=2):
            cell = ws4.cell(row=r_i, column=c_i, value=val)
            is_f = isinstance(val, str) and val.startswith("=")
            cell.font = F_FORMULA_BOLD if "Total" in row_d[0] else (F_FORMULA if is_f else F_RAW)
            cell.number_format = FMT_PCT if "%" in row_d[0] else FMT_INT
            cell.alignment = Alignment(horizontal="right")
            cell.border = BORDER_CELL
        ws4.cell(row=r_i, column=6, value=row_d[5]).font = F_NOTE
        ws4.cell(row=r_i, column=6).border = BORDER_CELL

    # Table B: New 4-Region Basis (Rows 11–35)
    new_headers = ["Table B: New 4-Region Basis (RMB'000)", "FY2024 (Restated)", "FY2025", "2025 H1", "2026 H1", "2026 H1 YoY %", "2026 Q3 YoY (Unaudited)", "Source & Page"]
    for col, h in enumerate(new_headers, 1):
        ws4.cell(row=11, column=col, value=h)
    style_table_header(ws4, 11, len(new_headers))

    new_rows = [
        ("SECTION", "1. Revenue by Region (RMB'000)"),
        # Row 13
        ("The PRC (Chinese Mainland + HK, Macao & Taiwan)", 8886483, 20851717, 8282812, 12200509, "=E13/D13-1", "-25% to -30%", "SRC-05 p.28; SRC-07 p.25; SRC-08 p.1"),
        # Row 14
        ("Asia Pacific (ex-PRC Asia & Oceania)", 3109700, 8011027, 2850902, 2575045, "=E14/D14-1", "-65% to -70%", "SRC-05 p.30; SRC-07 p.27; SRC-08 p.1"),
        # Row 15
        ("Americas", 802219, 6806189, 2264882, 1891637, "=E15/D15-1", "-70% to -75%", "SRC-05 p.31; SRC-07 p.28; SRC-08 p.1"),
        # Row 16
        ("Europe and other regions", 239347, 1451119, 477680, 505730, "=E16/D16-1", "-50% to -55%", "SRC-05 p.32; SRC-07 p.29; SRC-08 p.1"),
        # Row 17
        ("Total Group Revenue (4-Region Sum)", "=SUM(B13:B16)", "=SUM(C13:C16)", "=SUM(D13:D16)", "=SUM(E13:E16)", "=E17/D17-1", "-45% to -50%", "Reconciled to 02_Raw_Financials in 09_Checks"),
        # Row 18
        ("Non-PRC Overseas Subtotal (APAC + Americas + Europe)", "=SUM(B14:B16)", "=SUM(C14:C16)", "=SUM(D14:D16)", "=SUM(E14:E16)", "=E18/D18-1", "N/A (see regions)", "Formula"),
        # Row 19
        ("Non-PRC Overseas Share (%)", "=B18/B17", "=C18/C17", "=D18/D17", "=E18/E17", "=E19-D19", "", "Formula"),

        ("SECTION", "2. Online vs. Offline Channel Divergence by Region (RMB'000)"),
        # Row 21
        ("PRC - Offline Channels", 5351613, 11421362, 5084246, 6868639, "=E21/D21-1", "-5% to -10%", "SRC-05 p.28; SRC-07 p.25; SRC-08 p.1"),
        # Row 22
        ("PRC - Online Channels", 2771950, 8522321, 2937255, 4778746, "=E22/D22-1", "-45% to -50%", "SRC-05 p.28; SRC-07 p.25; SRC-08 p.1"),
        # Row 23
        ("Asia Pacific - Offline Channels", 1707736, 4414062, 1525588, 1772694, "=E23/D23-1", "Not disclosed", "SRC-05 p.30; SRC-07 p.27"),
        # Row 24
        ("Asia Pacific - Online Channels", 971631, 3052963, 1069214, 643551, "=E24/D24-1", "Not disclosed", "SRC-05 p.30; SRC-07 p.27"),
        # Row 25
        ("Americas - Offline Channels", 379581, 2235529, 842390, 1007007, "=E25/D25-1", "Not disclosed", "SRC-05 p.31; SRC-07 p.28"),
        # Row 26
        ("Americas - Online Channels", 364345, 4353581, 1326565, 722144, "=E26/D26-1", "Not disclosed", "SRC-05 p.31; SRC-07 p.28 (NOTE: Americas online -45.6%)"),
        # Row 27
        ("Europe & Other Regions - Offline Channels", 159294, 872819, 276527, 414172, "=E27/D27-1", "Not disclosed", "SRC-05 p.32; SRC-07 p.29"),
        # Row 28
        ("Europe & Other Regions - Online Channels", 55156, 504964, 164963, 67631, "=E28/D28-1", "Not disclosed", "SRC-05 p.32; SRC-07 p.29 (Europe online -59.0%)"),

        ("SECTION", "3. Retail Store Counts by Region (End of Period)"),
        # Row 30
        ("The PRC Retail Stores (Mainland + HKMT)", 431, 445, 443, 455, "=E30/D30-1", "", "SRC-05 p.28; SRC-07 p.25"),
        # Row 31
        ("Asia Pacific Retail Stores", 54, 85, 69, 90, "=E31/D31-1", "", "SRC-05 p.30; SRC-07 p.27"),
        # Row 32
        ("Americas Retail Stores", 22, 64, 41, 86, "=E32/D32-1", "", "SRC-05 p.31; SRC-07 p.28"),
        # Row 33
        ("Europe & Other Regions Retail Stores", 14, 36, 18, 45, "=E33/D33-1", "", "SRC-05 p.32; SRC-07 p.29"),
        # Row 34
        ("Total Global Retail Stores", "=SUM(B30:B33)", "=SUM(C30:C33)", "=SUM(D30:D33)", "=SUM(E30:E33)", "=E34/D34-1", "", "Matches 676 global stores as at 30 June 2026"),
    ]

    for idx, item in enumerate(new_rows, start=12):
        if item[0] == "SECTION":
            style_section_row(ws4, idx, item[1], len(new_headers))
        else:
            is_tot = "Total" in item[0] or "Subtotal" in item[0]
            is_pct = "%" in item[0]
            ws4.cell(row=idx, column=1, value=item[0]).font = F_FORMULA_BOLD if is_tot else F_TEXT
            ws4.cell(row=idx, column=1).border = BORDER_CELL
            for c_i, val in enumerate(item[1:6], start=2):
                cell = ws4.cell(row=idx, column=c_i, value=val)
                is_f = isinstance(val, str) and val.startswith("=")
                cell.font = F_FORMULA_BOLD if is_tot else (F_FORMULA if is_f else F_RAW)
                cell.number_format = FMT_PCT if (is_pct or c_i == 6) else FMT_INT
                cell.alignment = Alignment(horizontal="right")
                cell.border = BORDER_CELL
            q3_c = ws4.cell(row=idx, column=7, value=item[6])
            q3_c.font = F_RAW if item[6] and item[6] != "Not disclosed" else F_NOTE
            q3_c.alignment = Alignment(horizontal="center")
            q3_c.border = BORDER_CELL
            sc = ws4.cell(row=idx, column=8, value=item[7])
            sc.font = F_NOTE
            sc.border = BORDER_CELL
            ws4.row_dimensions[idx].height = 20

    ws4.freeze_panes = "B5"
    auto_fit_columns(ws4, overrides={1: 46, 2: 16, 3: 15, 4: 15, 5: 15, 6: 15, 7: 22, 8: 44})

    # --------------------------------------------------------------------------
    # 05_IP_Analysis (100% Formula-Driven from 03_Raw_IP)
    # --------------------------------------------------------------------------
    ws5 = wb.create_sheet("05_IP_Analysis")
    ws5["A1"] = "05. IP Concentration, Growth Contribution & Lifecycle Analysis (100% Formula-Driven)"
    ws5["A1"].font = F_TITLE
    ws5["A2"] = "Distinguishes three core questions: (1) Who pays the bills today (CR1/CR3)? (2) Who drove recent growth (Contribution)? (3) Can POP MART sustain IP lifecycles?"
    ws5["A2"].font = F_SUBTITLE

    ip_an_headers = ["IP / Metric", "FY2021", "FY2022", "FY2023", "FY2024", "FY2025", "2025 H1", "2026 H1", "Analytical Interpretation"]
    for col, h in enumerate(ip_an_headers, 1):
        ws5.cell(row=4, column=col, value=h)
    style_table_header(ws5, 4, len(ip_an_headers))

    # Section A: IP Revenue Share (% of Group Total) - rows 6 to 12 for 7 flagship IPs
    style_section_row(ws5, 5, "A. Core IP Revenue Share (% of Group Total Revenue)", len(ip_an_headers))
    core_ips = [
        ("THE MONSTERS", 6, "Surged from 5.7% (2022) to 38.1% (2025), then cooled to 26.0% in 2026 H1"),
        ("MOLLY", 7, "Legacy cornerstone: steady ~16% in 2021–24, diluted to 7.8% (2025) and 5.3% (2026 H1)"),
        ("SKULLPANDA", 8, "Multi-year pillar: scaled from RMB 0.60B (2021) to RMB 3.54B (2025); resilient +27.1% in 2026 H1"),
        ("DIMOO", 9, "Long-running pillar: steady growth across 2021–2026 H1 (+46.5% YoY in 2026 H1)"),
        ("CRYBABY", 10, "Breakout IP from 2024 (8.9%) holding strong at 9.5% share in 2026 H1"),
        ("HIRONO", 11, "Consistent compounding IP: rose from 1.2% (2021) to 5.9% (2026 H1)"),
        ("Twinkle Twinkle", 12, "2026 H1 breakout engine: jumped from 2.8% (2025 H1) to 15.4% (2026 H1)"),
    ]
    cols_7 = ["B", "C", "D", "E", "F", "G", "H"]
    for idx_i, (name, raw_row, note) in enumerate(core_ips, start=6):
        ws5.cell(row=idx_i, column=1, value=f"{name} (% of Revenue)").font = F_TEXT
        ws5.cell(row=idx_i, column=1).border = BORDER_CELL
        for c_pos, col_l in enumerate(cols_7, start=2):
            cell = ws5.cell(row=idx_i, column=c_pos, value=f"=IF(ISNUMBER('03_Raw_IP'!{col_l}{raw_row}),'03_Raw_IP'!{col_l}{raw_row}/'03_Raw_IP'!{col_l}23,\"\")")
            cell.font = F_FORMULA
            cell.number_format = FMT_PCT
            cell.alignment = Alignment(horizontal="right")
            cell.border = BORDER_CELL
        ws5.cell(row=idx_i, column=9, value=note).font = F_NOTE
        ws5.cell(row=idx_i, column=9).border = BORDER_CELL

    # Section B: Concentration Metrics (Rows 14–17)
    style_section_row(ws5, 14, "B. Portfolio Concentration Metrics (Who Pays the Bills Today?)", len(ip_an_headers))
    conc_rows = [
        ("CR1 (Largest Single Disclosed IP %)", "MAX('03_Raw_IP'!{c}6:{c}16)/'03_Raw_IP'!{c}23", "Peaked at 38.1% in FY2025 (THE MONSTERS); eased to 26.0% in 2026 H1"),
        ("CR3 (Top 3 Disclosed IPs Combined %)", "(LARGE('03_Raw_IP'!{c}6:{c}16,1)+LARGE('03_Raw_IP'!{c}6:{c}16,2)+LARGE('03_Raw_IP'!{c}6:{c}16,3))/'03_Raw_IP'!{c}23", "Top 3 IPs still represent >50% of total revenue in FY2025 (55.6%) and 2026 H1 (50.9%)"),
        ("Artist IPs Share (% of Total Revenue)", "'03_Raw_IP'!{c}18/'03_Raw_IP'!{c}23", "Rising Artist IP share (74.8% in 2021 -> 89.0% in 2026 H1) drives structural gross margin expansion"),
    ]
    for r_idx, (label, tmpl, note) in enumerate(conc_rows, start=15):
        ws5.cell(row=r_idx, column=1, value=label).font = F_FORMULA_BOLD
        ws5.cell(row=r_idx, column=1).border = BORDER_CELL
        for c_pos, col_l in enumerate(cols_7, start=2):
            cell = ws5.cell(row=r_idx, column=c_pos, value="=" + tmpl.format(c=col_l))
            cell.font = F_FORMULA_BOLD
            cell.number_format = FMT_PCT
            cell.alignment = Alignment(horizontal="right")
            cell.border = BORDER_CELL
        ws5.cell(row=r_idx, column=9, value=note).font = F_NOTE
        ws5.cell(row=r_idx, column=9).border = BORDER_CELL

    # Section C: YoY Growth Rates (Rows 19–27) — FY2022, FY2023, FY2024, FY2025, 2026 H1 YoY
    style_section_row(ws5, 19, "C. IP Lifecycle YoY Growth Matrix (Annual YoY & 2026 H1 vs 2025 H1)", len(ip_an_headers))
    # Period pairs: C/B (22v21), D/C (23v22), E/D (24v23), F/E (25v24), H/G (26H1v25H1)
    yoy_pairs = [(3, "C", "B"), (4, "D", "C"), (5, "E", "D"), (6, "F", "E"), (8, "H", "G")]
    for idx_i, (name, raw_row, _) in enumerate(core_ips, start=20):
        ws5.cell(row=idx_i, column=1, value=f"{name} YoY %").font = F_TEXT
        ws5.cell(row=idx_i, column=1).border = BORDER_CELL
        for c_pos in range(2, 9):
            ws5.cell(row=idx_i, column=c_pos).border = BORDER_CELL
        for c_pos, cur_c, prev_c in yoy_pairs:
            cell = ws5.cell(row=idx_i, column=c_pos, value=f"=IF(AND(ISNUMBER('03_Raw_IP'!{cur_c}{raw_row}),ISNUMBER('03_Raw_IP'!{prev_c}{raw_row}),'03_Raw_IP'!{prev_c}{raw_row}>0),'03_Raw_IP'!{cur_c}{raw_row}/'03_Raw_IP'!{prev_c}{raw_row}-1,\"\")")
            cell.font = F_FORMULA
            cell.number_format = FMT_PCT
            cell.alignment = Alignment(horizontal="right")
        ws5.cell(row=idx_i, column=9, value="2026 H1 compared strictly against 2025 H1 (same-period YoY)").font = F_NOTE
        ws5.cell(row=idx_i, column=9).border = BORDER_CELL

    # Section D: Incremental Revenue Contribution & Ex-Top-IP Organic Growth (Rows 28–35)
    style_section_row(ws5, 28, "D. Incremental Revenue Contribution & Ex-Top-IP Stress Test (Who Drove Recent Growth?)", len(ip_an_headers))
    decomp_defs = [
        ("Group Total Revenue YoY %", "'03_Raw_IP'!{cur}23/'03_Raw_IP'!{prev}23-1", "Headline growth slowed from +184.7% (2025) to +23.8% (2026 H1)"),
        ("THE MONSTERS Net Incremental Contribution %", "('03_Raw_IP'!{cur}6-'03_Raw_IP'!{prev}6)/('03_Raw_IP'!{cur}23-'03_Raw_IP'!{prev}23)", "Drove 46.2% of 2025 net new revenue; turned -10.9% drag in 2026 H1"),
        ("Twinkle Twinkle Net Incremental Contribution %", "IF(AND(ISNUMBER('03_Raw_IP'!{cur}12),ISNUMBER('03_Raw_IP'!{prev}12)),('03_Raw_IP'!{cur}12-'03_Raw_IP'!{prev}12)/('03_Raw_IP'!{cur}23-'03_Raw_IP'!{prev}23),\"\")", "Contributed 68.6% of group net new revenue in 2026 H1"),
        ("Group Revenue Growth Ex-THE MONSTERS (%)", "('03_Raw_IP'!{cur}23-'03_Raw_IP'!{cur}6)/('03_Raw_IP'!{prev}23-'03_Raw_IP'!{prev}6)-1", "Strong +129.7% in 2025 and +40.3% in 2026 H1 (heavily aided by Twinkle Twinkle)"),
        ("Group Revenue Growth Ex-Twinkle Twinkle (%)", "IF(AND(ISNUMBER('03_Raw_IP'!{cur}12),ISNUMBER('03_Raw_IP'!{prev}12)),('03_Raw_IP'!{cur}23-'03_Raw_IP'!{cur}12)/('03_Raw_IP'!{prev}23-'03_Raw_IP'!{prev}12)-1,\"\")", "Drops sharply to +7.7% in 2026 H1 when Twinkle Twinkle is excluded"),
        ("Group Revenue Growth Ex-Both Top Hit IPs (%)", "IF(AND(ISNUMBER('03_Raw_IP'!{cur}12),ISNUMBER('03_Raw_IP'!{prev}12)),('03_Raw_IP'!{cur}23-'03_Raw_IP'!{cur}6-'03_Raw_IP'!{cur}12)/('03_Raw_IP'!{prev}23-'03_Raw_IP'!{prev}6-'03_Raw_IP'!{prev}12)-1,\"\")", "Underlying core portfolio grew +16.1% YoY in 2026 H1 (arithmetic decomposition)"),
    ]
    for r_i, (label, tmpl, note) in enumerate(decomp_defs, start=29):
        ws5.cell(row=r_i, column=1, value=label).font = F_FORMULA_BOLD if "Total" in label or "Ex-Both" in label else F_TEXT
        ws5.cell(row=r_i, column=1).border = BORDER_CELL
        for c_pos in range(2, 9):
            ws5.cell(row=r_i, column=c_pos).border = BORDER_CELL
        for c_pos, cur_c, prev_c in yoy_pairs:
            cell = ws5.cell(row=r_i, column=c_pos, value="=" + tmpl.format(cur=cur_c, prev=prev_c))
            cell.font = F_FORMULA_BOLD if "Total" in label or "Ex-Both" in label else F_FORMULA
            cell.number_format = FMT_PCT
            cell.alignment = Alignment(horizontal="right")
        ws5.cell(row=r_i, column=9, value=note).font = F_NOTE
        ws5.cell(row=r_i, column=9).border = BORDER_CELL

    ws5.freeze_panes = "B5"
    auto_fit_columns(ws5, overrides={1: 44, 2: 12, 3: 12, 4: 12, 5: 12, 6: 12, 7: 12, 8: 12, 9: 56})

    # --------------------------------------------------------------------------
    # 06_Financial_Quality (100% Formula-Driven from 02_Raw_Financials)
    # --------------------------------------------------------------------------
    ws6 = wb.create_sheet("06_Financial_Quality")
    ws6["A1"] = "06. Profitability, Cash Conversion & Inventory Risk Analysis (100% Formula-Driven)"
    ws6["A1"].font = F_TITLE
    ws6["A2"] = "Tests whether rapid earnings expansion translated into durable cash flow and healthy working capital."
    ws6["A2"].font = F_SUBTITLE

    fq_headers = ["Financial Quality Metric", "FY2021", "FY2022", "FY2023", "FY2024", "FY2025", "2025 H1", "2026 H1", "Key Signal / Caveat"]
    for col, h in enumerate(fq_headers, 1):
        ws6.cell(row=4, column=col, value=h)
    style_table_header(ws6, 4, len(fq_headers))

    fq_rows = [
        ("SECTION", "A. Profitability & Cost Structure"),
        ("Gross Profit Margin (%)", "'02_Raw_Financials'!{c}8/'02_Raw_Financials'!{c}6", FMT_PCT, "Expanded from 57.5% (2022) to 72.1% (2025); slight easing to 69.7% in 2026 H1"),
        ("Distribution & Selling Expense Ratio (%)", "ABS('02_Raw_Financials'!{c}9)/'02_Raw_Financials'!{c}6", FMT_PCT, "Strong operating leverage in 2024–25 (21.8%); watch fixed rent ratio if sales fall"),
        ("G&A Expense Ratio (%)", "ABS('02_Raw_Financials'!{c}10)/'02_Raw_Financials'!{c}6", FMT_PCT, "Scaled down from 14.9% (2022) to 4.8% (2025) and 5.4% (2026 H1)"),
        ("Operating Profit Margin (%)", "'02_Raw_Financials'!{c}14/'02_Raw_Financials'!{c}6", FMT_PCT, "Peaked at 45.5% (2025); 39.2% in 2026 H1 (dragged by RMB 688.8M net other losses)"),
        ("IFRS Net Profit Margin (%)", "'02_Raw_Financials'!{c}19/'02_Raw_Financials'!{c}6", FMT_PCT, "29.7% in 2026 H1 vs 33.7% in 2025 H1 (-4.0pp)"),
        ("Non-IFRS Adjusted Net Profit Margin (%)", "'02_Raw_Financials'!{c}22/'02_Raw_Financials'!{c}6", FMT_PCT, "30.0% in 2026 H1 vs 33.9% in 2025 H1"),

        ("SECTION", "B. Cash Flow Quality & Capital Expenditure (RMB'000 / %)"),
        ("Operating Cash Flow (OCF, RMB'000)", "IF(ISNUMBER('02_Raw_Financials'!{c}40),'02_Raw_Financials'!{c}40,\"\")", FMT_INT, "RMB 10.87B in FY2025; RMB 3.64B in 2026 H1"),
        ("Cash Conversion Ratio (OCF / IFRS Profit)", "IF(ISNUMBER('02_Raw_Financials'!{c}40),'02_Raw_Financials'!{c}40/'02_Raw_Financials'!{c}19,\"\")", FMT_PCT, "Dropped from 149.8% (2024) -> 83.5% (2025) -> 71.3% (2026 H1): working capital absorption"),
        ("Total CapEx (PPE + Intangibles, RMB'000)", "IF(AND(ISNUMBER('02_Raw_Financials'!{c}41),ISNUMBER('02_Raw_Financials'!{c}42)),ABS('02_Raw_Financials'!{c}41+'02_Raw_Financials'!{c}42),\"\")", FMT_INT, "CapEx jumped 2.3x in FY2025 (RMB 1.17B) on store & park expansion"),
        ("Free Cash Flow (OCF - CapEx, RMB'000)", "IF(AND(ISNUMBER('02_Raw_Financials'!{c}40),ISNUMBER('02_Raw_Financials'!{c}41)),'02_Raw_Financials'!{c}40+'02_Raw_Financials'!{c}41+'02_Raw_Financials'!{c}42,\"\")", FMT_INT, "RMB 9.69B FCF in FY2025; 2026 H1 pending full Interim Report CapEx"),
        ("Free Cash Flow Margin (FCF / Revenue)", "IF(ISNUMBER({c}15),{c}15/'02_Raw_Financials'!{c}6,\"\")", FMT_PCT, "Exceptional 26.1% FCF margin in FY2025"),

        ("SECTION", "C. Balance Sheet Strength, Lease Commitments & Inventory Risk"),
        ("Total Cash & Short-Term Deposits (RMB'000)", "IF(ISNUMBER('02_Raw_Financials'!{c}24),'02_Raw_Financials'!{c}24+'02_Raw_Financials'!{c}25,\"\")", FMT_INT, "RMB 13.96B liquid cash & deposits at 2026 H1 (strong balance sheet cushion)"),
        ("Total Lease Liabilities (RMB'000)", "IF(ISNUMBER('02_Raw_Financials'!{c}33),'02_Raw_Financials'!{c}33+'02_Raw_Financials'!{c}35,\"\")", FMT_INT, "Jumped nearly 4x from RMB 0.96B (2024) to RMB 3.73B (2026 H1) — fixed cost overhang"),
        ("Ending Inventories (RMB'000)", "IF(ISNUMBER('02_Raw_Financials'!{c}27),'02_Raw_Financials'!{c}27,\"\")", FMT_INT, "RMB 6.10B at 2026 H1 (up 4.0x vs 2024 year-end)"),
        ("Disclosed Inventory Turnover Days", "IF(ISNUMBER('02_Raw_Financials'!{c}43),'02_Raw_Financials'!{c}43,\"\")", FMT_INT, "WARNING: 201 days (2026 H1) is 6-month basis vs 123 days (FY2025 full-year basis)"),
        ("Liabilities / Total Assets (Gearing Ratio)", "IF(ISNUMBER('02_Raw_Financials'!{c}37),'02_Raw_Financials'!{c}37/'02_Raw_Financials'!{c}31,\"\")", FMT_PCT, "Conservative 24.9% gearing at 2026 H1; no bank borrowings"),
    ]

    for idx, item in enumerate(fq_rows, start=5):
        if item[0] == "SECTION":
            style_section_row(ws6, idx, item[1], len(fq_headers))
        else:
            label, tmpl, num_fmt, note = item
            ws6.cell(row=idx, column=1, value=label).font = F_FORMULA_BOLD if "Margin" in label or "Conversion" in label or "Free Cash Flow (" in label or "Inventory Turnover" in label else F_TEXT
            ws6.cell(row=idx, column=1).border = BORDER_CELL
            for c_pos, col_l in enumerate(cols_7, start=2):
                cell = ws6.cell(row=idx, column=c_pos, value="=" + tmpl.format(c=col_l))
                cell.font = F_FORMULA_BOLD if "Margin" in label or "Conversion" in label or "Free Cash Flow (" in label or "Inventory Turnover" in label else F_FORMULA
                cell.number_format = num_fmt
                cell.alignment = Alignment(horizontal="right")
                cell.border = BORDER_CELL
            ws6.cell(row=idx, column=9, value=note).font = F_NOTE
            ws6.cell(row=idx, column=9).border = BORDER_CELL
            ws6.row_dimensions[idx].height = 20

    ws6.freeze_panes = "B5"
    auto_fit_columns(ws6, overrides={1: 44, 2: 14, 3: 14, 4: 14, 5: 14, 6: 14, 7: 14, 8: 14, 9: 58})

    # --------------------------------------------------------------------------
    # 07_Assumptions (Editable Scenario Drivers — Clearly Separated from Raw Data)
    # --------------------------------------------------------------------------
    ws7 = wb.create_sheet("07_Assumptions")
    ws7["A1"] = "07. Scenario & Stress-Test Assumptions (Editable Model Inputs)"
    ws7["A1"].font = F_TITLE
    ws7["A2"] = "All YELLOW-SHADED BLUE cells are explicit analyst assumptions (NOT historical facts). Base year = FY2025 Audited Actuals."
    ws7["A2"].font = F_SUBTITLE

    a_headers = ["Model Driver / Assumption", "Bear Case", "Base Case", "Bull Case", "Rationale / Basis for Assumption"]
    for col, h in enumerate(a_headers, 1):
        ws7.cell(row=4, column=col, value=h)
    style_table_header(ws7, 4, len(a_headers))

    assump_rows = [
        # Row 5
        ("THE MONSTERS Revenue YoY % (vs FY2025)", -0.40, -0.25, -0.05, "2026 H1 already -7.5% YoY; 2026 Q3 group -45% to -50% signals steeper H2 cooldown"),
        # Row 6
        ("Twinkle Twinkle Revenue YoY % (vs FY2025)", 0.40, 0.80, 1.30, "2026 H1 already RMB 2.65B (exceeding FY2025 full year RMB 2.06B); tests H2 sustainability"),
        # Row 7
        ("All Other IPs & Businesses YoY % (vs FY2025)", -0.15, 0.05, 0.20, "2026 H1 ex-top-2 grew +16.1%, but Q3 contraction signals pressure in H2"),
        # Row 8
        ("Operating Profit Margin Change (pp vs FY2025 45.5%)", -0.12, -0.07, -0.02, "Reflects fixed retail lease deleverage (RMB 3.73B lease liabilities) & potential discounting"),
    ]
    for r_i, (lbl, bear, base, bull, rat) in enumerate(assump_rows, start=5):
        ws7.cell(row=r_i, column=1, value=lbl).font = F_TEXT
        ws7.cell(row=r_i, column=1).border = BORDER_CELL
        for c_i, val in enumerate([bear, base, bull], start=2):
            cell = ws7.cell(row=r_i, column=c_i, value=val)
            cell.font = F_ASSUMP
            cell.fill = FILL_ASSUMP
            cell.number_format = FMT_PCT
            cell.alignment = Alignment(horizontal="right")
            cell.border = BORDER_CELL
        ws7.cell(row=r_i, column=5, value=rat).font = F_NOTE
        ws7.cell(row=r_i, column=5).border = BORDER_CELL
        ws7.row_dimensions[r_i].height = 24

    # Single interactive stress-test assumption block (Row 11–13)
    style_section_row(ws7, 11, "Interactive Breakeven Stress Test Input (What If THE MONSTERS Fades?)", 5)
    ws7.cell(row=12, column=1, value="Assumed THE MONSTERS Revenue Decline (%)").font = F_FORMULA_BOLD
    ws7.cell(row=12, column=1).border = BORDER_CELL
    c_in = ws7.cell(row=12, column=2, value=-0.30)
    c_in.font = F_ASSUMP
    c_in.fill = FILL_ASSUMP
    c_in.number_format = FMT_PCT
    c_in.alignment = Alignment(horizontal="right")
    c_in.border = BORDER_CELL
    ws7.cell(row=12, column=5, value="Change B12 (e.g., -30%) to see required growth from rest of business in 08_Scenarios").font = F_NOTE
    ws7.cell(row=12, column=5).border = BORDER_CELL

    auto_fit_columns(ws7, overrides={1: 48, 2: 14, 3: 14, 4: 14, 5: 62})

    # --------------------------------------------------------------------------
    # 08_Scenarios (100% Formula-Driven)
    # --------------------------------------------------------------------------
    ws8 = wb.create_sheet("08_Scenarios")
    ws8["A1"] = "08. Operating Scenario Model & Breakeven Sensitivity Analysis"
    ws8["A1"].font = F_TITLE
    ws8["A2"] = "100% Formula-Driven from FY2025 Audited Actuals (02_Raw_Financials / 03_Raw_IP) and 07_Assumptions. Illustrative stress test — not a price target."
    ws8["A2"].font = F_SUBTITLE

    sc_headers = ["Scenario Output (RMB'000)", "FY2025 Actual", "Bear Case", "Base Case", "Bull Case", "Formula Logic"]
    for col, h in enumerate(sc_headers, 1):
        ws8.cell(row=4, column=col, value=h)
    style_table_header(ws8, 4, len(sc_headers))

    sc_rows = [
        # Row 5: THE MONSTERS
        ("THE MONSTERS Revenue", "='03_Raw_IP'!F6", "=B5*(1+'07_Assumptions'!B5)", "=B5*(1+'07_Assumptions'!C5)", "=B5*(1+'07_Assumptions'!D5)", FMT_INT, "FY2025 * (1 + Assumption)"),
        # Row 6: Twinkle Twinkle
        ("Twinkle Twinkle Revenue", "='03_Raw_IP'!F12", "=B6*(1+'07_Assumptions'!B6)", "=B6*(1+'07_Assumptions'!C6)", "=B6*(1+'07_Assumptions'!D6)", FMT_INT, "FY2025 * (1 + Assumption)"),
        # Row 7: All Other Revenue
        ("All Other IPs & Businesses Revenue", "='03_Raw_IP'!F23-'03_Raw_IP'!F6-'03_Raw_IP'!F12", "=B7*(1+'07_Assumptions'!B7)", "=B7*(1+'07_Assumptions'!C7)", "=B7*(1+'07_Assumptions'!D7)", FMT_INT, "FY2025 Rest * (1 + Assumption)"),
        # Row 8: Total Revenue
        ("Total Group Revenue", "=SUM(B5:B7)", "=SUM(C5:C7)", "=SUM(D5:D7)", "=SUM(E5:E7)", FMT_INT, "Sum of segments"),
        # Row 9: Revenue YoY %
        ("Implied Total Revenue YoY %", "", "=C8/$B$8-1", "=D8/$B$8-1", "=E8/$B$8-1", FMT_PCT, "Scenario / FY2025 - 1"),
        # Row 10: Operating Margin %
        ("Implied Operating Profit Margin %", "='02_Raw_Financials'!F14/'02_Raw_Financials'!F6", "=$B$10+'07_Assumptions'!B8", "=$B$10+'07_Assumptions'!C8", "=$B$10+'07_Assumptions'!D8", FMT_PCT, "FY2025 OPM + Margin Change"),
        # Row 11: Operating Profit
        ("Implied Operating Profit", "='02_Raw_Financials'!F14", "=C8*C10", "=D8*D10", "=E8*E10", FMT_INT, "Total Revenue * Implied OPM"),
        # Row 12: Operating Profit YoY %
        ("Implied Operating Profit YoY %", "", "=C11/$B$11-1", "=D11/$B$11-1", "=E11/$B$11-1", FMT_PCT, "Scenario OP / FY2025 OP - 1"),
    ]
    for r_i, (lbl, f_act, f_bear, f_base, f_bull, nfmt, note) in enumerate(sc_rows, start=5):
        is_bold = lbl in ("Total Group Revenue", "Implied Total Revenue YoY %", "Implied Operating Profit", "Implied Operating Profit YoY %")
        ws8.cell(row=r_i, column=1, value=lbl).font = F_FORMULA_BOLD if is_bold else F_TEXT
        ws8.cell(row=r_i, column=1).border = BORDER_CELL
        for c_i, f_val in enumerate([f_act, f_bear, f_base, f_bull], start=2):
            cell = ws8.cell(row=r_i, column=c_i, value=f_val if f_val != "" else None)
            cell.font = F_FORMULA_BOLD if is_bold else F_FORMULA
            cell.number_format = nfmt
            cell.alignment = Alignment(horizontal="right")
            cell.border = BORDER_CELL
        ws8.cell(row=r_i, column=6, value=note).font = F_NOTE
        ws8.cell(row=r_i, column=6).border = BORDER_CELL

    # Breakeven Sensitivity Table (Rows 14–22)
    style_section_row(ws8, 14, "Breakeven Sensitivity: If THE MONSTERS Declines, How Much Must All Other Businesses Grow to Hold Total Revenue Flat?", 6)
    be_headers = ["THE MONSTERS Decline (%)", "THE MONSTERS Rev Loss (RMB'000)", "FY2025 Other Business Base", "Required Other Business Growth (%)", "New THE MONSTERS Share (%)", "Comment"]
    for col, h in enumerate(be_headers, 1):
        ws8.cell(row=15, column=col, value=h)
    style_table_header(ws8, 15, len(be_headers))

    declines = [-0.10, -0.20, -0.30, -0.40, -0.50]
    for offset, dec in enumerate(declines, start=16):
        c1 = ws8.cell(row=offset, column=1, value=dec)
        c1.font = F_RAW_BOLD if dec == -0.30 else F_RAW
        c1.number_format = FMT_PCT
        c1.alignment = Alignment(horizontal="right")
        c1.border = BORDER_CELL

        c2 = ws8.cell(row=offset, column=2, value=f"=$B$5*A{offset}")
        c2.font = F_FORMULA
        c2.number_format = FMT_INT
        c2.alignment = Alignment(horizontal="right")
        c2.border = BORDER_CELL

        c3 = ws8.cell(row=offset, column=3, value="=$B$8-$B$5")
        c3.font = F_FORMULA
        c3.number_format = FMT_INT
        c3.alignment = Alignment(horizontal="right")
        c3.border = BORDER_CELL

        c4 = ws8.cell(row=offset, column=4, value=f"=-B{offset}/C{offset}")
        c4.font = F_FORMULA_BOLD
        c4.number_format = FMT_PCT
        c4.alignment = Alignment(horizontal="right")
        c4.border = BORDER_CELL

        c5 = ws8.cell(row=offset, column=5, value=f"=($B$5*(1+A{offset}))/$B$8")
        c5.font = F_FORMULA
        c5.number_format = FMT_PCT
        c5.alignment = Alignment(horizontal="right")
        c5.border = BORDER_CELL

        c6 = ws8.cell(row=offset, column=6, value="Key benchmark case (-30% -> +18.5% required)" if dec == -0.30 else "Ceteris paribus breakeven")
        c6.font = F_NOTE
        c6.border = BORDER_CELL

    # Dynamic link to 07_Assumptions!B12
    ws8.cell(row=22, column=1, value="='07_Assumptions'!B12").font = F_FORMULA_BOLD
    ws8.cell(row=22, column=1).number_format = FMT_PCT
    ws8.cell(row=22, column=1).fill = FILL_ASSUMP
    ws8.cell(row=22, column=1).border = BORDER_CELL
    ws8.cell(row=22, column=2, value="=$B$5*A22").number_format = FMT_INT
    ws8.cell(row=22, column=3, value="=$B$8-$B$5").number_format = FMT_INT
    ws8.cell(row=22, column=4, value="=-B22/C22").number_format = FMT_PCT
    ws8.cell(row=22, column=5, value="=($B$5*(1+A22))/$B$8").number_format = FMT_PCT
    ws8.cell(row=22, column=6, value="Dynamic: linked to 07_Assumptions!B12").font = F_NOTE
    for ci in range(2, 7):
        ws8.cell(row=22, column=ci).border = BORDER_CELL
        if ci < 6:
            ws8.cell(row=22, column=ci).font = F_FORMULA_BOLD
            ws8.cell(row=22, column=ci).alignment = Alignment(horizontal="right")

    ws8.freeze_panes = "B5"
    auto_fit_columns(ws8, overrides={1: 36, 2: 18, 3: 18, 4: 18, 5: 18, 6: 44})

    # --------------------------------------------------------------------------
    # 09_Checks (Automated Audit & Reconciliation Checks)
    # --------------------------------------------------------------------------
    ws9 = wb.create_sheet("09_Checks")
    ws9["A1"] = "09. Automated Model Integrity & Reconciliation Checks"
    ws9["A1"].font = F_TITLE
    ws9["A2"] = "Every check compares formula sums against reported HKEX totals. Zero tolerance (>1 RMB'000 triggers FAIL)."
    ws9["A2"].font = F_SUBTITLE

    # Summary Banner Row 4
    ws9["A4"] = "OVERALL MODEL AUDIT STATUS:"
    ws9["A4"].font = F_FORMULA_BOLD
    ws9["B4"] = "=IF(COUNTIF(I7:I14,\"FAIL\")=0,\"ALL CHECKS PASS\",\"CHECK FAILED\")"
    ws9["B4"].font = F_PASS
    ws9["B4"].fill = FILL_PASS
    ws9["B4"].alignment = Alignment(horizontal="center")
    ws9["B4"].border = BORDER_CELL

    chk_headers = ["Check Description", "FY2021", "FY2022", "FY2023", "FY2024", "FY2025", "2025 H1", "2026 H1", "Row Status"]
    for col, h in enumerate(chk_headers, 1):
        ws9.cell(row=6, column=col, value=h)
    style_table_header(ws9, 6, len(chk_headers))

    checks = [
        # Row 7: Gross Profit = Revenue + Cost of Sales
        ("1. P&L Check: Revenue + Cost of Sales - Reported Gross Profit", ["='02_Raw_Financials'!{c}6+'02_Raw_Financials'!{c}7-'02_Raw_Financials'!{c}8".format(c=c) for c in cols_7]),
        # Row 8: Operating Profit internal sum
        ("2. P&L Check: GP + OpEx + Other Income/Losses - Reported Operating Profit", ["=SUM('02_Raw_Financials'!{c}8:{c}13)-'02_Raw_Financials'!{c}14".format(c=c) for c in cols_7]),
        # Row 9: Non-IFRS Adjusted Net Profit check
        ("3. Non-IFRS Check: IFRS Profit + Share-based Payment - Reported Adjusted Net Profit", ["='02_Raw_Financials'!{c}19+'02_Raw_Financials'!{c}21-'02_Raw_Financials'!{c}22".format(c=c) for c in cols_7]),
        # Row 10: Balance Sheet Assets = Liabilities + Equity (skip 2025 H1 which has no BS in 2026 H1 filing)
        ("4. Balance Sheet Check: Total Assets - (Total Liabilities + Total Equity)", [
            "='02_Raw_Financials'!{c}31-('02_Raw_Financials'!{c}37+'02_Raw_Financials'!{c}38)".format(c=c) if c != "G" else "0" for c in cols_7
        ]),
        # Row 11: IP Breakdown Total = Group Revenue
        ("5. IP Reconciliation: 03_Raw_IP Total - 02_Raw_Financials Revenue", ["='03_Raw_IP'!{c}23-'02_Raw_Financials'!{c}6".format(c=c) for c in cols_7]),
        # Row 12: Geography Legacy Sum (2021–2024) = Group Revenue
        ("6. Geography Check (Legacy 2021–2024): Sum of Regions - Group Revenue", [
            "='04_Raw_Geography'!B7-'02_Raw_Financials'!B6",
            "='04_Raw_Geography'!C7-'02_Raw_Financials'!C6",
            "='04_Raw_Geography'!D7-'02_Raw_Financials'!D6",
            "='04_Raw_Geography'!E7-'02_Raw_Financials'!E6",
            0, 0, 0
        ]),
        # Row 13: Geography New 4-Region Sum (2024R–2026 H1) = Group Revenue
        ("7. Geography Check (New 4-Region 2024R–2026H1): Sum of Regions - Group Revenue", [
            0, 0, 0,
            "='04_Raw_Geography'!B17-'02_Raw_Financials'!E6",
            "='04_Raw_Geography'!C17-'02_Raw_Financials'!F6",
            "='04_Raw_Geography'!D17-'02_Raw_Financials'!G6",
            "='04_Raw_Geography'!E17-'02_Raw_Financials'!H6",
        ]),
        # Row 14: 2024 Restatement Check (Legacy Total = New 4-Region Total)
        ("8. Restatement Check: FY2024 Legacy Total vs FY2024 Restated 4-Region Total", [
            0, 0, 0, "='04_Raw_Geography'!E7-'04_Raw_Geography'!B17", 0, 0, 0
        ]),
    ]

    for r_i, (desc, exprs) in enumerate(checks, start=7):
        ws9.cell(row=r_i, column=1, value=desc).font = F_TEXT
        ws9.cell(row=r_i, column=1).border = BORDER_CELL
        for c_i, expr in enumerate(exprs, start=2):
            cell = ws9.cell(row=r_i, column=c_i, value=expr)
            cell.font = F_FORMULA
            cell.number_format = FMT_INT
            cell.alignment = Alignment(horizontal="right")
            cell.border = BORDER_CELL
        st = ws9.cell(row=r_i, column=9, value=f"=IF(AND(ABS(B{r_i})<=1,ABS(C{r_i})<=1,ABS(D{r_i})<=1,ABS(E{r_i})<=1,ABS(F{r_i})<=1,ABS(G{r_i})<=1,ABS(H{r_i})<=1),\"PASS\",\"FAIL\")")
        st.font = F_PASS
        st.fill = FILL_PASS
        st.alignment = Alignment(horizontal="center")
        st.border = BORDER_CELL
        ws9.row_dimensions[r_i].height = 22

    ws9.freeze_panes = "B7"
    auto_fit_columns(ws9, overrides={1: 58, 2: 12, 3: 12, 4: 12, 5: 12, 6: 12, 7: 12, 8: 12, 9: 16})

    out_path = os.path.join(BASE_DIR, "04_Financial_Model", "POPMART_Analysis.xlsx")
    wb.save(out_path)
    return out_path


if __name__ == "__main__":
    p1 = build_source_register()
    p2 = build_data_dictionary()
    p3 = build_popmart_model()
    print("Historical replicas only. Reviewed files are unchanged.")
    print(" -", p1)
    print(" -", p2)
    print(" -", p3)
