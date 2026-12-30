# POP MART | Phase 1 validation

**PASS** • 10 archived PDFs • 448 source inputs including Q3 ranges • 468 Excel formulas • 14 reconciliation rows.

## Changes from 97dd062

- FY2023 cash in 02_Raw_Financials!D24 falls from 2,116,750 to 2,077,927 (SRC-03 PDF 4 and SRC-04 PDF 197).
- FCF margin now uses row 16 instead of capex in row 15. FY2025 moves from 3.16% to 26.11%. FCF excludes lease principal repayments.
- SRC-09 and SRC-10 fill interim balance sheet, turnover and cash flow gaps. Exact H1 2026 OCF is 3,637,324 versus the rounded 3,637,300. SRC-07 PDF 36 also reports both capex components.
- FY2024 payables days are 61 in SRC-03 PDF 35 and SRC-05 PDF 39. SRC-09 PDF 30 uses 74 as the comparator. Keep 61 for annual analysis. The reason for the discrepancy is unresolved.
- Preserve FY2024 Zsiga and Twinkle and H1 2025 HACIPUPU and Zsiga by removing each additional named line from the applicable other-IP bucket. Do not interpret blank cells as zero or a launch date.
- Legacy and recast geographies reconcile at group level. Offline plus online excludes wholesale and others. Q3 ranges cannot identify IP performance.

## Same-period comparisons

| Metric | H1 2025 | H1 2026 |
|---|---:|---:|
| Revenue | 13,876,276 | 17,172,921 |
| Inventory days | 83 | 201 |
| Operating cash flow | 5,977,473 | 3,637,324 |
| Cash conversion | 127.68% | 71.32% |
| FCF margin | 40.38% | 16.96% |
| Largest named IP | 34.69% | 25.94% |
| Top three named IPs | 53.27% | 50.88% |

Amounts are RMB thousands. Higher cash taxes account arithmetically for 2,030,048 of the 2,340,149 OCF decline (SRC-10 PDF 70). This does not establish why payments changed.

## Recomputed results

- Group YoY = 23.76% (05_IP_Analysis!H29)
- THE MONSTERS YoY = -7.47% (05_IP_Analysis!H20)
- Twinkle Twinkle YoY = 580.59% (05_IP_Analysis!H26)
- Twinkle share of net growth = 68.57% (05_IP_Analysis!H31)
- Ex-Monsters growth = 40.35% (05_IP_Analysis!H32)
- Ex-Twinkle growth = 7.68% (05_IP_Analysis!H33)
- Growth excluding both = 16.09% (05_IP_Analysis!H34)
- Americas online growth = -45.56% (04_Raw_Geography!F26)
- Other revenue growth needed at a 30% Monsters decline = 18.50% (08_Scenarios!D18)

## Reproduction and limits

Run `python3 05_Analysis/Validation/validate_phase1_model.py --online` with openpyxl and pypdf. Omit `--online` for pinned local PDFs. Recalculate and save after edits before testing.
The JSON maps each input to [signed value, source number, one-based PDF page]. The script compares archive hashes, source registers, page tokens, reviewed formula text and cached outputs against independent Python arithmetic. Page-token checks alone cannot identify a period or label. The reviewed mapping fixes those. Changes to the approved baseline require fresh review.
No Excel calculation engine runs inside this script. Blank formula outputs for unavailable IP pairs are expected. Scenarios are illustrative. The legacy Phase 1 generator predates this audit and must not overwrite the reviewed workbooks.
