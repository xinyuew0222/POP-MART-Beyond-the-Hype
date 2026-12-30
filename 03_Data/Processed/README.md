# Data contract · version 1

Run [the reproducible workflow](../../README.md#reproduce-the-analysis) before publishing. The UTF-8 file [popmart.json](popmart.json) contains `schema_version`, the SHA-256 of the reviewed workbook and three arrays. Each array also has a CSV with identical rows and field order. CSV uses a header row, decimal points and empty fields for JSON nulls. Parse empty fields before converting numeric strings. Do not replace unknown values with zero.

## Facts

[One row per model observation](facts.csv). The unique key is `section + metric + period + basis + case`. The cell reference combines `section` and `cell`. Filter the section first. Raw and calculated tabs sometimes present the same measure.

| Field | Meaning |
|---|---|
| section | Workbook tab. Use 02 for financial statements, 03 for IP amounts, 04 for geography, 05 for portfolio metrics, 06 for financial ratios, 07 for assumptions and 08 for scenarios. |
| period | FY2021 to FY2025, 2025-H1, 2026-H1, 2026-Q3 or illustrative FY2026. For stress tests FY2025 is the baseline. Compare equal durations. |
| basis | group, legacy_ip, artist_ip, legacy_2, regions_4, vs_FY2025, scenario or stress. FY2024 appears on both geography bases. Never add them. |
| case | actual, bear, base, bull, custom or decline_10 through decline_50. Exclude sections 07 and 08 from historical charts. |
| unit | RMB_thousand, days, stores, ratio or pp. A ratio of 0.1 displays as 10%. A margin delta of −0.07 means −7 percentage points. pp values are already scaled. Expenses and cash outflows carry signs. |
| kind | filing, calculated, range, assumption, undisclosed or unavailable. Assumptions and projections are illustrative. |
| value, low, high | Scalar value or null. For Q3, use both signed bounds in ascending order. The midpoint is unknown. |
| source, pdf_page | Direct inputs reference a source ID and a one-based PDF page including the cover. For calculations use the workbook cell and the formula map below. |

The [cell map](../../05_Analysis/Validation/audit_baseline.json) stores expressions by `section!cell`. Source IDs join to [sources.csv](sources.csv), which lists the official link, release date, archive path and PDF hash. The files cover one reviewed snapshot. A changed schema requires a new version.

Do not sum every row. The eleven named IPs plus other_artist, licensed and external_other reconcile to total. Rows 26–30 are components of existing buckets. Artist_total and proprietary_total are subtotals. Revenue by region already includes online, offline and wholesale/other sales. Store counts are period-end observations.

## Character panel

[One row per period and named IP](lifecycle.csv). Revenue and prior_peak are RMB thousands. Share, yoy and retention are ratios. Rank starts at 1. Hit is 1 at or above a 10% share and 0 below it. Hit_08 and hit_12 repeat the test at 8% and 12%. Stage uses a ±20% band, with stage_10 and stage_30 as sensitivities. All field names are lowercase. See [definitions](../../01_Research/Research_Framework.md#ip-lifecycle-protocol).

An absent current disclosure has null revenue, share, rank, growth, hit and retention. An earlier known peak may still be visible. A missing comparator prevents YoY growth. Prior peaks use earlier periods of the same duration only. Later comparative disclosures can extend the historical coverage of the panel.

## Example

With the downloaded JSON parsed as `data`, this selects the interim inventory series once.

```js
const inventory = data.facts.filter(row =>
  row.section === "02_Raw_Financials" &&
  row.metric === "inventory_days" &&
  row.period.endsWith("-H1") &&
  row.case === "actual"
).map(({period, value}) => ({period, days: value}))
```

Expected observations are 83 days in 2025 H1 and 201 days in 2026 H1.
